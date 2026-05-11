from fastapi import APIRouter
from db.schemas import ChatMessage, ChatResponse
from agent.crm_agent import run_agent
import uuid

router = APIRouter()


@router.post("/", response_model=ChatResponse)
async def chat(payload: ChatMessage):
    session_id = payload.session_id or str(uuid.uuid4())
    result = await run_agent(
        message=payload.message,
        session_id=session_id,
        hcp_id=payload.hcp_id,
        context=payload.context or {},
    )
    return ChatResponse(**result)
