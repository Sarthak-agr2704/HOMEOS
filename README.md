# HOME//OS: The AI Operating System for the Physical World

> An enterprise-grade, privacy-first AI Operating System that synthesizes multimodal sensor streams, contextual event understanding, persistent household memory, and qualified predictive intelligence into an autonomous home intelligence platform.

---

## 🌟 Overview & Key Pillars

HOME//OS transforms fragmented smart devices into a unified, proactive cognitive platform:

1. **Guardian Safety & Transparent Explainability**
   - Real-time spatiotemporal incident detection (perimeter breaches, restricted-hour access, sensor degradation).
   - Structured 4-part explanations: *Observed Facts*, *Inferred Explanations*, *Unknown Factors*, and *Recommended Actions*.
2. **Life Replay: Household Memory & Timeline**
   - Natural language temporal search over historic household activity.
   - 24-hour visual scrubbing timeline with event sequences and spatial heatmaps.
3. **Home Intelligence Graph**
   - Connected entity relationship graph mapping households, locations, devices, active events, and open incidents.
4. **Qualified Predictive Intelligence**
   - Recurrence routines and anomaly predictions with sample size thresholds ($N \ge 5$) and cold-start qualifiers.
5. **Conversational Assistant with Grounded Citations**
   - 15 typed tools querying live telemetry, incident logs, floor plan occupancy, and device states with zero hallucination.
6. **Authorized Automations Engine**
   - High-consequence action protection requiring explicit operator authorization before actuator dispatch.
7. **Interactive 6-Step Hackathon Demo Engine**
   - Guided scenario walkthrough testing normal deliveries, unusual entrance activity, daily replay, recurring routines, and device telemetry degradation.

---

## 🏗️ Architecture

```
                                  ┌──────────────────────────────┐
                                  │      Next.js 16 Client       │
                                  │   (App Router, TypeScript)   │
                                  └──────────────┬───────────────┘
                                                 │ REST / WebSocket
                                                 ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                          FastAPI Backend (Port 8000)                            │
│                                                                                 │
│  ┌───────────────────────┐   ┌───────────────────────┐   ┌───────────────────┐  │
│  │   Pipeline & Rules    │   │     Memory Engine     │   │ AI Assistant      │  │
│  │ (Spatiotemporal Eval) │   │  (Timeline & Scrubber)│   │ (15 Grounded Tool)│  │
│  └───────────┬───────────┘   └───────────┬───────────┘   └─────────┬─────────┘  │
│              │                           │                         │            │
│  ┌───────────▼───────────────────────────▼─────────────────────────▼─────────┐  │
│  │                SQLAlchemy 2.0 ORM + SQLite WAL Mode                       │  │
│  │       (Households, Locations, Devices, Events, Incidents, Automations)     │  │
│  └───────────────────────────────────────────────────────────────────────────┘  │
│                                          ▲                                      │
│                                          │ stdio / JSON-RPC                     │
│                             ┌────────────┴─────────────┐                        │
│                             │     Model Context        │                        │
│                             │    Protocol Server       │                        │
│                             └──────────────────────────┘                        │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## 🚀 Quick Start Guide

### Prerequisites
- **Python 3.11+**
- **Node.js 18+** and **npm**

### 1. Backend Setup & Startup

```bash
cd backend

# Create and activate virtual environment
python -m venv venv
.\venv\Scripts\activate      # Windows PowerShell
# source venv/bin/activate   # macOS / Linux

# Install dependencies
pip install -r requirements.txt

# Run server (database seeds automatically on first run)
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
*Backend API will run at `http://127.0.0.1:8000` with Swagger docs at `http://127.0.0.1:8000/docs`.*

### 2. Frontend Setup & Startup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```
*Frontend interface will run at `http://localhost:3000`.*

### 3. Running Test Suite

```bash
cd backend
.\venv\Scripts\pytest
```

---

## 🧪 Interactive Hackathon Scenarios

Navigate to `http://localhost:3000/demo` to trigger the interactive 6-step walkthrough:
- **Scenario A:** Normal Package Delivery (Motion $\to$ Doorbell $\to$ Parcel Detected)
- **Scenario B:** Unusual Entrance Activity (Multiple arrivals in $<10$ min + night restricted hour breach)
- **Scenario C:** Daily Timeline Replay (24-hour visual scrub across 6 physical zones)
- **Scenario D:** Recurring Routine Identification (Qualified departure patterns)
- **Scenario E:** Device Telemetry Degradation (Repeated sensor fault threshold alarms)
- **Scenario F:** Care & Wellbeing Check (Prolonged inactivity verification)

---

## 🔌 Model Context Protocol (MCP) Integration

HOME//OS exposes full home telemetry via MCP for seamless integration with AI agent frameworks:
- **Stdio Transport:** `python backend/app/mcp_server.py`
- **HTTP Gateway:** `POST /api/mcp/rpc`

Tools exposed:
- `get_home_status`
- `list_incidents`
- `query_household_memory`
- `get_device_telemetry`
- `evaluate_guardian_rules`

---

## 🛡️ License

MIT License. Designed and built for Hackathon demonstration.
