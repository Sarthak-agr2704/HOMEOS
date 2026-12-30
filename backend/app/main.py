import datetime
from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database import engine, Base, SessionLocal
from app.seed_data import seed_database
from app.services.pipeline import ws_manager

from app.routers import (
    home,
    events,
    incidents,
    timeline,
    graph,
    predictions,
    assistant,
    automations,
    devices,
    simulator,
    notifications,
    settings as settings_router,
    mcp,
    integrations,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="HOME//OS API",
    description="HOME//OS 2.0 — Ambient Living & Real AI Intelligence Backend",
    version="2.0.0",
    lifespan=lifespan,
)

# Explicit CORS allowlist (wildcard disabled unless ALLOW_CORS_WILDCARD=true)
allowed_origins = settings.CORS_ORIGINS + (["*"] if settings.ALLOW_CORS_WILDCARD else [])
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=not settings.ALLOW_CORS_WILDCARD,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "version": "2.0.0",
        "is_demo_mode": settings.IS_DEMO_MODE,
        "auth_enabled": settings.AUTH_ENABLED,
        "ai_provider": settings.AI_PROVIDER,
        "database": "connected",
        "pipeline_state": "active",
        "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    }


@app.websocket("/ws/events")
async def websocket_events_endpoint(websocket: WebSocket):
    await ws_manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
    except Exception:
        ws_manager.disconnect(websocket)


app.include_router(home.router)
app.include_router(events.router)
app.include_router(incidents.router)
app.include_router(timeline.router)
app.include_router(graph.router)
app.include_router(predictions.router)
app.include_router(assistant.router)
app.include_router(automations.router)
app.include_router(devices.router)
app.include_router(simulator.router)
app.include_router(notifications.router)
app.include_router(settings_router.router)
app.include_router(mcp.router)
app.include_router(integrations.router)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True)
