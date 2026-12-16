import os
os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"

import os
import sqlite3
import re
from itertools import combinations
from typing import List, Optional, Dict, Any
from fastapi import FastAPI, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(
    title="ClinicaOS CDS Engine",
    description="3-Stage Clinical Workflow: Reception Intake -> AI Scribe -> CDS Safety Guardrail",
    version="2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_PATH = r"D:\data science\clinicOs\database\clinical_safety.db"

# --- ইন-মেমোরি পেশেন্ট ওয়েটিং কিউ (অ্যাসিস্ট্যান্ট থেকে ডাক্তারের টেবিলে পাঠানোর জন্য) ---
PATIENT_QUEUE: List[Dict[str, Any]] = [
    {
        "id": "P-101",
        "name": "Rahim Uddin",
        "age": 68,
        "is_female": False,
        "serum_creatinine": 1.4,
        "tests_summary": "Serum Creatinine: 1.4 mg/dL | Blood Pressure: 145/90 mmHg",
        "status": "Ready for Doctor",
        "scanned_file": "report_scan_101.pdf"
    },
    {
        "id": "P-102",
        "name": "Fatema Begum",
        "age": 72,
        "is_female": True,
        "serum_creatinine": 2.8,
        "tests_summary": "Creatinine: 2.8 mg/dL | Urine Protein: 2+ | High Risk",
        "status": "Ready for Doctor",
        "scanned_file": "kidney_panel_102.pdf"
    }
]

# --- Pydantic Data Models ---
class PrescriptionRequest(BaseModel):
    patient_age: int = Field(..., gt=0, le=125)
    is_female: bool
    serum_creatinine: float = Field(..., gt=0.0)
    drugs: List[str] = Field(..., min_items=1)

class IntakePatientModel(BaseModel):
    name: str
    age: int
    is_female: bool
    serum_creatinine: float
    tests_summary: Optional[str] = ""

# --- CKD-EPI Helper ---
def calculate_ckd_epi_egfr(serum_creatinine: float, age: int, is_female: bool) -> float:
    kappa = 0.7 if is_female else 0.9
    alpha = -0.241 if is_female else -0.302
    gender_factor = 1.012 if is_female else 1.0

    scr_k = serum_creatinine / kappa
    min_scr = min(scr_k, 1.0)
    max_scr = max(scr_k, 1.0)

    egfr = 142 * (min_scr ** alpha) * (max_scr ** -1.200) * (0.9938 ** age) * gender_factor
    return round(egfr, 2)

def get_ckd_stage(egfr: float) -> str:
    if egfr >= 90: return "Stage 1 (Normal / High)"
    if egfr >= 60: return "Stage 2 (Mildly Decreased)"
    if egfr >= 45: return "Stage 3a (Mild to Moderate)"
    if egfr >= 30: return "Stage 3b (Moderate to Severe)"
    if egfr >= 15: return "Stage 4 (Severely Decreased)"
    return "Stage 5 (Kidney Failure / End Stage)"

def get_db_connection() -> sqlite3.Connection:
    if not os.path.exists(DB_PATH):
        raise HTTPException(status_code=500, detail=f"Database not found at {DB_PATH}")
    conn = sqlite3.connect(DB_PATH)
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn

# --- এন্ডপয়েন্ট ১: অ্যাসিস্ট্যান্ট / রিসেপশন ইনটেক ---
@app.get("/api/reception/queue")
def get_patient_queue():
    """ডাক্তারের চেম্বারে অপেক্ষমাণ রোগীদের তালিকা ফেচ করা"""
    return {"queue": PATIENT_QUEUE}

@app.post("/api/reception/intake")
async def register_patient_intake(
    name: str = Form(...),
    age: int = Form(...),
    is_female: bool = Form(...),
    serum_creatinine: float = Form(...),
    phone: str = Form(""),
    tests_summary: str = Form(""),
    report_file: Optional[UploadFile] = File(None)
):
    """অ্যাসিস্ট্যান্ট নতুন/পুরনো রোগী এন্ট্রি দিলে আলাদা patient_ehr.db তে সেভ করা"""
    conn = get_ehr_db_connection()
    cursor = conn.cursor()

    matched_id = None
    if phone.strip():
        cursor.execute("SELECT patient_id FROM patient_registry WHERE phone = ?", (phone.strip(),))
        row = cursor.fetchone()
        if row:
            matched_id = row[0]

    if not matched_id:
        cursor.execute("SELECT patient_id FROM patient_registry WHERE LOWER(name) = LOWER(?) AND age = ?", (name.strip(), age))
        row = cursor.fetchone()
        if row:
            matched_id = row[0]

    # একদম নতুন রোগী হলে patient_ehr.db তে স্থায়ীভাবে রেজিস্টার করা
    if not matched_id:
        cursor.execute("SELECT COUNT(*) FROM patient_registry")
        count = cursor.fetchone()[0]
        matched_id = f"P-{count + 101}"
        unique_phone = phone.strip() if phone.strip() else f"01700000{count + 101}"
        cursor.execute("""
            INSERT INTO patient_registry (patient_id, name, age, is_female, phone, known_allergies, chronic_conditions)
            VALUES (?, ?, ?, ?, ?, 'None Documented', 'Newly Registered')
        """, (matched_id, name.strip(), age, is_female, unique_phone))

    file_name = report_file.filename if report_file else "OCR_Lab_Scan.png"
    summary_note = tests_summary or f"Intake Creatinine: {serum_creatinine} mg/dL"

    # আজকের ইনটেক ল্যাব রিপোর্ট হিস্ট্রি টেবিলে সেভ করা (যাতে ডাক্তার পেজ ২-এ দেখতে পান)
    cursor.execute("""
        INSERT INTO patient_consultation_history (patient_id, visit_date, serum_creatinine, calculated_egfr, prescribed_drugs, chief_complaints, scanned_file)
        VALUES (?, DATE('now'), ?, 0.0, 'Pending Doctor Rx', ?, ?)
    """, (matched_id, serum_creatinine, f"[Reception Intake] {summary_note}", file_name))

    conn.commit()
    conn.close()

    new_patient = {
        "id": matched_id,
        "name": name.strip(),
        "age": age,
        "is_female": is_female,
        "serum_creatinine": serum_creatinine,
        "tests_summary": summary_note,
        "status": "Ready for Doctor",
        "scanned_file": file_name
    }
    PATIENT_QUEUE.insert(0, new_patient)
    return {"status": "SUCCESS", "patient": new_patient}

# --- এন্ডপয়েন্ট ২: ড্রাগ লিস্ট ও প্রেসক্রিপশন অডিট ---
@app.get("/api/drugs")
def list_drugs():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT rxcui, name FROM drugs ORDER BY name ASC")
    rows = cursor.fetchall()
    conn.close()
    return {
        "total": len(rows),
        "drugs": [{"rxcui": r[0], "name": r[1]} for r in rows]
    }

@app.post("/api/audit")
def audit_prescription(payload: PrescriptionRequest):
    patient_egfr = calculate_ckd_epi_egfr(
        payload.serum_creatinine, 
        payload.patient_age, 
        payload.is_female
    )

    conn = get_db_connection()
    cursor = conn.cursor()

    alerts = []
    unrecognized_drugs = []
    recognized_drugs_map = {}

    for drug_name in payload.drugs:
        clean_name = drug_name.strip()
        cursor.execute("SELECT rxcui, name FROM drugs WHERE LOWER(name) = LOWER(?)", (clean_name,))
        row = cursor.fetchone()

        if not row:
            unrecognized_drugs.append(clean_name)
            continue

        rxcui, canonical_name = row
        recognized_drugs_map[canonical_name] = str(rxcui)

    canonical_names = list(recognized_drugs_map.keys())
    for d1, d2 in combinations(canonical_names, 2):
        r1, r2 = recognized_drugs_map[d1], recognized_drugs_map[d2]

        cursor.execute("""
            SELECT severity, clinical_risk, mitigation_strategy 
            FROM drug_interactions 
            WHERE (CAST(rxcui_1 AS TEXT) = ? AND CAST(rxcui_2 AS TEXT) = ?)
               OR (CAST(rxcui_1 AS TEXT) = ? AND CAST(rxcui_2 AS TEXT) = ?)
        """, (r1, r2, r2, r1))
        interaction = cursor.fetchone()

        if interaction:
            sev, risk, mitigation = interaction
            alerts.append({
                "type": "Drug-Drug Interaction",
                "severity": sev,
                "target": f"{d1} + {d2}",
                "clinical_risk": risk,
                "mitigation_strategy": mitigation
            })

    conn.close()

    if any(str(a.get("severity", "")).lower() == "contraindicated" for a in alerts):
        status = "CONTRAINDICATED"
    elif len(alerts) > 0:
        status = "FLAGGED_WITH_WARNINGS"
    else:
        status = "CLEARED"

    return {
        "status": status,
        "patient_metrics": {
            "age": payload.patient_age,
            "gender": "Female" if payload.is_female else "Male",
            "serum_creatinine": payload.serum_creatinine,
            "calculated_egfr": patient_egfr,
            "ckd_stage": get_ckd_stage(patient_egfr)
        },
        "total_alerts": len(alerts),
        "alerts": alerts,
        "unrecognized_drugs": unrecognized_drugs
    }

# --- এন্ডপয়েন্ট ৩: অডিও ট্রান্সক্রিপশন ও অটো-এক্সট্রাকশন ---
try:
    from audio_transcriber import ClinicalAudioTranscriber
    audio_scribe = ClinicalAudioTranscriber(model_size="base")
except Exception as e:
    audio_scribe = None

@app.post("/api/audio/ingest")
async def ingest_audio_scribe(file: UploadFile = File(...)):
    if not audio_scribe:
        raise HTTPException(status_code=500, detail="Audio Transcriber model not initialized.")
    temp_dir = os.path.join(os.path.dirname(__file__), "temp_uploads")
    os.makedirs(temp_dir, exist_ok=True)
    temp_path = os.path.join(temp_dir, file.filename)

    with open(temp_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    try:
        result = audio_scribe.transcribe_and_extract(temp_path)
        return {
            "status": "SUCCESS",
            "filename": file.filename,
            "duration": result["duration"],
            "entities": result["clinical_entities"],
            "dialogue": result["dialogue"],
            "full_transcript": result["full_transcript"]
        }
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)


# --- Lab Report OCR Ingestion Engine ---
from lab_ocr_parser import LabReportOCRParser
ocr_engine = LabReportOCRParser(gpu=False)

@app.post("/api/ocr/scan-report")
async def scan_lab_report_image(file: UploadFile = File(...)):
    """ল্যাব রিপোর্টের ছবি স্ক্যান করে বায়োমার্কার এক্সট্র্যাক্ট করার এন্ডপয়েন্ট"""
    temp_dir = os.path.join(os.path.dirname(__file__), "temp_uploads")
    os.makedirs(temp_dir, exist_ok=True)
    temp_file_path = os.path.join(temp_dir, file.filename)

    with open(temp_file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    try:
        ocr_result = ocr_engine.parse_document(temp_file_path)
        return ocr_result
    finally:
        if os.path.exists(temp_file_path):
            os.remove(temp_file_path)


# --- Local LLM Clinical SOAP Generator ---
from soap_generator import LocalLLMSOAPGenerator, ClinicalSOAPNote

soap_engine = LocalLLMSOAPGenerator(model_name="qwen2.5:7b")

class SOAPRequest(BaseModel):
    transcript: str
    patient_age: int
    is_female: bool
    serum_creatinine: float

@app.post("/api/llm/generate-soap", response_model=ClinicalSOAPNote)
async def generate_clinical_soap(payload: SOAPRequest):
    """ট্রান্সক্রিপ্ট এবং রোগীর ডেটা থেকে স্ট্রাকচার্ড SOAP নোট জেনারেট করার এন্ডপয়েন্ট"""
    metrics = {
        "age": payload.patient_age,
        "sex": "Female" if payload.is_female else "Male",
        "creatinine": payload.serum_creatinine
    }
    soap_result = soap_engine.generate_soap_note(payload.transcript, metrics)
    return soap_result


# --- Longitudinal History, Vector RAG & LangGraph Orchestrator ---
from vector_memory import ClinicalMemoryEngine
from agent_orchestrator import clinical_agent_graph

memory_engine = ClinicalMemoryEngine()

class SaveVisitPayload(BaseModel):
    patient_id: str
    serum_creatinine: float
    calculated_egfr: float
    prescribed_drugs: str
    notes: Optional[str] = ""

class AgentRunRequest(BaseModel):
    patient_id: str
    age: int
    is_female: bool
    creatinine: float
    proposed_drugs: List[str]

@app.get("/api/patient/history/{patient_id}")
def get_patient_history(patient_id: str):
    return memory_engine.get_patient_longitudinal_history(patient_id)

@app.post("/api/patient/save-visit")
def save_patient_visit(payload: SaveVisitPayload):
    memory_engine.save_new_consultation_record(
        payload.patient_id,
        payload.serum_creatinine,
        payload.calculated_egfr,
        payload.prescribed_drugs,
        payload.notes or "Routine consultation completed."
    )
    return {"status": "SUCCESS", "message": "Visit saved to patient longitudinal record."}

@app.get("/api/guideline/search")
def search_guideline(query: str):
    ref = memory_engine.query_kdigo_guideline(query)
    return {"query": query, "guideline": ref}

@app.post("/api/agent/orchestrate")
def run_clinical_agent(payload: AgentRunRequest):
    initial_state = {
        "patient_id": payload.patient_id,
        "age": payload.age,
        "is_female": payload.is_female,
        "creatinine": payload.creatinine,
        "proposed_drugs": payload.proposed_drugs,
        "patient_history": {},
        "guideline_context": "",
        "requires_doctor_approval": False,
        "agent_status": "Started"
    }
    final_state = clinical_agent_graph.invoke(initial_state)
    return final_state

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
