# HOME//OS GitHub & Deployment Guide

This repository is structured as a monorepo with:
- **`backend/`** — FastAPI + SQLAlchemy (SQLite WAL mode)
- **`frontend/`** — Next.js 16 (App Router, TypeScript, Tailwind CSS v4)

---

## 1. Upload to GitHub

`origin` is already configured to `https://github.com/Sarthak-agr2704/HOMEOS.git`.

```bash
git add .
git commit -m "chore: add GitHub CI, Docker, Render, and Vercel deployment configs"
git push -u origin main
```

---

## 2. Recommended Cloud Deployment (Free Tier Friendly)

### Step A: Deploy Backend on Render
1. Go to [Render](https://render.com) → **New +** → **Blueprint**.
2. Connect your GitHub repo (`HOMEOS`).
3. Render automatically detects [`render.yaml`](./render.yaml) and creates the `homeos-backend` web service.
4. Wait for the build to finish and copy the live backend URL (e.g. `https://homeos-backend.onrender.com`).
5. Verify health at `https://<your-backend-url>/api/health`.

> **Note:** Render's free web services use an ephemeral filesystem, so the SQLite database resets and automatically re-seeds demo data on restart. For persistent storage, attach a Render Disk or switch `DATABASE_URL` to a managed Postgres database.

### Step B: Deploy Frontend on Vercel
1. Go to [Vercel](https://vercel.com) → **Add New…** → **Project**.
2. Import your GitHub repo (`HOMEOS`).
3. Set **Root Directory** to `frontend` (Vercel will auto-detect [`frontend/vercel.json`](./frontend/vercel.json)).
4. Add an **Environment Variable**:
   - `NEXT_PUBLIC_API_URL` = `https://<your-backend-url>` (no trailing slash)
5. Click **Deploy**.

---

## 3. Deploy with Docker Compose (Local / VPS / Railway)

```bash
docker compose up --build
```

- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:8000`
- Swagger Docs: `http://localhost:8000/docs`

To point the frontend at a public backend URL when building with Docker:

```bash
NEXT_PUBLIC_API_URL=https://your-backend-domain.com docker compose up --build
```

---

## 4. Environment Variables

| Service | Variable | Default | Description |
| --- | --- | --- | --- |
| Backend | `APP_ENV` | `development` | `development` or `production` |
| Backend | `IS_DEMO_MODE` | `true` | Seeds demo household data on startup |
| Backend | `DATABASE_URL` | `sqlite:///./homeos.db` | SQLAlchemy database connection URL |
| Backend | `SECRET_KEY` | *(auto-generated on Render)* | Secret key for production deployments |
| Backend | `AI_PROVIDER` | `deterministic` | `deterministic` or `bedrock` |
| Backend | `TIMEZONE` | `America/Los_Angeles` | Household timezone |
| Frontend | `NEXT_PUBLIC_API_URL` | `http://127.0.0.1:8000` | Base URL of the deployed FastAPI backend |

---

## 5. GitHub Actions CI

Every push and pull request to `main` automatically runs [`.github/workflows/ci.yml`](./.github/workflows/ci.yml):
- **Backend Tests:** Installs Python 3.11 dependencies and runs `pytest`.
- **Frontend Lint & Build:** Installs Node.js 20 dependencies, runs `npm run lint`, and runs `npm run build`.
