# Reloop Plus

Circular-economy platform: Resell · Repair · Recycle. AI recommends one action; the user chooses. All execution (payments, logistics, KYC) is mocked.

## Tech stack

- **Frontend:** React (Vite), SaaS-style UI, USER / WORKER roles
- **Backend:** Node.js, Express, in-memory storage
- **AI:** Ollama (local) with rule-based fallback; returns structured JSON only

## Quick start

```bash
# Backend
cd backend && npm install && npm start

# Frontend (new terminal)
cd frontend && npm install && npm run dev
```

- App: http://localhost:5173  
- API: http://localhost:3001  

## Auth

- Register or log in with email (mocked).
- Choose role: **User** or **Worker** (repair/recycle jobs).

## User flow

1. Log in → User Dashboard.
2. Submit item: free-text description + optional category, condition, age.
3. AI returns recommendation: RESALE / REPAIR / RECYCLE + reason + confidence.
4. User chooses one of three actions (AI does not force).
5. Resale: list on hub, others place mock bids; owner accepts/rejects.
6. Repair: submit request; worker accepts and updates status (simulated).
7. Recycle: submit request; choose “recycle responsibly” or “estimated value”; worker accepts and updates status (simulated).

## Worker flow

- Log in as Worker → Worker Dashboard.
- Tabs: Repair / Recycle.
- See available jobs, accept, then set status: Accepted → In Progress → Completed (simulated).

## AI

- Optional: run Ollama locally (`ollama run llama3.2`) for LLM recommendations.
- If Ollama is not available, a rule-based fallback returns valid JSON (RESALE/REPAIR/RECYCLE, reason, confidence).
- AI output is advisory only; user always confirms the action.

## Project structure

```
project-root/
├── backend/          # Express, routes, aiService, in-memory store
├── frontend/         # Vite + React, pages, components
└── README.md
```
