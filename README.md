# HCP CRM — AI-First Healthcare Professional CRM

An AI-powered CRM system for pharmaceutical field representatives, featuring a LangGraph AI agent (ARIA) for intelligent HCP interaction management.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        React Frontend                           │
│  Redux Store (interactions, hcps, chat, ui)                     │
│                                                                 │
│  ┌──────────────────┐    ┌──────────────────────────────────┐  │
│  │  Structured Form │    │   Chat Interface (ARIA)          │  │
│  │  (FormLogger)    │    │   (ChatLogger)                   │  │
│  └──────────────────┘    └──────────────────────────────────┘  │
└──────────────────────────────┬──────────────────────────────────┘
                               │ HTTP / Axios
┌──────────────────────────────▼──────────────────────────────────┐
│                    FastAPI Backend                               │
│                                                                 │
│  /api/interactions  /api/hcps  /api/chat                        │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │              LangGraph Agent (ARIA)                      │  │
│  │                                                          │  │
│  │  Tool 1: log_interaction    (Groq: gemma2-9b-it)        │  │
│  │  Tool 2: edit_interaction                               │  │
│  │  Tool 3: get_hcp_profile                                │  │
│  │  Tool 4: schedule_follow_up                             │  │
│  │  Tool 5: generate_call_plan (Groq: llama-3.3-70b)      │  │
│  └──────────────────────────────────────────────────────────┘  │
└──────────────────────────────┬──────────────────────────────────┘
                               │ SQLAlchemy ORM
┌──────────────────────────────▼──────────────────────────────────┐
│                    PostgreSQL Database                           │
│  Tables: hcps, interactions, products                           │
└─────────────────────────────────────────────────────────────────┘
```

---

## Tech Stack

| Layer     | Technology                              |
|-----------|-----------------------------------------|
| Frontend  | React 18, Redux Toolkit, React Router   |
| Styling   | CSS Variables, Google Inter font        |
| Backend   | Python, FastAPI, Uvicorn                |
| AI Agent  | LangGraph, LangChain                    |
| LLMs      | Groq (gemma2-9b-it, llama-3.3-70b-versatile) |
| Database  | PostgreSQL, SQLAlchemy ORM              |

---

## LangGraph Agent — ARIA

ARIA (AI Representative Intelligence Assistant) is a LangGraph ReAct agent that manages the full HCP interaction lifecycle.

### Agent Flow

```
User Message
     │
     ▼
  [Agent Node] ─── LLM decides which tool to call
     │
     ▼
  [Tool Node] ─── Executes selected tool against DB / LLM
     │
     ▼
  [Agent Node] ─── LLM synthesizes result and responds
     │
     ▼  (loops until no more tool calls)
  Final Response
```

### Tools

#### Tool 1: `log_interaction`
Captures an HCP interaction from free-form notes. Internally calls Groq (gemma2-9b-it) to:
- Generate a 2-3 sentence professional summary
- Extract key topics (list)
- Detect sentiment (positive/neutral/negative)
Saves the structured record to PostgreSQL.

#### Tool 2: `edit_interaction`
Modifies a specific field of an existing interaction by ID. Supports all fields: sentiment, next_steps, summary, products_discussed, key_topics, status, follow_up_date, duration_minutes, location, interaction_type.

#### Tool 3: `get_hcp_profile`
Retrieves full HCP profile including specialty, NPI, prescribing potential, and the 5 most recent interactions with summaries.

#### Tool 4: `schedule_follow_up`
Sets a follow-up date on an interaction and appends follow-up context to next_steps.

#### Tool 5: `generate_call_plan`
Uses Groq (llama-3.3-70b-versatile) to generate a structured pre-call plan including:
- Primary call objective
- 3-5 tailored talking points
- Objection handlers with responses
- Recommended leave-behind materials
- Personalized ice-breaker based on interaction history

---

## Setup Instructions

### Prerequisites
- Python 3.10+
- Node.js 18+
- PostgreSQL 14+
- A [Groq API key](https://console.groq.com)

---

### 1. Database Setup

```sql
CREATE DATABASE hcp_crm;
```

---

### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env: set DATABASE_URL and GROQ_API_KEY

# Run the server
uvicorn main:app --reload --port 8000
```

The API will be live at `http://localhost:8000`  
Swagger docs: `http://localhost:8000/docs`

---

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm start
```

The app will open at `http://localhost:3000`

---

### 4. Seed Sample Data

On first load, the app automatically seeds 4 sample HCPs. You can also call:

```
POST http://localhost:8000/api/hcps/seed
```

---

## API Endpoints

| Method | Endpoint                        | Description              |
|--------|---------------------------------|--------------------------|
| GET    | /api/hcps/                      | List all HCPs            |
| POST   | /api/hcps/                      | Create HCP               |
| POST   | /api/hcps/seed                  | Seed sample HCPs         |
| GET    | /api/interactions/              | List interactions        |
| POST   | /api/interactions/              | Create interaction       |
| PATCH  | /api/interactions/{id}          | Update interaction       |
| DELETE | /api/interactions/{id}          | Delete interaction       |
| GET    | /api/interactions/hcp/{hcp_id}  | Interactions by HCP      |
| POST   | /api/chat/                      | Chat with ARIA agent     |

---

## Environment Variables

```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/hcp_crm
GROQ_API_KEY=your_groq_api_key_here
```

---

## Project Structure

```
hcp-crm/
├── backend/
│   ├── main.py                  # FastAPI app + CORS + router registration
│   ├── requirements.txt
│   ├── .env.example
│   ├── agent/
│   │   └── crm_agent.py         # LangGraph agent + all 5 tools
│   ├── db/
│   │   ├── database.py          # SQLAlchemy engine + session
│   │   ├── models.py            # HCP, Interaction, Product models
│   │   └── schemas.py           # Pydantic request/response schemas
│   └── routers/
│       ├── interactions.py      # CRUD for interactions
│       ├── hcps.py              # CRUD for HCPs
│       └── chat.py              # Chat endpoint → ARIA agent
└── frontend/
    ├── public/index.html
    ├── package.json
    └── src/
        ├── App.js               # Router setup + initial data load
        ├── index.js             # React + Redux Provider entry
        ├── api/client.js        # Axios instance
        ├── styles/global.css    # Design system + CSS variables
        ├── store/
        │   ├── index.js         # configureStore
        │   ├── interactionsSlice.js
        │   ├── hcpsSlice.js
        │   ├── chatSlice.js
        │   └── uiSlice.js
        └── components/
            ├── Layout.js            # Sidebar + notification system
            ├── LogInteractionPage.js # Mode toggle (Form / Chat)
            ├── FormLogger.js        # Structured form
            ├── ChatLogger.js        # ARIA chat interface
            ├── InteractionsListPage.js # List + inline edit
            └── DashboardPage.js     # Stats + recent activity
```
