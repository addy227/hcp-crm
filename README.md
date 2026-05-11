# HCP CRM — AI-First Healthcare Professional CRM

A full-stack CRM system for pharmaceutical field representatives. Instead of manually filling in forms after each HCP visit, reps describe what happened in plain English and the AI assistant extracts and populates every field automatically.

---

## What it does

The core screen is a split layout — an editable interaction form on the left, and an AI chat panel on the right. The rep types a natural language description of their visit, and the AI agent extracts the HCP name, date, time, sentiment, topics, products discussed, materials shared, and next steps — then populates the form in real time with a blue flash on each updated field.

The form remains fully editable at any time, but the point of the system is that the rep never needs to touch it manually.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Redux Toolkit, React Router |
| Styling | CSS Variables, Google Inter font |
| Backend | Python, FastAPI, Uvicorn |
| AI Agent | LangGraph (ReAct agent) |
| LLM | Groq — llama-3.3-70b-versatile |
| Database | PostgreSQL, SQLAlchemy ORM |
| Validation | Pydantic v2 |

---

## LangGraph Tools

The AI agent has 5 tools bound to it:

| Tool | What it does |
|------|-------------|
| `log_interaction` | Extracts HCP name, date, time, sentiment, topics, products and materials from free-form text using a second LLM call, then saves a structured record to PostgreSQL |
| `edit_interaction` | Updates only the specific fields the user asks to change — without touching anything else |
| `get_hcp_profile` | Looks up an HCP by name and returns their profile plus last 5 interaction summaries |
| `schedule_follow_up` | Sets a follow-up date and appends context to the next steps field |
| `generate_call_plan` | Generates a pre-call plan with talking points, objection handlers, and recommended materials |

---

## Project Structure

```
hcp-crm/
├── backend/
│   ├── main.py                  # FastAPI app + CORS + router registration
│   ├── requirements.txt
│   ├── .env.example
│   ├── agent/
│   │   └── crm_agent.py         # LangGraph ReAct agent + all 5 tools
│   ├── db/
│   │   ├── database.py          # SQLAlchemy engine + session
│   │   ├── models.py            # HCP, Interaction, Product models
│   │   └── schemas.py           # Pydantic request/response schemas
│   └── routers/
│       ├── interactions.py      # CRUD for interactions
│       ├── hcps.py              # CRUD for HCPs
│       └── chat.py              # Chat endpoint → LangGraph agent
└── frontend/
    ├── public/index.html
    ├── package.json
    └── src/
        ├── App.js
        ├── index.js
        ├── api/client.js
        ├── styles/global.css
        ├── store/
        │   ├── index.js
        │   ├── interactionsSlice.js
        │   ├── hcpsSlice.js
        │   ├── chatSlice.js
        │   └── uiSlice.js
        └── components/
            ├── Layout.js
            ├── LogInteractionPage.js
            ├── ChatLogger.js
            ├── InteractionsListPage.js
            └── DashboardPage.js
```

---

## Setup Instructions

### Prerequisites

- Python 3.10+
- Node.js 18+
- PostgreSQL 14+
- A Groq API key from [console.groq.com](https://console.groq.com)

---

### 1. Database

Open pgAdmin or psql and run:

```sql
CREATE DATABASE hcp_crm;
```

---

### 2. Backend

```bash
cd backend

# Create and activate virtual environment
python -m venv venv

# Windows
venv\Scripts\activate
# Mac/Linux
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
```

Edit `.env` with your values:

```
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/hcp_crm
GROQ_API_KEY=your_groq_api_key_here
```

Start the backend:

```bash
uvicorn main:app --reload --port 8000
```

You should see `Application startup complete`. API docs at `http://localhost:8000/docs`.

---

### 3. Frontend

Open a second terminal (keep the backend running):

```bash
cd frontend
npm install
npm start
```

The app opens at `http://localhost:3000`.

---

### 4. Seed sample data

On first load the app automatically seeds 4 sample HCPs. You can also trigger it manually:

```
POST http://localhost:8000/api/hcps/seed
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/hcps/ | List all HCPs |
| POST | /api/hcps/ | Create HCP |
| POST | /api/hcps/seed | Seed sample HCPs |
| GET | /api/interactions/ | List interactions |
| POST | /api/interactions/ | Create interaction |
| PATCH | /api/interactions/{id} | Update interaction |
| DELETE | /api/interactions/{id} | Delete interaction |
| GET | /api/interactions/hcp/{hcp_id} | Interactions by HCP |
| POST | /api/chat/ | Chat with AI agent |

---

## Environment Variables

```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/hcp_crm
GROQ_API_KEY=your_groq_api_key_here
```

---

## Note on Model

The assignment specification listed `gemma2-9b-it` as the intended Groq model. This model was decommissioned by Groq in early 2025 and is no longer available. The equivalent replacement `llama-3.3-70b-versatile` has been used, which is actively supported and operates in the same performance tier for structured extraction and tool calling tasks.

---

## Running locally — quick reference

```bash
# Terminal 1 — Backend
cd backend && venv\Scripts\activate && uvicorn main:app --reload --port 8000

# Terminal 2 — Frontend
cd frontend && npm start
```
