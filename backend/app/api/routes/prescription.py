from fastapi import APIRouter
from app.schemas.clinical_schemas import AuditRequest, SaveVisitPayload
from app.services.cds_auditor import audit_prescription_safety
from app.services.memory_service import memory_service
from app.db.database import get_safety_db

router = APIRouter(tags=["Prescription & CDS Safety"])

@router.get("/api/drugs")
def get_available_drugs():
    conn = get_safety_db()
    cursor = conn.cursor()
    cursor.execute("SELECT name, rxcui, drug_class FROM drugs ORDER BY name ASC")
    drugs = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return {"drugs": drugs}

@router.post("/api/audit")
def audit_prescription(payload: AuditRequest):
    return audit_prescription_safety(
        payload.patient_age,
        payload.is_female,
        payload.serum_creatinine,
        payload.prescribed_drugs
    )

@router.post("/api/patient/save-visit")
def save_final_prescription(payload: SaveVisitPayload):
    memory_service.save_consultation(
        payload.patient_id,
        payload.serum_creatinine,
        payload.calculated_egfr,
        payload.prescribed_drugs,
        payload.notes or "Consultation completed."
    )
    return {"status": "SUCCESS", "message": "Consultation saved to persistent EHR."}
