import json
from typing import Any, Optional
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.database import get_db
from app.config import settings
from app.services.ai_assistant import (
    tool_get_home_state,
    tool_get_recent_events,
    tool_get_incidents,
    tool_get_predictions,
    tool_get_device_status
)
from app.models import Incident, Event, AuditLog

router = APIRouter(prefix="/api/mcp", tags=["mcp"])

class MCPRequest(BaseModel):
    method: str
    params: dict[str, Any] = {}
    id: Optional[str | int] = 1

MCP_TOOL_DEFINITIONS = [
    {
        "name": "get_home_state",
        "description": "Returns current overall household intelligence state, open incidents, and device metrics.",
        "inputSchema": {
            "type": "object",
            "properties": {}
        }
    },
    {
        "name": "search_home_events",
        "description": "Searches physical event memory by query keywords, location, or severity.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "query": {"type": "string", "description": "Free text search terms (e.g. 'front door', 'package')"},
                "limit": {"type": "integer", "description": "Maximum events to return", "default": 5}
            }
        }
    },
    {
        "name": "get_incident_details",
        "description": "Retrieves comprehensive 4-part evidence (Observed, Inferred, Unknown, Recommended) for a specific incident.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "incident_id": {"type": "string", "description": "Target incident identifier"}
            },
            "required": ["incident_id"]
        }
    },
    {
        "name": "get_device_status",
        "description": "Lists all connected sensors and smart devices with online state and battery percentage.",
        "inputSchema": {
            "type": "object",
            "properties": {}
        }
    },
    {
        "name": "get_predictions",
        "description": "Returns calibrated predictive intelligence patterns and delivery windows.",
        "inputSchema": {
            "type": "object",
            "properties": {}
        }
    },
    {
        "name": "acknowledge_incident",
        "description": "Acknowledges a Guardian safety incident with an optional audit note.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "incident_id": {"type": "string", "description": "ID of incident to acknowledge"},
                "note": {"type": "string", "description": "Optional note"}
            },
            "required": ["incident_id"]
        }
    }
]

@router.get("/tools")
def list_mcp_tools():
    """Lists available typed tools conforming to MCP tool discovery."""
    return {
        "server": "HOME//OS MCP Gateway",
        "version": "1.0.0",
        "protocolVersion": "2024-11-05",
        "tools": MCP_TOOL_DEFINITIONS
    }

@router.post("/rpc")
def handle_mcp_rpc(req: MCPRequest, db: Session = Depends(get_db)):
    """Handles standard JSON-RPC MCP calls from Alexa+ or client agents."""
    hh_id = settings.DEFAULT_HOUSEHOLD_ID
    
    if req.method == "tools/list":
        return {
            "jsonrpc": "2.0",
            "id": req.id,
            "result": {"tools": MCP_TOOL_DEFINITIONS}
        }

    if req.method == "tools/call":
        tool_name = req.params.get("name")
        arguments = req.params.get("arguments", {})

        if tool_name == "get_home_state":
            res = tool_get_home_state(db, hh_id)
            return {"jsonrpc": "2.0", "id": req.id, "result": {"content": [{"type": "text", "text": json.dumps(res)}]}}

        elif tool_name == "search_home_events":
            limit = arguments.get("limit", 5)
            res = tool_get_recent_events(db, hh_id, limit=limit)
            return {"jsonrpc": "2.0", "id": req.id, "result": {"content": [{"type": "text", "text": json.dumps(res)}]}}

        elif tool_name == "get_device_status":
            res = tool_get_device_status(db, hh_id)
            return {"jsonrpc": "2.0", "id": req.id, "result": {"content": [{"type": "text", "text": json.dumps(res)}]}}

        elif tool_name == "get_predictions":
            res = tool_get_predictions(db, hh_id)
            return {"jsonrpc": "2.0", "id": req.id, "result": {"content": [{"type": "text", "text": json.dumps(res)}]}}

        elif tool_name == "get_incident_details":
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
                            "recommended": inc.recommended_action
                        })
                    }]
                }
            }

        elif tool_name == "acknowledge_incident":
            inc_id = arguments.get("incident_id")
            inc = db.query(Incident).filter(Incident.id == inc_id, Incident.household_id == hh_id).first()
            if not inc:
                return {"jsonrpc": "2.0", "id": req.id, "error": {"code": -32602, "message": "Incident not found"}}
            inc.status = "acknowledged"
            db.commit()
            return {"jsonrpc": "2.0", "id": req.id, "result": {"content": [{"type": "text", "text": f"Incident {inc_id} acknowledged via MCP."}]}}

        else:
            return {"jsonrpc": "2.0", "id": req.id, "error": {"code": -32601, "message": f"Method {tool_name} not found"}}

    return {"jsonrpc": "2.0", "id": req.id, "error": {"code": -32600, "message": "Invalid Request"}}
