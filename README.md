# ClinicaOS — Privacy-Preserving Clinical AI Assistant

**Course:** Generative AI (417621-001) — Final Project  
**Author:** Hossen Shahadat (Student ID: 26114201)  
**Department:** Artificial Intelligence & Data Science, Sejong University

---

## Overview
**ClinicaOS** is a modular, privacy-first Clinical Decision Support (CDS) and consultation assistant designed for outpatient clinics in Bangladesh and South Asia. It converts spoken Bengali consultations and lab reports into structured English SOAP notes while enforcing deterministic renal and drug-interaction guardrails before printing.

### Core Design Guarantees
1. **Separation of Concerns:** The generative LLM drafts structured SOAP notes and suggests candidate regimens, while a **deterministic Python/SQLite engine** calculates eGFR (`CKD-EPI`) and audits Drug-Drug Interactions (`DDI`).
2. **Privacy-First Architecture:** Patient EHR records (`patient_ehr.db`), lab OCR parsing, and pharmacological safety checks execute locally on-premises.
3. **Human-in-the-Loop Governance:** Physicians retain 100% prescribing authority and must review and resolve critical alerts before printing.

---

## System Architecture (3-Stage Workflow)
1. **Stage 1 — Assistant Desk (`Page 1`):** Patient registration/lookup in SQLite EHR and multi-page PDF/image lab report OCR extraction (Serum Creatinine, BUN, HbA1c, Glucose, Hemoglobin).
2. **Stage 2 — Doctor's Audio Scribe (`Page 2`):** Bilingual Bengali consultation speech transcription (`Whisper-Large-V3`) paired with longitudinal lab history to synthesize a structured English **SOAP Note**.
3. **Stage 3 — Prescription & Safety Guardrail (`Page 3`):** Real-time calculation of **CKD-EPI eGFR** and auditing against **100 curated drugs and 92 interaction rules** (aligned with NLM RxNorm, FDA DailyMed, and KDIGO guidelines), locking the Print button upon severe contraindications.

---

## Project Structure
```text
clinicOs/
├── backend/                  # FastAPI backend, SQLite services, CKD-EPI & DDI rule engine
│   ├── app/
│   │   ├── api/routes/       # Reception, Scribe, and Prescription endpoints
│   │   └── services/         # Media/OCR parser, LLM service, CDS safety auditor
│   └── requirements.txt
├── frontend/                 # React + TypeScript workstation UI
│   ├── src/pages/            # AssistantPage, ScribePage, PrescriptionPage
│   └── package.json
├── database/                 # Local SQLite databases (synthetic patient EHR & safety rules)
├── presentation/             # Final presentation slides (.pptx)
├── .env.example              # Template for environment variables
└── README.md                 # Setup and run instructions
```

---

## Setup & Run Instructions

### 1. Backend Setup (FastAPI)
```bash
cd backend
pip install -r requirements.txt
export GROQ_API_KEY="your_api_key_here"   # On Windows PowerShell: $env:GROQ_API_KEY="your_api_key_here"
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend Setup (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Open the local URL shown in the terminal (`http://localhost:5173`) in your browser.

---

## Safety & Disclaimer
- All patient records included in `database/` are **100% synthetic** test cases created for academic demonstration; no real Protected Health Information (PHI) is stored or transmitted.
- ClinicaOS is an assistive research prototype and is not a certified medical device.
