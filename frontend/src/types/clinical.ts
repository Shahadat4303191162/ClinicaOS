export interface QueuedPatient {
  id: string;
  name: string;
  age: number;
  is_female: boolean;
  serum_creatinine: number;
  tests_summary: string;
  status: string;
}

export interface PastVisit {
  date: string;
  creatinine: number;
  egfr: number;
  drugs: string;
  notes: string;
}

export interface DialogueTurn {
  speaker: string;
  text: string;
  start: number;
  end: number;
}

export interface SuggestedDrug {
  name: string;
  dosage: string;
  frequency: string;
  rationale: string;
  selected: boolean;
}

export interface SOAPData {
  subjective: {
    chief_complaint: string;
    history_of_present_illness: string;
    reported_symptoms: string[];
  };
  objective: {
    vitals_and_labs: string;
    clinical_observations: string;
  };
  assessment: {
    primary_diagnosis: string;
    risk_factors: string[];
  };
  plan: {
    prescribed_medications: string[];
    ordered_investigations: string[];
    patient_instructions: string;
  };
}

export interface DrugItem {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
}

export interface SafetyAlert {
  type: string;
  severity: 'Contraindicated' | 'Major' | 'Moderate';
  target: string;
  mechanism?: string;
  clinical_risk?: string;
  mitigation_strategy?: string;
  details?: string;
  clinical_guidance?: string;
}

export interface AuditResult {
  status: 'CLEARED' | 'FLAGGED_WITH_WARNINGS' | 'CONTRAINDICATED';
  patient_metrics: {
    calculated_egfr: number;
    ckd_stage: string;
  };
  total_alerts: number;
  alerts: SafetyAlert[];
}
