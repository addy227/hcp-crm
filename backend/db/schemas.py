from pydantic import BaseModel
from typing import Optional, List, Any
from datetime import datetime


class HCPBase(BaseModel):
    name: str
    specialty: Optional[str] = None
    institution: Optional[str] = None
    territory: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    npi: Optional[str] = None
    prescribing_potential: Optional[str] = None


class HCPCreate(HCPBase):
    pass


class HCPOut(HCPBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


class InteractionBase(BaseModel):
    hcp_id: int
    rep_name: str
    interaction_type: Optional[str] = None
    date: Optional[datetime] = None
    duration_minutes: Optional[int] = None
    location: Optional[str] = None
    products_discussed: Optional[List[str]] = []
    key_topics: Optional[List[str]] = []
    sentiment: Optional[str] = None
    next_steps: Optional[str] = None
    follow_up_date: Optional[datetime] = None
    summary: Optional[str] = None
    raw_notes: Optional[str] = None
    status: Optional[str] = "logged"


class InteractionCreate(InteractionBase):
    pass


class InteractionUpdate(BaseModel):
    interaction_type: Optional[str] = None
    date: Optional[datetime] = None
    duration_minutes: Optional[int] = None
    location: Optional[str] = None
    products_discussed: Optional[List[str]] = None
    key_topics: Optional[List[str]] = None
    sentiment: Optional[str] = None
    next_steps: Optional[str] = None
    follow_up_date: Optional[datetime] = None
    summary: Optional[str] = None
    raw_notes: Optional[str] = None
    status: Optional[str] = None


class InteractionOut(InteractionBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    hcp: Optional[HCPOut] = None

    class Config:
        from_attributes = True


class ChatMessage(BaseModel):
    message: str
    session_id: Optional[str] = None
    hcp_id: Optional[int] = None
    context: Optional[dict] = {}


class ChatResponse(BaseModel):
    reply: str
    session_id: str
    extracted_data: Optional[dict] = None
    action_taken: Optional[str] = None
