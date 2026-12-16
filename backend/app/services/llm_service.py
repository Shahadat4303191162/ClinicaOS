import json
import urllib.request
import urllib.parse
from typing import Dict, Any, List
from app.core.config import OLLAMA_API_URL, OLLAMA_MODEL

def search_free_global_drug_db(condition: str, creatinine: float) -> List[str]:
    """
    ফ্রি মার্কিন সরকারি OpenFDA API (api.fda.gov) থেকে রোগ অনুযায়ী লাইভ ওষুধ সার্চ করে।
    কোনো API key লাগে না।
    """
    if not condition:
        return []
    try:
        # OpenFDA-তে রোগের নাম (indications_and_usage) দিয়ে সার্চ করা
        clean_term = urllib.parse.quote(condition.replace("Possible ", "").strip())
        url = f"https://api.fda.gov/drug/label.json?search=indications_and_usage:{clean_term}&limit=5"
        req = urllib.request.Request(url, headers={"User-Agent": "ClinicaOS-Research/1.0"})

        with urllib.request.urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            results = data.get("results", [])
            found_meds = []

            for item in results:
                openfda = item.get("openfda", {})
                generic_names = openfda.get("generic_name", [])
                if generic_names:
                    med_name = generic_names[0].title()
                    # ক্রিয়েটিনিন বেশি হলে রেনাল নোট যুক্ত করা
                    tag = " (Renal Dose Adjust)" if creatinine > 1.5 else ""
                    entry = f"{med_name}{tag}"
                    if entry not in found_meds:
                        found_meds.append(entry)
                if len(found_meds) >= 2:
                    break
            return found_meds
    except Exception as e:
        print(f"[!] OpenFDA live search fallback triggered: {e}")
        return []

def generate_structured_soap(transcript: str, age: int, is_female: bool, creatinine: float) -> Dict[str, Any]:
    sex_str = "Female" if is_female else "Male"
    clean_transcript = transcript.strip()

    prompt = f"""You are a bilingual (Bengali and English) expert clinical AI scribe.
Analyze the following doctor-patient consultation transcript (which may be in Bengali, English, or Banglish) and generate a structured clinical SOAP note in JSON format.

Patient Info: {age}-year-old {sex_str}, Serum Creatinine: {creatinine} mg/dL.
Actual Consultation Transcript:
"{clean_transcript}"

CRITICAL RULES:
- Base the Subjective and Assessment STRICTLY on the symptoms stated in the transcript above. Never invent unrelated symptoms.
- Provide a clean 1 to 2 word medical condition in "primary_diagnosis" (e.g., "Edema", "Hypertension", "Fever", "Gastroenteritis") so global drug databases can search it accurately.
- Return ONLY valid JSON with these exact keys:
{{
  "subjective": {{
    "chief_complaint": "Exact main symptoms reported by the patient",
    "history_of_present_illness": "Detailed clinical summary of the patient's symptoms from the transcript",
    "reported_symptoms": ["symptom 1", "symptom 2"]
  }},
  "objective": {{
    "vitals_and_labs": "Serum Creatinine: {creatinine} mg/dL",
    "clinical_observations": "Clinical observations noted during consultation"
  }},
  "assessment": {{
    "primary_diagnosis": "Working clinical diagnosis in English",
    "risk_factors": ["Serum Creatinine: {creatinine} mg/dL", "Relevant clinical risk"]
  }},
  "plan": {{
    "prescribed_medications": ["DrugName Dosage"],
    "ordered_investigations": ["Relevant Lab Test 1", "Relevant Lab Test 2"],
    "patient_instructions": "Specific clinical advice for the patient"
  }}
}}"""

    models_to_try = [OLLAMA_MODEL, "gemma2:9b", "qwen2.5:7b"]
    seen = set()
    ordered_models = [m for m in models_to_try if m and not (m in seen or seen.add(m))]

    for model_name in ordered_models:
        try:
            req = urllib.request.Request(
                OLLAMA_API_URL,
                data=json.dumps({
                    "model": model_name,
                    "prompt": prompt,
                    "format": "json",
                    "stream": False,
                    "keep_alive": "15m",
                    "options": {"temperature": 0.1, "num_ctx": 2048, "num_predict": 512}
                }).encode("utf-8"),
                headers={"Content-Type": "application/json"}
            )
            with urllib.request.urlopen(req, timeout=180) as resp:
                result = json.loads(resp.read().decode("utf-8"))
                parsed = json.loads(result.get("response", "{}"))
                if "subjective" in parsed and "plan" in parsed:
                    # গ্লোবাল OpenFDA ডাটাবেস থেকে লাইভ ওষুধ সার্চ করে যুক্ত করা
                    diag = parsed.get("assessment", {}).get("primary_diagnosis", "")
                    live_fda_meds = search_free_global_drug_db(diag, creatinine)

                    existing_meds = parsed["plan"].get("prescribed_medications", [])
                    # ডামি প্লেসহোল্ডার বাদ দেওয়া
                    existing_meds = [m for m in existing_meds if "DrugName" not in m]

                    combined_meds = list(dict.fromkeys(existing_meds + live_fda_meds))
                    parsed["plan"]["prescribed_medications"] = combined_meds

                    print(f"[✓] SOAP + OpenFDA Live Search ({len(live_fda_meds)} drugs) completed via {model_name}")
                    return parsed
        except Exception as e:
            print(f"[!] Ollama ({model_name}) skipped:", e)

    # Fallback
    return {
        "subjective": {
            "chief_complaint": clean_transcript or "Patient consultation recorded.",
            "history_of_present_illness": f"{age}Y {sex_str} reports: '{clean_transcript}'",
            "reported_symptoms": [clean_transcript or "General consultation"]
        },
        "objective": {
            "vitals_and_labs": f"Serum Creatinine: {creatinine} mg/dL",
            "clinical_observations": "Clinical review initiated."
        },
        "assessment": {
            "primary_diagnosis": "Clinical Evaluation",
            "risk_factors": [f"Serum Creatinine: {creatinine} mg/dL"]
        },
        "plan": {
            "prescribed_medications": search_free_global_drug_db("Pain", creatinine),
            "ordered_investigations": ["Serum Creatinine & Electrolytes", "CBC"],
            "patient_instructions": "Follow up with primary care physician."
        }
    }
