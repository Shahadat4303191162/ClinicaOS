from typing import List
from fastapi import APIRouter, UploadFile, File
from app.schemas.clinical import PatientIntakeRequest
from app.db.database import get_ehr_db
from app.services.media_service import parse_multiple_lab_reports

router = APIRouter(prefix="/api/reception", tags=["Reception & Assistant"])

@router.post("/scan-lab")
async def scan_lab_reports(files: List[UploadFile] = File(...)):
    files_data = []
    for f in files:
        content = await f.read()
        files_data.append((f.filename or "report.pdf", content))
    return parse_multiple_lab_reports(files_data)

@router.post("/intake")
def register_patient_intake(req: PatientIntakeRequest):
    conn = get_ehr_db()
    try:
        cursor = conn.cursor()
        is_female_val = 1 if req.gender.strip().lower() == "female" else 0

        # টেবিলে is_female কলাম আছে কি না তা চেক করা
        cursor.execute("PRAGMA table_info(patients)")
        cols = {row["name"] for row in cursor.fetchall()}

        cursor.execute("SELECT patient_id FROM patients WHERE phone = ?", (req.phone.strip(),))
        existing = cursor.fetchone()

        if existing:
            patient_id = existing["patient_id"]
            if "is_female" in cols:
                cursor.execute('''
                    UPDATE patients 
                    SET name = ?, age = ?, gender = ?, is_female = ?, latest_creatinine = ?, 
                        allergies = CASE WHEN ? != 'None' THEN ? ELSE allergies END,
                        chronic_conditions = CASE WHEN ? != 'None' THEN ? ELSE chronic_conditions END
                    WHERE patient_id = ?
                ''', (req.name, req.age, req.gender, is_female_val, req.creatinine, req.allergies, req.allergies, req.chronic_conditions, req.chronic_conditions, patient_id))
            else:
                cursor.execute('''
                    UPDATE patients 
                    SET name = ?, age = ?, gender = ?, latest_creatinine = ?, 
                        allergies = CASE WHEN ? != 'None' THEN ? ELSE allergies END,
                        chronic_conditions = CASE WHEN ? != 'None' THEN ? ELSE chronic_conditions END
                    WHERE patient_id = ?
                ''', (req.name, req.age, req.gender, req.creatinine, req.allergies, req.allergies, req.chronic_conditions, req.chronic_conditions, patient_id))
            is_returning = True
        else:
            cursor.execute("SELECT COUNT(*) as cnt FROM patients")
            next_num = 101 + cursor.fetchone()["cnt"]
            patient_id = f"P-{next_num}"
            if "is_female" in cols:
                cursor.execute('''
                    INSERT INTO patients (patient_id, phone, name, age, gender, is_female, allergies, chronic_conditions, latest_creatinine)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                ''', (patient_id, req.phone.strip(), req.name, req.age, req.gender, is_female_val, req.allergies, req.chronic_conditions, req.creatinine))
            else:
                cursor.execute('''
                    INSERT INTO patients (patient_id, phone, name, age, gender, allergies, chronic_conditions, latest_creatinine)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ''', (patient_id, req.phone.strip(), req.name, req.age, req.gender, req.allergies, req.chronic_conditions, req.creatinine))
            is_returning = False

        cursor.execute('''
            INSERT INTO appointment_queue (patient_id, patient_name, age, gender, creatinine, status)
            VALUES (?, ?, ?, ?, ?, 'WAITING')
        ''', (patient_id, req.name, req.age, req.gender, req.creatinine))

        conn.commit()
        return {
            "status": "QUEUED",
            "patient_id": patient_id,
            "is_returning": is_returning,
            "message": f"{'Returning' if is_returning else 'New'} patient {req.name} ({patient_id}) added to queue."
        }
    finally:
        conn.close()

@router.get("/queue")
def get_waiting_queue():
    conn = get_ehr_db()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM appointment_queue WHERE status = 'WAITING' ORDER BY id ASC")
        rows = [dict(r) for r in cursor.fetchall()]
        return {"queue": rows}
    finally:
        conn.close()
