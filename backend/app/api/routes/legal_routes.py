from fastapi import APIRouter
from pydantic import BaseModel
from app.services.chat_history_service import get_chat_history
from app.services.rag_service import generate_legal_answer

router = APIRouter()


class LegalQuery(BaseModel):
    query: str


@router.post("/legal-query")
def legal_query(payload: LegalQuery):
    answer = generate_legal_answer(payload.query)

    return {
        "query": payload.query,
        "answer": answer
    }

@router.get("/chat-history")
def chat_history():
    return get_chat_history()