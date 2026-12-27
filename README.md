# Thandizo Alert

**Community Safety & Emergency Response Platform**  
*Demo submission for evaluation by relevant authorities (Republic of Malawi).*

Thandizo Alert is a digital platform that connects citizens with emergency and community safety services. It supports emergency requests (police, ambulance, fire, security), incident reporting, community notices, missing-person reports, and an operations dashboard for authorized departments.

> **Important:** This is a working prototype/demo. It is **not** connected to real emergency dispatch services. For real emergencies, call **997** (Police), **998** (Ambulance), or **999** (Fire).

---

## What’s included

### Citizen features
- **SOS / Emergency request** (Police, Security, Ambulance, Fire)
- **Service requests** (Taxi, Roadside breakdown)
- **Location selection + GPS capture** (browser geolocation)
- **Request tracking** (Received → Dispatched → Resolved) with cancel option
- **Incident reporting** (with anonymous option)
- **Safety information** (sample area risk view, schematic map, routes, nearby services)
- **USSD simulation** (demonstrates feature-phone flow)
- **Trusted contacts** (save contacts, demo trip-share action)
- **Community notices**
- **Missing person reports** (submitted for police verification)
- **Profile & sign-out**, light/dark theme

### Official / department features
- **Role-based department dashboard** (Police, Security, Hospital, Fire & Rescue, Taxi driver, Mechanic, District admin, Administrator)
- **Alert management** (dispatch / resolve) with dispatch-time tracking
- **Community notices** posting (Police/Administrator)
- **Incident statistics** (trends, by type/area, verification)
- **Police records** (search/register case records) — restricted to authorized roles
- **Evidence log & patrol assignment** (Police/Administrator)
- **Administrator tools** (user management, system settings, audit log)

### Security & governance (built in)
- Role-based access control on the API (citizen vs official, department checks)
- Sensitive records endpoints restricted to Police/Administrator
- Audit logging for record searches/registrations and admin actions
- Input validation (Pydantic schemas) and SQL injection-safe ORM queries (SQLAlchemy)
- CORS allowlist (configurable)
- No secrets in source; environment-based configuration
- Demo authentication clearly labeled (production should use verified phone + OTP/approved credentials)

---

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (React, TypeScript), App Router |
| Backend | FastAPI (Python), SQLAlchemy, Pydantic |
| Database | SQLite (demo/default) — can be switched via `THANDIZO_DATABASE_URL` |
| Auth (demo) | Token-based session (Bearer token) |

---

## Project structure

```text
thandizo-alert/
  backend/
    main.py                 # FastAPI app entry point
    requirements.txt
    .env.example
    app/
      database.py           # DB engine/session
      models.py             # SQLAlchemy models
      schemas.py            # Pydantic request/response schemas
      auth.py               # Auth dependencies / RBAC helpers
      routers/
        alerts.py           # Emergency/service requests
        reports.py          # Incident reports
        records.py          # Police records (restricted)
        misc.py             # Notices, missing persons, contacts, evidence, patrols
        admin.py            # Admin users/settings/audit
        stats.py            # Aggregated statistics
  frontend/
    package.json
    next.config.mjs
    .env.local.example
    src/
      app/                  # Next.js pages (App Router)
      components/           # UI components (AppShell, BackButton, Icons)
      lib/                  # API client, types, store (auth/session)
  README.md
```

---

## How to run locally (Windows)

### Prerequisites
- **Python 3.10+** (3.11 recommended)
- **Node.js 18+** (LTS recommended) and npm

### 1) Start the backend (FastAPI)

Open a terminal in the `backend` folder:

```powershell
cd "backend"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

# optional: copy .env.example to .env and edit values
# copy .env.example .env

python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Backend will run at: `http://127.0.0.1:8000`  
API docs (Swagger): `http://127.0.0.1:8000/docs`

### 2) Start the frontend (Next.js)

Open a **second** terminal in the `frontend` folder:

```powershell
cd "frontend"
npm install

# optional: configure API URL
# copy .env.local.example .env.local

npm run dev
```

Frontend will run at: `http://localhost:3000`

> The frontend expects the API at `http://localhost:8000/api` by default. To change it, set `NEXT_PUBLIC_API_URL` in `frontend/.env.local`.

---

## Demo sign-in

The demo uses simplified sign-in for evaluation:

- **Citizen:** enter name (and optional phone) → Continue as Citizen
- **Official:** enter name → choose “Official / Department” → select department → Continue

**Production recommendation:** replace demo sign-in with verified phone numbers + OTP (SMS/USSD), strong role provisioning, and audit-reviewed access for sensitive modules.

---

## Key API endpoints (summary)

- `POST /api/auth/login` — demo sign-in (returns token)
- `GET /api/auth/me` — current user
- `POST /api/alerts` — create emergency/service request
- `GET /api/alerts` — list requests (role-filtered)
- `PATCH /api/alerts/{id}/status` — dispatch/resolve (official)
- `POST /api/reports` / `GET /api/reports` — incident reports
- `GET/POST /api/records` — police records (**restricted**)
- `GET/POST /api/notices` — community notices
- `GET/POST /api/missing` — missing person reports
- `GET /api/stats` — aggregated stats (official)
- `GET/POST /api/admin/*` — admin users/settings/audit (**Administrator only**)

Full interactive docs: `http://127.0.0.1:8000/docs`

---

## Notes for government evaluation / production hardening

To move from demo to production, we recommend:

1. **Identity & access:** verified phone/OTP or national ID integration (as approved), MFA for officials, strict role provisioning.
2. **Data protection:** encryption at rest/in transit, secrets management, data retention policies, DPIA/privacy review.
3. **Auditability:** immutable audit logs, access reviews, SIEM integration.
4. **Infrastructure:** PostgreSQL/PostGIS, backups, monitoring, rate limiting/WAF, secure hosting (gov cloud/on-prem).
5. **Integrations:** real dispatch systems, SMS/USSD gateway, maps/GIS, facility directories.
6. **Security testing:** penetration test, vulnerability scanning, secure SDLC.

---

## License / ownership

Prepared as a project submission/demo. Ownership and licensing to be agreed with the procuring authority.
