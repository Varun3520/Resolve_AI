# Resolio

AI-Powered Hotel Grievance Management & Intelligent Service Recovery Platform.

Resolio combines guest self-service grievance tracking with Google Gemini classification, Retrieval-Augmented Generation (RAG) over hotel Standard Operating Procedures, autonomous tool-calling investigations, and a Human-in-the-Loop administrative approval workflow.

## Features

- **Guest Portal:** Self-registration, authenticated complaint submission with attachment uploads, dynamic SLA timers, and direct messaging with hotel duty staff.
- **Admin Operations Center:** Unified grievance queue with search/filtering, Gemini AI triage insights, SOP policy citations, staged recommendation approval/rejection controls, SLA analytics, and an audit log.
- **AI Triage & RAG:** Uses `@google/genai` (`gemini-2.5-flash`) for structured categorization and priority scoring, grounded with `gemini-embedding-001` embeddings in ChromaDB (`knowledge_base/` SOPs), with deterministic offline fallback.
- **Human-in-the-Loop Governance:** Autonomous agent investigation tools execute strictly in read-only mode and stage proposed resolution plans (`pending`) for authorized manager sign-off.
- **Role-Based Security:** BCrypt password hashing, JWT authentication, role-based access control (`guest` / `admin`), and MIME-verified file uploads.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, React Router 7, Tailwind CSS v4, Motion, Recharts
- **Backend:** Node.js, Express 5, TypeScript (`tsx`)
- **Database:** SQLite (`@libsql/client`) + Drizzle ORM
- **AI & RAG:** Google Gemini API (`@google/genai`), ChromaDB (`chromadb`)

## Getting Started

### Prerequisites

- Node.js 20+
- npm 10+

### Installation & Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create your environment file from `.env.example`:
   ```bash
   cp .env.example .env
   ```
   *(Optional: set `GEMINI_API_KEY` and `CHROMA_URL` in `.env` for live LLM and ChromaDB vector queries; otherwise the built-in deterministic triage and local SOP fallback remain active.)*

3. Start the application:
   ```bash
   npm run dev
   ```
   The server automatically initializes the SQLite schema, seeds demo data, and starts at **`http://localhost:3000`**.

4. Build for production:
   ```bash
   npm run build
   npm start
   ```

## Demo Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin (Duty Manager)** | `admin@grandmetropolitan.com` | `admin123` |
| **Guest (Suite 402)** | `guest@grandmetropolitan.com` | `guest123` |

## Project Structure

```text
├── knowledge_base/       # Hotel Standard Operating Procedure (SOP) policies for RAG
├── src/
│   ├── components/       # Layouts and reusable UI components
│   ├── context/          # Authentication context and route guards
│   ├── db/               # Drizzle ORM schema, migrations, and auto-seeding
│   ├── lib/              # Frontend API client and SLA calculation engine
│   ├── pages/            # Guest and Admin portal views
│   ├── server/           # Gemini triage, ChromaDB RAG, agent tools, and auth middleware
│   └── types/            # Shared TypeScript interfaces
├── server.ts             # Express 5 API gateway and Vite middleware host
├── .env.example          # Environment configuration template
└── package.json
```
