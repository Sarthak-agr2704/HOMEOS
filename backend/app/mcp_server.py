import sys
import json
from app.database import SessionLocal
from app.config import settings
from app.routers.mcp import MCP_TOOL_DEFINITIONS
from app.services.ai_assistant import (
    tool_get_home_state,
    tool_get_recent_events,
    tool_get_incidents,
    tool_get_predictions,
    tool_get_device_status
)

def run_stdio_mcp():
    """
    Standard MCP Stdio transport reader/writer for Alexa+ or MCP client tools.
    Reads line-delimited JSON-RPC requests from sys.stdin and writes responses to sys.stdout.
    """
    sys.stderr.write("HOME//OS MCP Server listening on stdio...\n")
    sys.stderr.flush()

    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            req = json.loads(line)
            method = req.get("method")
            req_id = req.get("id", 1)
            params = req.get("params", {})
            
            db = SessionLocal()
            try:
                hh_id = settings.DEFAULT_HOUSEHOLD_ID
                if method == "tools/list":
                    res = {"jsonrpc": "2.0", "id": req_id, "result": {"tools": MCP_TOOL_DEFINITIONS}}
                elif method == "tools/call":
                    name = params.get("name")
                    args = params.get("arguments", {})
                    if name == "get_home_state":
                        data = tool_get_home_state(db, hh_id)
                        res = {"jsonrpc": "2.0", "id": req_id, "result": {"content": [{"type": "text", "text": json.dumps(data)}]}}
                    elif name == "search_home_events":
                        data = tool_get_recent_events(db, hh_id, limit=args.get("limit", 5))
                        res = {"jsonrpc": "2.0", "id": req_id, "result": {"content": [{"type": "text", "text": json.dumps(data)}]}}
                    elif name == "get_device_status":
                        data = tool_get_device_status(db, hh_id)
                        res = {"jsonrpc": "2.0", "id": req_id, "result": {"content": [{"type": "text", "text": json.dumps(data)}]}}
                    elif name == "get_predictions":
                        data = tool_get_predictions(db, hh_id)
                        res = {"jsonrpc": "2.0", "id": req_id, "result": {"content": [{"type": "text", "text": json.dumps(data)}]}}
                    else:
                        res = {"jsonrpc": "2.0", "id": req_id, "error": {"code": -32601, "message": f"Method {name} not found"}}
                else:
                    res = {"jsonrpc": "2.0", "id": req_id, "error": {"code": -32600, "message": "Unknown method"}}
            finally:
                db.close()

            sys.stdout.write(json.dumps(res) + "\n")
            sys.stdout.flush()
        except Exception as e:
            err_res = {"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": str(e)}}
            sys.stdout.write(json.dumps(err_res) + "\n")
            sys.stdout.flush()

if __name__ == "__main__":
    run_stdio_mcp()
