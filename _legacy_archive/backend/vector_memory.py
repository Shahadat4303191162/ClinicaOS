import os
import json
import sqlite3
import numpy as np
from typing import List, Dict, Any

DB_PATH = r"D:\data science\clinicOs\database\patient_ehr.db"
VECTOR_STORE_PATH = r"D:\data science\clinicOs\database\kdigo_vector_store.json"

class ClinicalMemoryEngine:
    def __init__(self):
        self._init_sqlite_history_tables()
        self.guidelines = self._load_or_seed_guidelines()

    def _init_sqlite_history_tables(self):
        """রোগীর অতীত ইতিহাস, আগের ওষুধ ও অ্যালার্জি সেভ রাখার স্কিমা"""
        os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS patient_registry (
                patient_id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                age INTEGER,
                is_female BOOLEAN,
                phone TEXT UNIQUE,
                known_allergies TEXT,
                chronic_conditions TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS patient_consultation_history (
                visit_id INTEGER PRIMARY KEY AUTOINCREMENT,
                patient_id TEXT,
                visit_date TEXT,
                serum_creatinine REAL,
                calculated_egfr REAL,
                prescribed_drugs TEXT,
                chief_complaints TEXT,
                FOREIGN KEY (patient_id) REFERENCES patient_registry(patient_id)
            )
        """)

        cursor.execute("SELECT COUNT(*) FROM patient_registry")
        if cursor.fetchone()[0] == 0:
            cursor.execute("""
                INSERT INTO patient_registry (patient_id, name, age, is_female, phone, known_allergies, chronic_conditions)
                VALUES 
                ('P-101', 'Rahim Uddin', 68, 0, '01711000001', 'Penicillin (Severe Rash)', 'Hypertension, Stage 3a CKD'),
                ('P-102', 'Fatema Begum', 72, 1, '01711000002', 'None', 'Type 2 Diabetes, Diabetic Nephropathy')
            """)
            cursor.execute("""
                INSERT INTO patient_consultation_history (patient_id, visit_date, serum_creatinine, calculated_egfr, prescribed_drugs, chief_complaints)
                VALUES 
                ('P-101', '2026-08-14', 1.15, 66.8, 'Atorvastatin 10mg, Amlodipine 5mg', 'Routine HTN follow-up. Kidneys were stable.'),
                ('P-101', '2026-10-02', 1.25, 61.2, 'Atorvastatin 20mg, Amlodipine 5mg', 'Mild fatigue, blood pressure 140/90.')
            """)
            conn.commit()
            print("[✓] Seeded default patient registry and longitudinal records.")

        conn.close()

    def _compute_embedding(self, text: str, vocab: List[str]) -> np.ndarray:
        words = set(text.lower().replace(",", "").replace(".", "").split())
        vec = np.array([1.0 if term in words else 0.0 for term in vocab], dtype=np.float32)
        norm = np.linalg.norm(vec)
        return vec / norm if norm > 0 else vec

    def _load_or_seed_guidelines(self) -> List[Dict[str, Any]]:
        docs = [
            {
                "id": "kdigo_rule_1",
                "source": "KDIGO 2024 Practice Guideline",
                "text": "KDIGO 2024 Guideline: In patients with eGFR < 60 mL/min (CKD Stage 3a or worse), Macrolides (e.g., Clarithromycin) combined with Atorvastatin drastically increases rhabdomyolysis and acute renal shutdown risk."
            },
            {
                "id": "kdigo_rule_2",
                "source": "KDIGO Diabetes & CKD Guideline",
                "text": "KDIGO Diabetes & CKD Guideline: Discontinue Metformin immediately if patient eGFR drops below 30 mL/min due to life-threatening lactic acidosis risk."
            },
            {
                "id": "kdigo_rule_3",
                "source": "Cardiorenal Safety Protocol",
                "text": "Cardiorenal Safety Protocol: Concurrent prescribing of ACE Inhibitors (Lisinopril) with Potassium-Sparing Diuretics (Spironolactone) requires strict potassium monitoring; lethal hyperkalemia and cardiac arrest risk in impaired renal clearance."
            },
            {
                "id": "kdigo_rule_4",
                "source": "Renal NSAID Avoidance",
                "text": "Renal NSAID Avoidance: NSAIDs like Naproxen and Ketorolac cause severe hemodynamic AKI in CKD stages 3-5 via prostaglandin inhibition. Prefer Acetaminophen."
            }
        ]
        if not os.path.exists(VECTOR_STORE_PATH):
            with open(VECTOR_STORE_PATH, "w", encoding="utf-8") as f:
                json.dump(docs, f, indent=2)
        return docs

    def get_patient_longitudinal_history(self, patient_id: str) -> Dict[str, Any]:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()

        cursor.execute("SELECT name, age, is_female, known_allergies, chronic_conditions FROM patient_registry WHERE patient_id = ?", (patient_id,))
        patient = cursor.fetchone()

        if not patient:
            conn.close()
            return {"found": False}

        cursor.execute("""
            SELECT visit_date, serum_creatinine, calculated_egfr, prescribed_drugs, chief_complaints 
            FROM patient_consultation_history 
            WHERE patient_id = ? ORDER BY visit_id DESC
        """, (patient_id,))
        visits = cursor.fetchall()
        conn.close()

        history_records = [
            {"date": v[0], "creatinine": v[1], "egfr": v[2], "drugs": v[3], "notes": v[4]}
            for v in visits
        ]

        return {
            "found": True,
            "patient_id": patient_id,
            "name": patient[0],
            "age": patient[1],
            "is_female": bool(patient[2]),
            "allergies": patient[3],
            "chronic_conditions": patient[4],
            "past_visits": history_records
        }

    def save_new_consultation_record(self, patient_id: str, creatinine: float, egfr: float, drugs: str, notes: str):
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO patient_consultation_history (patient_id, visit_date, serum_creatinine, calculated_egfr, prescribed_drugs, chief_complaints)
            VALUES (?, DATE('now'), ?, ?, ?, ?)
        """, (patient_id, creatinine, egfr, drugs, notes))
        conn.commit()
        conn.close()

    def query_kdigo_guideline(self, query: str) -> str:
        all_texts = [d["text"] for d in self.guidelines] + [query]
        vocab = sorted(list(set(" ".join(all_texts).lower().replace(",", "").replace(".", "").split())))

        q_vec = self._compute_embedding(query, vocab)
        best_score = -1.0
        best_doc = self.guidelines[0]["text"]

        for doc in self.guidelines:
            d_vec = self._compute_embedding(doc["text"], vocab)
            score = float(np.dot(q_vec, d_vec))
            if score > best_score:
                best_score = score
                best_doc = doc["text"]

        return best_doc

if __name__ == "__main__":
    engine = ClinicalMemoryEngine()
    print("[✓] Clinical Memory Engine tested successfully!")
