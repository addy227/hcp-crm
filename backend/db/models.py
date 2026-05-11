from sqlalchemy import Column, Integer, String, Text, DateTime, Float, ForeignKey, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from db.database import Base


class HCP(Base):
    __tablename__ = "hcps"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    specialty = Column(String(255))
    institution = Column(String(255))
    territory = Column(String(100))
    email = Column(String(255))
    phone = Column(String(50))
    npi = Column(String(20), unique=True)
    prescribing_potential = Column(String(50))  # high/medium/low
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    interactions = relationship("Interaction", back_populates="hcp")


class Interaction(Base):
    __tablename__ = "interactions"

    id = Column(Integer, primary_key=True, index=True)
    hcp_id = Column(Integer, ForeignKey("hcps.id"), nullable=False)
    rep_name = Column(String(255), nullable=False)
    interaction_type = Column(String(100))  # in-person, phone, email, virtual
    date = Column(DateTime(timezone=True))
    duration_minutes = Column(Integer)
    location = Column(String(255))
    products_discussed = Column(JSON)  # list of products
    key_topics = Column(JSON)          # extracted topics
    sentiment = Column(String(50))     # positive/neutral/negative
    next_steps = Column(Text)
    follow_up_date = Column(DateTime(timezone=True))
    summary = Column(Text)             # AI-generated summary
    raw_notes = Column(Text)
    status = Column(String(50), default="logged")  # logged/reviewed/archived
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    hcp = relationship("HCP", back_populates="interactions")


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    therapeutic_area = Column(String(255))
    indication = Column(String(500))
