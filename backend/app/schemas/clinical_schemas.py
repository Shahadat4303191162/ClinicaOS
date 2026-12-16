from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any

class AuditRequest(BaseModel):
    patient_age: int = Field(..., ge=1, le=120)
    is_female: bool = False
    serum_creatinine: float = Field(..., gt=0.1, le=20.0)
    prescribed_drugs: List[str] = Field(default_factory=list)

class SOAPRequest(BaseModel):
    transcript: str
    patient_age: int = 68
    is_female: bool = False
    serum_creatinine: float = 1.4

class SaveVisitPayload(BaseModel):
    patient_id: str
    serum_creatinine: float
    calculated_egfr: float
    prescribed_drugs: str
    notes: Optional[str] = "Final prescription signed off by attending physician."

class AgentRunRequest(BaseModel):
    patient_id: str
    age: int
    is_female: bool
    creatinine: float
    proposed_drugs: List[str]
