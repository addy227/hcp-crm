from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from db.database import get_db
from db import models
from db.schemas import HCPCreate, HCPOut

router = APIRouter()


@router.get("/", response_model=List[HCPOut])
def list_hcps(db: Session = Depends(get_db)):
    return db.query(models.HCP).all()


@router.get("/{hcp_id}", response_model=HCPOut)
def get_hcp(hcp_id: int, db: Session = Depends(get_db)):
    hcp = db.query(models.HCP).filter(models.HCP.id == hcp_id).first()
    if not hcp:
        raise HTTPException(status_code=404, detail="HCP not found")
    return hcp


@router.post("/", response_model=HCPOut)
def create_hcp(payload: HCPCreate, db: Session = Depends(get_db)):
    hcp = models.HCP(**payload.model_dump())
    db.add(hcp)
    db.commit()
    db.refresh(hcp)
    return hcp


@router.post("/seed")
def seed_hcps(db: Session = Depends(get_db)):
    """Seed the database with sample HCPs for demo purposes."""
    sample_hcps = [
        {"name": "Dr. Sarah Chen", "specialty": "Oncology", "institution": "Memorial Cancer Center",
         "territory": "West", "npi": "1234567890", "prescribing_potential": "high",
         "email": "s.chen@memorial.org", "phone": "415-555-0101"},
        {"name": "Dr. James Patel", "specialty": "Cardiology", "institution": "St. Luke's Hospital",
         "territory": "East", "npi": "0987654321", "prescribing_potential": "medium",
         "email": "j.patel@stlukes.org", "phone": "212-555-0202"},
        {"name": "Dr. Maria Rodriguez", "specialty": "Endocrinology", "institution": "City Medical Group",
         "territory": "South", "npi": "1122334455", "prescribing_potential": "high",
         "email": "m.rodriguez@citymg.com", "phone": "305-555-0303"},
        {"name": "Dr. Robert Kim", "specialty": "Neurology", "institution": "University Hospital",
         "territory": "North", "npi": "5566778899", "prescribing_potential": "low",
         "email": "r.kim@univhosp.edu", "phone": "617-555-0404"},
    ]
    created = []
    for hcp_data in sample_hcps:
        existing = db.query(models.HCP).filter(models.HCP.npi == hcp_data["npi"]).first()
        if not existing:
            hcp = models.HCP(**hcp_data)
            db.add(hcp)
            created.append(hcp_data["name"])
    db.commit()
    return {"seeded": created}
