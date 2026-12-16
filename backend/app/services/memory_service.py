import json
import numpy as np
from typing import List, Dict, Any
from app.core.config import VECTOR_STORE_PATH
from app.db.database import get_ehr_db

class ClinicalMemoryService:
    def __init__(self):
        self.guidelines = self._load_guidelines()

    def _load_guidelines(self) -> List[Dict[str, Any]]:
        if VECTOR_STORE_PATH.exists():
            return json.loads(VECTOR_STORE_PATH.read_text(encoding="utf-8"))
        return []

    def _compute_embedding(self, text: str, vocab: List[str]) -> np.ndarray:
        words = set(text.lower().replace(",", "").replace(".", "").split())
        vec = np.array([1.0 if term in words else 0.0 for term in vocab], dtype=np.float32)
        norm = np.linalg.norm(vec)
        return vec / norm if norm > 0 else vec

    def query_kdigo_guideline(self, query: str) -> str:
        if not self.guidelines:
            return "No guidelines loaded."
        all_texts = [d["text"] for d in self.guidelines] + [query]
        vocab = sorted(list(set(" ".join(all_texts).lower().replace(",", "").replace(".", "").split())))
        q_vec = self._compute_embedding(query, vocab)
        best_score, best_doc = -1.0, self.guidelines[0]["text"]
        for doc in self.guidelines:
            d_vec = self._compute_embedding(doc["text"], vocab)
            score = float(np.dot(q_vec, d_vec))
            if score > best_score:
                best_score, best_doc = score, doc["text"]
        return best_doc

    def get_patient_history(self, patient_id: str) -> Dict[str, Any]:
        conn = get_ehr_db()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM patients WHERE patient_id = ?", (patient_id,))
        patient = cursor.fetchone()
        if not patient:
            conn.close()
            return {"found": False}

        cursor.execute("SELECT * FROM consultations WHERE patient_id = ? ORDER BY visit_id DESC", (patient_id,))
        visits = [dict(row) for row in cursor.fetchall()]
        conn.close()

        return {
            "found": True,
            "patient_id": patient["patient_id"],
            "name": patient["name"],
            "age": patient["age"],
            "is_female": bool(patient["is_female"]),
            "allergies": patient["known_allergies"],
            "chronic_conditions": patient["chronic_conditions"],
            "past_visits": [
                {
                    "date": v["visit_date"],
                    "creatinine": v["serum_creatinine"],
                    "egfr": v["calculated_egfr"],
                    "drugs": v["prescribed_drugs"],
                    "notes": v["chief_complaints"]
                } for v in visits
            ]
        }

    def save_consultation(self, patient_id: str, creatinine: float, egfr: float, drugs: str, notes: str):
        conn = get_ehr_db()
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO consultations (patient_id, visit_date, serum_creatinine, calculated_egfr, prescribed_drugs, chief_complaints)
            VALUES (?, DATE('now'), ?, ?, ?, ?)
        ''', (patient_id, creatinine, egfr, drugs, notes))
        cursor.execute("UPDATE waiting_queue SET status = 'Completed' WHERE patient_id = ?", (patient_id,))
        conn.commit()
        conn.close()

memory_service = ClinicalMemoryService()
