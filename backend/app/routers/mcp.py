import hmac
import json
from typing import Any, Optional
from fastapi import APIRouter, Depends, Header, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.database import get_db
from app.config import settings
from app.security import authorize_action, get_active_household_id
from app.services.ai_assistant import (
    tool_get_home_state,
    tool_get_recent_events,
    tool_get_predictions,
    tool_get_device_status,
)
from app.models import Incident

router = APIRouter(prefix="/api/mcp", tags=["mcp"])


def _verify_mcp_auth(authorization: Optional[str] = Header(default=None)):
    """Enforces MCP_API_KEY when configured."""
    if not settings.MCP_API_KEY:
        return
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="MCP Bearer token required")
    provided = authorization.split(" ", 1)[1].strip()
    if not hmac.compare_digest(provided, settings.MCP_API_KEY):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Invalid MCP API key")


class MCPRequest(BaseModel):
    method: str
    params: dict[str, Any] = {}
    id: Optional[str | int] = 1


MCP_TOOL_DEFINITIONS = [
    {
        "name": "get_home_state",
        "description": "Returns current household intelligence state, open incidents, and online device count.",
        "inputSchema": {"type": "object", "properties": {}},
    },
    {
        "name": "search_home_events",
        "description": "Searches recent physical event memory.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "query": {"type": "string", "description": "Free text search terms"},
                "limit": {"type": "integer", "description": "Maximum events to return", "default": 5},
            },
        },
    },
    {
        "name": "get_incident_details",
        "description": "Retrieves 4-part evidence (Observed, Inferred, Unknown, Recommended) for a specific incident.",
        "inputSchema": {
            "type": "object",
            "properties": {"incident_id": {"type": "string"}},
            "required": ["incident_id"],
        },
    },
    {
        "name": "get_device_status",
        "description": "Lists connected sensors and devices with status and battery level.",
        "inputSchema": {"type": "object", "properties": {}},
    },
    {
        "name": "get_predictions",
        "description": "Returns adaptive statistical routine insights and observation counts.",
        "inputSchema": {"type": "object", "properties": {}},
    },
    {
        "name": "acknowledge_incident",
        "description": "Acknowledges a Guardian safety incident (authorized low-risk action).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "incident_id": {"type": "string"},
                "note": {"type": "string"},
            },
            "required": ["incident_id"],
        },
    },
]


@router.get("/tools")
def list_mcp_tools(_auth: None = Depends(_verify_mcp_auth)):
    return {
        "server": "HOME//OS MCP Gateway",
        "version": "2.0.0",
        "protocolVersion": "2024-11-05",
        "auth_required": bool(settings.MCP_API_KEY),
        "tools": MCP_TOOL_DEFINITIONS,
    }


@router.post("/rpc")
def handle_mcp_rpc(
    req: MCPRequest,
    db: Session = Depends(get_db),
    hh_id: str = Depends(get_active_household_id),
    _auth: None = Depends(_verify_mcp_auth),
):
    """Handles MCP initialize, tools/list, and tools/call JSON-RPC flows."""
    if req.method == "initialize":
        return {
            "jsonrpc": "2.0",
            "id": req.id,
            "result": {
                "protocolVersion": "2024-11-05",
                "serverInfo": {"name": "HOME//OS MCP Gateway", "version": "2.0.0"},
                "capabilities": {"tools": {"listChanged": False}},
            },
        }

    if req.method == "tools/list":
        return {
            "jsonrpc": "2.0",
            "id": req.id,
            "result": {"tools": MCP_TOOL_DEFINITIONS},
        }

    if req.method == "tools/call":
        tool_name = str(req.params.get("name", ""))
        arguments = req.params.get("arguments", {}) or {}

        allowed, reason = authorize_action(tool_name)
        if not allowed and tool_name not in ("search_home_events", "get_incident_details"):
            return {"jsonrpc": "2.0", "id": req.id, "error": {"code": -32001, "message": reason}}

        if tool_name == "get_home_state":
            res = tool_get_home_state(db, hh_id)
            return {"jsonrpc": "2.0", "id": req.id, "result": {"content": [{"type": "text", "text": json.dumps(res)}]}}

        if tool_name == "search_home_events":
            limit = int(arguments.get("limit", 5))
            res = tool_get_recent_events(db, hh_id, limit=limit)
            return {"jsonrpc": "2.0", "id": req.id, "result": {"content": [{"type": "text", "text": json.dumps(res)}]}}

        if tool_name == "get_device_status":
            res = tool_get_device_status(db, hh_id)
            return {"jsonrpc": "2.0", "id": req.id, "result": {"content": [{"type": "text", "text": json.dumps(res)}]}}

        if tool_name == "get_predictions":
            res = tool_get_predictions(db, hh_id)
            return {"jsonrpc": "2.0", "id": req.id, "result": {"content": [{"type": "text", "text": json.dumps(res)}]}}

        if tool_name == "get_incident_details":
            inc_id = arguments.get("incident_id")
            inc = db.query(Incident).filter(Incident.id == inc_id, Incident.household_id == hh_id).first()
            if not inc:
                return {"jsonrpc": "2.0", "id": req.id, "error": {"code": -32602, "message": "Incident not found"}}
            return {
                "jsonrpc": "2.0",
                "id": req.id,
                "result": {
                    "content": [{
                        "type": "text",
                        "text": json.dumps({
                            "title": inc.title,
                            "severity": inc.severity,
                            "rule": inc.detection_rule,
                            "evidence": inc.evidence_summary,
                            "observed": json.loads(inc.observed_facts_json or "[]"),
                            "inferred": json.loads(inc.inferred_explanations_json or "[]"),
                            "unknown": json.loads(inc.unknown_factors_json or "[]"),
                            "recommended": inc.recommended_action,
                        }),
                    }]
                },
            }

        if tool_name == "acknowledge_incident":
            inc_id = arguments.get("incident_id")
            inc = db.query(Incident).filter(Incident.id == inc_id, Incident.household_id == hh_id).first()
            if not inc:
                return {"jsonrpc": "2.0", "id": req.id, "error": {"code": -32602, "message": "Incident not found"}}
            inc.status = "acknowledged"
            db.commit()
            return {"jsonrpc": "2.0", "id": req.id, "result": {"content": [{"type": "text", "text": f"Incident {inc_id} acknowledged via MCP."}]}}

        return {"jsonrpc": "2.0", "id": req.id, "error": {"code": -32601, "message": f"Method {tool_name} not found"}}

    return {"jsonrpc": "2.0", "id": req.id, "error": {"code": -32600, "message": "Invalid Request"}}
