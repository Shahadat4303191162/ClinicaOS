from typing import List, Dict, Any
from app.db.database import get_safety_db

def calculate_ckd_epi_egfr(creatinine: float, age: int, is_female: bool) -> float:
    kappa = 0.7 if is_female else 0.9
    alpha = -0.241 if is_female else -0.302
    sex_multiplier = 1.012 if is_female else 1.0
    scr_ratio = creatinine / kappa
    egfr = 142 * (min(scr_ratio, 1.0) ** alpha) * (max(scr_ratio, 1.0) ** -1.200) * (0.9938 ** age) * sex_multiplier
    return round(egfr, 2)

def get_ckd_stage(egfr: float) -> str:
    if egfr >= 90: return "Stage 1 (Normal or High)"
    elif egfr >= 60: return "Stage 2 (Mildly Decreased)"
    elif egfr >= 45: return "Stage 3a (Mild-to-Moderate)"
    elif egfr >= 30: return "Stage 3b (Moderate-to-Severe)"
    elif egfr >= 15: return "Stage 4 (Severely Decreased)"
    return "Stage 5 (Kidney Failure)"

def audit_prescription_safety(age: int, is_female: bool, creatinine: float, drug_names: List[str]) -> Dict[str, Any]:
    egfr = calculate_ckd_epi_egfr(creatinine, age, is_female)
    ckd_stage = get_ckd_stage(egfr)
    alerts = []

    conn = get_safety_db()
    cursor = conn.cursor()

    clean_drugs = [d.strip() for d in drug_names if d.strip()]
    resolved_drugs = []

    for name in clean_drugs:
        cursor.execute("SELECT * FROM drugs WHERE LOWER(name) = LOWER(?)", (name,))
        row = cursor.fetchone()
        if row:
            resolved_drugs.append(dict(row))

    # ১. DDI Pairwise Check (আসল টেবিল: drug_interactions, কলাম: rxcui_1, rxcui_2)
    for i in range(len(resolved_drugs)):
        for j in range(i + 1, len(resolved_drugs)):
            d1, d2 = resolved_drugs[i], resolved_drugs[j]
            cursor.execute("""
                SELECT * FROM drug_interactions 
                WHERE (rxcui_1 = ? AND rxcui_2 = ?) 
                   OR (rxcui_1 = ? AND rxcui_2 = ?)
            """, (d1['rxcui'], d2['rxcui'], d2['rxcui'], d1['rxcui']))
            rule = cursor.fetchone()
            if rule:
                alerts.append({
                    "type": "Drug-Drug Interaction",
                    "severity": rule["severity"],
                    "target": f"{d1['name']} + {d2['name']}",
                    "mechanism": rule["mechanism"],
                    "clinical_risk": rule["clinical_risk"],
                    "mitigation_strategy": rule["mitigation_strategy"]
                })

    # ২. Renal Clearance Check (আসল কলাম: min_egfr_threshold, renal_adjustment_note)
    for drug in resolved_drugs:
        threshold = drug.get("min_egfr_threshold")
        if threshold is not None and egfr < float(threshold):
            alerts.append({
                "type": "Renal Dosage Contraindication",
                "severity": "Contraindicated" if egfr < 30 else "Major",
                "target": f"{drug['name']} (Patient eGFR: {egfr} mL/min)",
                "details": f"{drug['name']} requires eGFR >= {threshold} mL/min.",
                "clinical_guidance": drug.get("renal_adjustment_note") or "Adjust dosage or switch to a renally safe agent."
            })

    conn.close()

    status = "CLEARED"
    if any(a["severity"].lower() == "contraindicated" for a in alerts):
        status = "CONTRAINDICATED"
    elif alerts:
        status = "FLAGGED_WITH_WARNINGS"

    return {
        "status": status,
        "patient_metrics": {"calculated_egfr": egfr, "ckd_stage": ckd_stage},
        "total_alerts": len(alerts),
        "alerts": alerts
    }
