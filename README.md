# Scholaris — Enterprise AI-Powered Learning Management System (LMS)

Scholaris is a multi-tenant, enterprise-grade Learning Management System and School/College ERP platform built with React, TypeScript, Redux Toolkit, TanStack Query, Tailwind CSS, Express.js, Socket.IO, MongoDB/Mongoose, MongoDB Atlas Vector Search, and the Google Gemini API (`@google/genai`).

## Architecture Overview

- **Frontend (`/src`)**: React 19 + TypeScript + Vite + Tailwind CSS v4 (light/dark themes) + Redux Toolkit + TanStack Query + React Router + Recharts + Framer Motion + Lucide React + Socket.IO Client.
- **Backend (`/backend`)**: Node.js ESM + Express.js + Mongoose schemas + dual-mode storage adapter (MongoDB Atlas + `$vectorSearch` when `MONGODB_URI` is configured; built-in file-backed document engine with hybrid cosine + lexical vector ranking otherwise) + Socket.IO real-time messaging & live classrooms.
- **AI & RAG Layer (`/backend/services`)**: Server-side `@google/genai` SDK using:
  - `gemini-helium` for tutoring, content generation, question papers, quizzes/flashcards, answer evaluation, and executive reports.
  - `gemini-embedding-2` for dense vector embeddings on uploaded educational documents.
  - `gemini-3.5-transcribe` & `gemini-3.8-flash-lite-tts` (`v1beta` audio client) for the Voice Learning Assistant.

## Role-Based Access Control (RBAC)

Five roles with server-side authorization policies, tenant isolation, and custom dashboards/navigation:
1. **Super Admin** — Multi-tenant institution provisioning, governance, security & audit logs.
2. **Admin** — Campus ERP (fees, transport, hostel, library, students, faculty), settings & exports.
3. **Principal** — Academic oversight, GPA/attendance analytics, risk screening & executive reports.
4. **Teacher** — Courses, digital & live classrooms, assignments, question bank, AI studio & grading.
5. **Student** — Courses, online exams, attendance, report cards, AI tutor, RAG Q&A, quizzes & voice tutor.

## Environment Variables

Copy `.env.example` to `.env` and configure:

| Variable | Description |
| :--- | :--- |
| `GEMINI_API_KEY` | Required for all Gemini AI, RAG embedding, PDF extraction, TTS, and transcription routes. |
| `MONGODB_URI` | MongoDB Atlas connection string. Enables Mongoose persistence and native `$vectorSearch`. |
| `MONGODB_DB_NAME` | Target database name (default `scholaris_lms`). |
| `MONGODB_VECTOR_INDEX` | Atlas Vector Search index name on `ragchunks` (default `rag_vector_index`). |
| `JWT_SECRET` | Secret for signing HMAC-SHA256 session tokens (random in-memory fallback in dev). |
| `ENABLE_DEMO_MODE` | Set to `false` in production to disable one-click preview role switching. |

## MongoDB Atlas Vector Search Setup

Create a Vector Search index on the `ragchunks` collection named `rag_vector_index`:

```json
{
  "fields": [
    {
      "type": "vector",
      "path": "embedding",
      "numDimensions": 768,
      "similarity": "cosine"
    },
    { "type": "filter", "path": "institutionId" },
    { "type": "filter", "path": "allowedRoles" },
    { "type": "filter", "path": "subject" }
  ]
}
```

## Running Locally & Testing

```bash
npm install
npm test          # Runs pure logic & RAG unit tests
npm run lint      # Type-checks frontend and server entry
npm run dev       # Starts Express + Socket.IO + Vite dev server on port 3000
npm run build     # Builds production client bundle
```
