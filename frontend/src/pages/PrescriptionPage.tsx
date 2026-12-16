import React, { useState } from 'react';
import { DrugItem, AuditResult } from '../types/clinical';
import { OverrideModal } from '../components/prescription/OverrideModal';
import { RxHeaderStrip } from '../components/prescription/RxHeaderStrip';
import { LabInvestigations } from '../components/prescription/LabInvestigations';
import { MedicationListEditor } from '../components/prescription/MedicationListEditor';
import { CdsSafetyAlerts } from '../components/prescription/CdsSafetyAlerts';

interface PrescriptionPageProps {
  patientId: string;
  patientName: string;
  setPatientName: (v: string) => void;
  age: number;
  setAge: (v: number) => void;
  isFemale: boolean;
  setIsFemale: (v: boolean) => void;
  creatinine: number;
  setCreatinine: (v: number) => void;
  prescribedDrugs: DrugItem[];
  setPrescribedDrugs: (drugs: DrugItem[]) => void;
  availableDrugs: { name: string }[];
  auditResult: AuditResult | null;
  isAuditing: boolean;
  apiBase: string;
  safeAlternativesMap: Record<string, string[]>;
}

export const PrescriptionPage: React.FC<PrescriptionPageProps> = ({
  patientId, patientName, setPatientName, age, setAge, isFemale, setIsFemale,
  creatinine, setCreatinine, prescribedDrugs, setPrescribedDrugs,
  availableDrugs, auditResult, isAuditing, apiBase, safeAlternativesMap
}) => {
  const [tests, setTests] = useState(['Serum Creatinine & Electrolytes', 'eGFR Monitoring (Repeat in 2 weeks)']);
  const [showModal, setShowModal] = useState(false);
  const [overrideAck, setOverrideAck] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  const isContraindicated = auditResult?.status === 'CONTRAINDICATED';

  const handleSave = async () => {
    const drugStr = prescribedDrugs.filter(d => d.name.trim()).map(d => `${d.name} ${d.dosage}`).join(', ');
    const res = await fetch(`${apiBase}/api/patient/save-visit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ patient_id: patientId, serum_creatinine: creatinine, calculated_egfr: auditResult?.patient_metrics.calculated_egfr || 54.75, prescribed_drugs: drugStr })
    });
    if (res.ok) { setIsSaved(true); alert(`Saved to EHR for ${patientName} (${patientId})`); }
  };

  return (
    <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 print:block">
      <OverrideModal isOpen={showModal} onClose={() => setShowModal(false)} onAuthorize={() => { setOverrideAck(true); setShowModal(false); setTimeout(() => window.print(), 200); }} />

      <div className="lg:col-span-7 bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden print-sheet">
        <RxHeaderStrip
          patientId={patientId} patientName={patientName} setPatientName={setPatientName}
          age={age} setAge={setAge} isFemale={isFemale} setIsFemale={setIsFemale}
          creatinine={creatinine} setCreatinine={setCreatinine}
          egfr={auditResult?.patient_metrics.calculated_egfr}
          isBlocked={Boolean(isContraindicated && !overrideAck)}
          isSaved={isSaved} onSave={handleSave}
          onPrint={() => { if (isContraindicated && !overrideAck) setShowModal(true); else window.print(); }}
        />
        <div className="grid grid-cols-12 min-h-[460px]">
          <LabInvestigations tests={tests} onAddTest={(t) => setTests([...tests, t])} onRemoveTest={(i) => setTests(tests.filter((_, idx) => idx !== i))} />
          <MedicationListEditor
            drugs={prescribedDrugs} availableDrugs={availableDrugs}
            onAdd={() => setPrescribedDrugs([...prescribedDrugs, { id: Date.now().toString(), name: '', dosage: '500mg', frequency: '1+0+1' }])}
            onRemove={(id) => setPrescribedDrugs(prescribedDrugs.filter(d => d.id !== id))}
            onChange={(id, field, val) => setPrescribedDrugs(prescribedDrugs.map(d => d.id === id ? { ...d, [field]: val } : d))}
          />
        </div>
      </div>

      <div className="lg:col-span-5">
        <CdsSafetyAlerts
          auditResult={auditResult} isAuditing={isAuditing} safeAlternativesMap={safeAlternativesMap}
          onSwapDrug={(oldName, newName) => setPrescribedDrugs(prescribedDrugs.map(d => d.name.toLowerCase() === oldName.toLowerCase() ? { ...d, name: newName } : d))}
        />
      </div>
    </div>
  );
};
