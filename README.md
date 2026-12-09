# Cortex

**Ask questions about legal documents and trace the answers back to the evidence.**

Cortex brings document Q&A, contract review, and courtroom practice into one workspace. It was designed around Indian legal research workflows, where finding the relevant clause is often as important as getting an answer.


## A 30-second walkthrough

1. **Upload a PDF.** Cortex extracts its text, splits it into chunks, and indexes them for semantic search.
2. **Ask a question.** The backend retrieves relevant chunks and passes them to a language model as context.
3. **Check the sources.** The response includes the source filename and chunk number so you can find the underlying text. When the retrieved context is insufficient, the model is instructed to say so.

### Example

This example uses a fictional agreement and illustrates the response format.

| | |
| --- | --- |
| **Source text** | “Either party may terminate this agreement by providing 30 days’ written notice.” |
| **Question** | How much notice is required to terminate the agreement? |
| **Illustrative answer** | Either party can terminate the agreement by giving 30 days’ written notice. |
| **Source** | `sample-agreement.pdf`, chunk 3 |

## Product workflows

| Feature | What you can do |
| --- | --- |
| **Legal document Q&A** | Upload a searchable PDF, use a starter prompt to summarize it or ask your own question, and review the source filename and chunk number alongside the answer. |
| **Contract Analyzer** | Upload a contract to extract clauses and review structured findings. |
| **Compliance Checker** | Review a model-generated compliance score and flagged clauses. This screen uses the same analysis endpoint as Contract Analyzer. |
| **Case Risk Score** | Upload a case document to explore a model-generated litigation risk score, risk factors, and related precedent suggestions. |
| **Judgment Prediction** | Explore a model-generated outcome assessment, reasoning, and similar-precedent suggestions. |
| **Courtroom Practice** | Choose a role, rehearse a case over multiple rounds against AI opposing counsel, and get simulated judge feedback and scores. End the session for a summary and improvement suggestions, or export the trial as a PDF. |
| **Account and session controls** | Sign up, verify your email, sign in with Remember Me, and recover or reset your password. |

The API also stores and exposes Q&A history. Treat precedent suggestions, compliance scores, and predicted outcomes as material for review and verify them against the underlying documents.

## How it works

```mermaid
flowchart LR
    A["Upload PDF"] --> B["Extract and chunk text"]
    B --> C["Embed and index in ChromaDB"]
    Q["Ask a question"] --> D["Retrieve relevant chunks"]
    C --> D
    D --> E["Generate answer with source references"]
```

The React interface calls a FastAPI backend. PyMuPDF extracts the document text, Sentence Transformers (`all-MiniLM-L6-v2`) produces embeddings, and ChromaDB stores chunks alongside their source metadata. For Q&A, the backend retrieves relevant chunks, sends them as context to a model through OpenRouter, and returns the answer with file and chunk references.

## Run locally

Clone the repository, then start the backend and frontend in separate terminals.

```bash
git clone https://github.com/Laxmi-Priya-B/cortex.git
cd cortex
```

**Backend** (Python)

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Set `OPENROUTER_API_KEY` in `backend/.env` to enable answer generation. Then start the API.

```bash
uvicorn app.main:app --reload
```

**Frontend** (Node.js and npm, from the repository root)

```bash
cd frontend
cp .env.example .env
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Sign in, open the document Q&A workspace, and upload a searchable PDF before asking a question. FastAPI’s interactive API documentation is available at [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs).

## Current scope

Use sample or redacted documents in the local demo. Retrieved text is sent to OpenRouter to generate answers, and the current document index is shared within a running instance. A public multi-user deployment needs per-user document isolation and a review of authentication, storage, and data handling.

The upload workflow reads embedded PDF text. Image-only scans need OCR before upload. Treat generated analyses and simulated outcomes as prompts for human review and verify them against the source material.

Built by [Laxmi Priya B](https://github.com/Laxmi-Priya-B).
