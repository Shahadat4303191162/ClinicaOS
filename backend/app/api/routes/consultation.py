from fastapi import APIRouter, UploadFile, File
from app.schemas.clinical_schemas import SOAPRequest, AgentRunRequest
from app.services.media_service import transcribe_consultation_audio
from app.services.llm_service import generate_structured_soap
from app.services.memory_service import memory_service
from app.services.agent_service import clinical_agent_graph

router = APIRouter(tags=["Consultation & Agent"])

@router.post("/api/audio/ingest")
async def ingest_audio(file: UploadFile = File(...)):
    content = await file.read()
    return transcribe_consultation_audio(content, file.filename)

@router.post("/api/llm/generate-soap")
def create_soap_note(payload: SOAPRequest):
    return generate_structured_soap(
        payload.transcript,
        payload.patient_age,
        payload.is_female,
        payload.serum_creatinine
    )

@router.get("/api/patient/history/{patient_id}")
def fetch_patient_history(patient_id: str):
    return memory_service.get_patient_history(patient_id)

@router.get("/api/guideline/search")
def search_clinical_guideline(query: str):
    return {"query": query, "guideline": memory_service.query_kdigo_guideline(query)}

@router.post("/api/agent/orchestrate")
def orchestrate_agent(payload: AgentRunRequest):
    return clinical_agent_graph.invoke({
        "patient_id": payload.patient_id,
        "age": payload.age,
        "is_female": payload.is_female,
        "creatinine": payload.creatinine,
        "proposed_drugs": payload.proposed_drugs,
        "patient_history": {},
        "guideline_context": "",
        "requires_doctor_approval": False,
        "agent_status": "Started"
    })
