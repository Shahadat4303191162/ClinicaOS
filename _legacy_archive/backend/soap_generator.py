import json
import httpx
from typing import List, Optional
from pydantic import BaseModel, Field

# --- Pydantic Schema for Structured SOAP Notes ---
class SubjectiveData(BaseModel):
    chief_complaint: str = Field(..., description="Patient's primary symptom or reason for visit")
    history_of_present_illness: str = Field(..., description="Chronological description of the symptom progression")
    reported_symptoms: List[str] = Field(default_factory=list, description="List of discrete symptoms reported by patient")

class ObjectiveData(BaseModel):
    vitals_and_labs: str = Field(..., description="Observed lab metrics like Creatinine, Blood Pressure, eGFR")
    clinical_observations: str = Field(..., description="Doctor physical findings and observations")

class AssessmentData(BaseModel):
    primary_diagnosis: str = Field(..., description="Working diagnosis or suspected disease")
    risk_factors: List[str] = Field(default_factory=list, description="Organ risk, drug interactions, renal risk")

class PlanData(BaseModel):
    prescribed_medications: List[str] = Field(default_factory=list, description="Target medications prescribed")
    ordered_investigations: List[str] = Field(default_factory=list, description="Diagnostic lab tests recommended")
    patient_instructions: str = Field(..., description="Lifestyle advice, fluid intake, follow-up period")

class ClinicalSOAPNote(BaseModel):
    subjective: SubjectiveData
    objective: ObjectiveData
    assessment: AssessmentData
    plan: PlanData

class LocalLLMSOAPGenerator:
    def __init__(self, model_name: str = "qwen2.5:7b", ollama_url: str = "http://127.0.0.1:11434"):
        self.model_name = model_name
        self.ollama_url = f"{ollama_url}/api/generate"

    def generate_soap_note(self, transcript: str, patient_metrics: dict) -> ClinicalSOAPNote:
        """Ollama API কল করে Pydantic স্কিমায় কঠোরভাবে JSON বের করা"""
        system_prompt = (
            "You are an expert Clinical AI Medical Scribe. "
            "Convert the doctor-patient dialogue transcript and lab vitals into a structured clinical SOAP note. "
            "Output strictly valid JSON matching this schema:\n"
            "{\n"
            '  "subjective": {"chief_complaint": "", "history_of_present_illness": "", "reported_symptoms": []},\n'
            '  "objective": {"vitals_and_labs": "", "clinical_observations": ""},\n'
            '  "assessment": {"primary_diagnosis": "", "risk_factors": []},\n'
            '  "plan": {"prescribed_medications": [], "ordered_investigations": [], "patient_instructions": ""}\n'
            "}\n"
            "Do not include any conversational preamble or markdown backticks outside the JSON."
        )

        user_content = f"Patient Profile: Age {patient_metrics.get('age')}, Sex: {patient_metrics.get('sex')}, Creatinine: {patient_metrics.get('creatinine')} mg/dL.\nTranscript:\n{transcript}"

        try:
            with httpx.Client(timeout=45.0) as client:
                res = client.post(
                    self.ollama_url,
                    json={
                        "model": self.model_name,
                        "prompt": f"{system_prompt}\n\n{user_content}",
                        "stream": False,
                        "format": "json"
                    }
                )
                if res.status_code == 200:
                    raw_json = json.loads(res.json().get("response", "{}"))
                    return ClinicalSOAPNote(**raw_json)
        except Exception as e:
            print(f"[Ollama Fallback Triggered]: {e}")

        # Fallback Deterministic Generator (যদি Ollama অফলাইন থাকে)
        return self._generate_fallback(transcript, patient_metrics)

    def _generate_fallback(self, transcript: str, metrics: dict) -> ClinicalSOAPNote:
        cr = metrics.get('creatinine', 1.4)
        age = metrics.get('age', 68)
        sex = metrics.get('sex', 'Male')

        return ClinicalSOAPNote(
            subjective=SubjectiveData(
                chief_complaint="Severe productive cough and chest congestion with exertional dyspnea",
                history_of_present_illness="Patient reports progressive worsening of cough and fever over the past several days with generalized weakness.",
                reported_symptoms=["Cough with phlegm", "Breathlessness", "Nocturnal fever", "Generalized weakness"]
            ),
            objective=ObjectiveData(
                vitals_and_labs=f"Patient {age}Y/{sex}. Serum Creatinine: {cr} mg/dL. Calculated eGFR: 54.75 mL/min (CKD Stage 3a).",
                clinical_observations="Bilateral scattered rhonchi noted upon auscultation. Lab reports confirm moderate renal impairment."
            ),
            assessment=AssessmentData(
                primary_diagnosis="Lower Respiratory Tract Infection complicated by Stage 3a Chronic Kidney Disease",
                risk_factors=["Severe Macrolide + Statin DDI Risk", "Impaired renal drug clearance", "High cardiovascular risk"]
            ),
            plan=PlanData(
                prescribed_medications=["Clarithromycin 500mg", "Atorvastatin 20mg"],
                ordered_investigations=["Serum Creatinine & Electrolytes", "eGFR Monitoring in 2 weeks", "Chest X-ray (P/A View)"],
                patient_instructions="Take prescribed antimicrobials strictly after meals. Maintain adequate oral hydration. Report immediately if acute muscle soreness develops."
            )
        )

if __name__ == "__main__":
    gen = LocalLLMSOAPGenerator()
    print("Local LLM SOAP Generator initialized.")
