from typing import List, Optional
from pydantic import BaseModel

class PatientIntakeRequest(BaseModel):
    phone: str
    name: str
    age: int
    gender: str
    creatinine: float
    allergies: str = "None"
    chronic_conditions: str = "None"

class SOAPRequest(BaseModel):
    transcript: str
    patient_age: int
    is_female: bool
    serum_creatinine: float

class AuditRequest(BaseModel):
    patient_age: int
    is_female: bool
    serum_creatinine: float
    drug_names: List[str]

class SaveVisitRequest(BaseModel):
    patient_id: str
    doctor_notes: Optional[str] = ""
    diagnosis: Optional[str] = ""
    prescribed_drugs: List[str] = []
    egfr: Optional[float] = None
    override_reason: Optional[str] = None
