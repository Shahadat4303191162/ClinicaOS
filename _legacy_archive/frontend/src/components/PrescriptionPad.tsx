import React, { useState } from 'react';
import { 
  Printer, 
  Stethoscope, 
  Plus, 
  Trash2, 
  FileCheck, 
  ShieldAlert, 
  ShieldCheck, 
  AlertOctagon, 
  ArrowRightLeft, 
  ChevronUp, 
  ChevronDown,
  Save
} from 'lucide-react';

interface DrugItem {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
}

interface SafetyAlert {
  type: string;
  severity: 'Contraindicated' | 'Major' | 'Moderate';
  target: string;
  mechanism?: string;
  clinical_risk?: string;
  mitigation_strategy?: string;
  details?: string;
  clinical_guidance?: string;
}

interface AuditResult {
  status: 'CLEARED' | 'FLAGGED_WITH_WARNINGS' | 'CONTRAINDICATED';
  patient_metrics: {
    calculated_egfr: number;
    ckd_stage: string;
  };
  total_alerts: number;
  alerts: SafetyAlert[];
}

interface PrescriptionPadProps {
  patientId: string;
  patientName: string;
  setPatientName: (name: string) => void;
  age: number;
  setAge: (age: number) => void;
  isFemale: boolean;
  setIsFemale: (f: boolean) => void;
  creatinine: number;
  setCreatinine: (c: number) => void;
  scannedReportNote: string;
  prescribedDrugs: DrugItem[];
  setPrescribedDrugs: (drugs: DrugItem[]) => void;
  availableDrugs: { name: string }[];
  auditResult: AuditResult | null;
  isAuditing: boolean;
  safeAlternativesMap: Record<string, string[]>;
}

export const PrescriptionPad: React.FC<PrescriptionPadProps> = ({
  patientId,
  patientName,
  setPatientName,
  age,
  setAge,
  isFemale,
  setIsFemale,
  creatinine,
  setCreatinine,
  scannedReportNote,
  prescribedDrugs,
  setPrescribedDrugs,
  availableDrugs,
  auditResult,
  isAuditing,
  safeAlternativesMap
}) => {
  const [clinicalTests, setClinicalTests] = useState<string[]>([
    'Serum Creatinine & Electrolytes',
    'eGFR Monitoring (Repeat in 2 weeks)'
  ]);
  const [newTestInput, setNewTestInput] = useState('');
  const [expandedAlert, setExpandedAlert] = useState<number | null>(null);
  const [showOverrideModal, setShowOverrideModal] = useState<boolean>(false);
  const [overrideAcknowledged, setOverrideAcknowledged] = useState<boolean>(false);
  const [overrideReason, setOverrideReason] = useState<string>('');
  const [isSaved, setIsSaved] = useState(false);

  const handleSaveVisitRecord = async () => {
    const drugString = prescribedDrugs.filter(d => d.name.trim()).map(d => `${d.name} ${d.dosage}`).join(", ");
    try {
      const res = await fetch('http://127.0.0.1:8000/api/patient/save-visit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient_id: patientId,
          serum_creatinine: creatinine,
          calculated_egfr: auditResult?.patient_metrics.calculated_egfr || 54.75,
          prescribed_drugs: drugString,
          notes: 'Final prescription signed off by attending physician.'
        })
      });
      if (res.ok) {
        setIsSaved(true);
        alert(`Prescription saved to longitudinal database for ${patientName} (${patientId})!`);
      }
    } catch (e) {
      alert("Failed to save visit record.");
    }
  };

  const handleAddDrug = () => {
    setPrescribedDrugs([
      ...prescribedDrugs,
      { id: Date.now().toString(), name: '', dosage: '500mg', frequency: '1+0+1' }
    ]);
  };

  const handleRemoveDrug = (id: string) => {
    setPrescribedDrugs(prescribedDrugs.filter(d => d.id !== id));
  };

  const handleDrugChange = (id: string, field: keyof DrugItem, value: string) => {
    setPrescribedDrugs(prescribedDrugs.map(d => d.id === id ? { ...d, [field]: value } : d));
  };

  const handleSwapDrug = (oldDrugName: string, newDrugName: string) => {
    setPrescribedDrugs(prescribedDrugs.map(d => 
      d.name.toLowerCase() === oldDrugName.toLowerCase() ? { ...d, name: newDrugName } : d
    ));
  };

  const handleAddTest = () => {
    if (newTestInput.trim()) {
      setClinicalTests([...clinicalTests, newTestInput.trim()]);
      setNewTestInput('');
    }
  };

  const isContraindicated = auditResult?.status === 'CONTRAINDICATED';
  const hasHighRiskAlert = auditResult && auditResult.alerts.some(
    a => a.severity.toLowerCase() === 'contraindicated' || a.severity.toLowerCase() === 'major'
  );

  return (
    <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 print:block">

      {/* Print Specific CSS */}
      <style>{`
        @media print {
          @page { size: A4; margin: 10mm 12mm; }
          body { background: white !important; color: #000 !important; -webkit-print-color-adjust: exact !important; }
          .no-print { display: none !important; }
          .print-sheet { box-shadow: none !important; border: none !important; width: 100% !important; margin: 0 !important; padding: 0 !important; }
          .print-border-b { border-bottom: 2px solid #0f172a !important; }
          .print-left-divider { border-right: 2px solid #cbd5e1 !important; }
        }
      `}</style>

      {/* Override Safety Modal */}
      {showOverrideModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border-2 border-red-500">
            <div className="flex items-center gap-3 text-red-600 mb-3">
              <AlertOctagon className="w-8 h-8" />
              <h2 className="text-lg font-black uppercase">Emergency Safety Hard-Stop</h2>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed mb-4">
              Prescription contains <b>CONTRAINDICATED</b> drug combinations. Override acknowledgment is required to proceed.
            </p>
            <div className="mb-4">
              <label className="block text-xs font-bold text-slate-700 mb-1">Override Reason:</label>
              <textarea 
                rows={2} 
                value={overrideReason} 
                onChange={(e) => setOverrideReason(e.target.value)} 
                placeholder="Clinical justification..." 
                className="w-full text-xs p-2.5 border border-slate-300 rounded-lg outline-none" 
              />
            </div>
            <label className="flex items-center gap-2 cursor-pointer mb-6">
              <input 
                type="checkbox" 
                checked={overrideAcknowledged} 
                onChange={(e) => setOverrideAcknowledged(e.target.checked)} 
                className="w-4 h-4 text-red-600 rounded" 
              />
              <span className="text-xs font-bold text-slate-800">I authorize clinical override.</span>
            </label>
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowOverrideModal(false)} className="px-4 py-2 border rounded-lg text-xs font-semibold">Cancel</button>
              <button 
                disabled={!overrideAcknowledged || !overrideReason.trim()} 
                onClick={() => { setShowOverrideModal(false); setTimeout(() => window.print(), 200); }} 
                className="px-4 py-2 bg-red-600 disabled:bg-slate-300 text-white rounded-lg text-xs font-bold"
              >
                Authorize & Print
              </button>
            </div>
          </div>
        </div>
      )}

      {/* বাম পাশ: ডিজিটাল প্রেসক্রিপশন প্যাড (৭ কলাম) */}
      <div className="lg:col-span-7 bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden flex flex-col justify-between print-sheet">
        <div>
          {/* প্রেসক্রিপশন হেডার */}
          <div className="border-b-2 border-slate-100 p-6 bg-slate-50 flex justify-between items-start print:bg-white print-border-b print:px-2 print:py-4">
            <div>
              <div className="flex items-center gap-2 text-indigo-700 print:text-black">
                <Stethoscope className="w-6 h-6 print:text-black"/>
                <h1 className="text-xl font-bold tracking-tight print:text-2xl">ClinicaOS Digital Health</h1>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-1 print:text-slate-700">Autonomous Clinical Decision Support Unit</p>
              <div className="mt-3 text-xs text-slate-600 print:text-black">
                <p className="font-semibold text-slate-700 print:font-bold text-sm">Dr. S. Hossen, MD, FCPS</p>
                <p>Consultant - Internal Medicine & Nephrology</p>
                <p>Reg No: A-84920 | Sejong University Medical Center</p>
              </div>
            </div>

            <div className="no-print flex items-center gap-2">
              <button 
                onClick={handleSaveVisitRecord}
                className="flex items-center gap-1.5 px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-bold transition"
              >
                <Save className="w-4 h-4"/>
                {isSaved ? '✓ Saved' : 'Save Rx'}
              </button>

              <button 
                onClick={() => {
                  if (isContraindicated && !overrideAcknowledged) setShowOverrideModal(true);
                  else window.print();
                }}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold shadow-sm transition ${
                  isContraindicated && !overrideAcknowledged ? 'bg-rose-50 text-rose-700 border-2 border-rose-500' : 'bg-slate-900 hover:bg-black text-white'
                }`}
              >
                <Printer className="w-4 h-4"/>
                {isContraindicated && !overrideAcknowledged ? '🔒 Blocked' : 'Print Rx'}
              </button>
            </div>
          </div>

          {/* পেশেন্ট ও ল্যাব স্ট্রিপ */}
          <div className="p-6 border-b border-slate-100 bg-white grid grid-cols-2 sm:grid-cols-4 gap-4 print:grid-cols-4 print:px-2 print:py-3 print:border-b-2 print:border-slate-300">
            <div>
              <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">Patient ({patientId})</label>
              <input type="text" value={patientName} onChange={(e) => setPatientName(e.target.value)} className="no-print w-full text-sm font-semibold border-b border-slate-200 outline-none pb-1 bg-transparent" />
              <span className="hidden print:inline font-bold text-sm">{patientName}</span>
            </div>

            <div>
              <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">Age / Sex</label>
              <div className="no-print flex items-center gap-2">
                <input type="number" value={age} onChange={(e) => setAge(Number(e.target.value))} className="w-12 text-sm font-semibold border-b border-slate-200 outline-none pb-1" />
                <select value={isFemale ? 'F' : 'M'} onChange={(e) => setIsFemale(e.target.value === 'F')} className="text-sm font-semibold border-b border-slate-200 outline-none pb-1 bg-transparent">
                  <option value="M">Male</option>
                  <option value="F">Female</option>
                </select>
              </div>
              <span className="hidden print:inline font-bold text-sm">{age} Y / {isFemale ? 'Female' : 'Male'}</span>
            </div>

            <div>
              <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">Serum Creatinine</label>
              <div className="no-print flex items-center gap-1">
                <input type="number" step="0.05" value={creatinine} onChange={(e) => setCreatinine(Number(e.target.value))} className="w-16 text-sm font-bold text-indigo-700 border-b border-slate-200 outline-none pb-1" />
                <span className="text-xs text-slate-400">mg/dL</span>
              </div>
              <span className="hidden print:inline font-bold text-sm">{creatinine} mg/dL</span>
            </div>

            <div>
              <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">Calculated eGFR</label>
              <div className="flex items-center gap-1.5">
                <span className={`text-sm font-extrabold px-2 py-0.5 rounded print:p-0 print:text-black ${
                  auditResult?.patient_metrics.calculated_egfr && auditResult.patient_metrics.calculated_egfr < 30 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                }`}>
                  {auditResult ? `${auditResult.patient_metrics.calculated_egfr}` : '--'}
                </span>
                <span className="text-[10px] text-slate-500 font-medium print:text-slate-700">mL/min</span>
              </div>
            </div>
          </div>

          {/* প্রেসক্রিপশন বডি: বামে ২ ইঞ্চি মার্জিন + ডানে Rx */}
          <div className="grid grid-cols-12 min-h-[460px]">
            <div className="col-span-4 border-r border-slate-200 p-4 bg-slate-50/50 print:bg-white print-left-divider print:p-2 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3 border-b border-slate-200 pb-2">
                  <span className="text-xs font-black uppercase text-slate-600 tracking-wider">Investigations</span>
                  <FileCheck className="w-3.5 h-3.5 text-slate-400"/>
                </div>
                <div className="space-y-2">
                  {clinicalTests.map((test, idx) => (
                    <div key={idx} className="flex items-start justify-between text-xs text-slate-700 bg-white print:bg-transparent border print:border-none border-slate-200 p-2 rounded print:p-1">
                      <span className="leading-snug font-medium">▪ {test}</span>
                      <button onClick={() => setClinicalTests(clinicalTests.filter((_, i) => i !== idx))} className="no-print text-slate-400 hover:text-red-500 ml-1">✕</button>
                    </div>
                  ))}
                </div>
                <div className="no-print mt-3 pt-2 border-t border-slate-200">
                  <input type="text" placeholder="Add lab test..." value={newTestInput} onChange={(e) => setNewTestInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddTest()} className="w-full text-xs p-1.5 border border-slate-200 rounded outline-none bg-white mb-1.5" />
                  <button onClick={handleAddTest} className="w-full py-1 text-[11px] font-bold bg-slate-200 hover:bg-slate-300 text-slate-700 rounded transition">+ Prescribe Test</button>
                </div>
              </div>
              <div className="text-[10px] text-slate-400 italic pt-4">Clinical investigations to be reviewed upon follow-up.</div>
            </div>

            {/* ডানে Rx এরিয়া */}
            <div className="col-span-8 p-6 print:p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-3xl font-serif font-black italic text-indigo-900 print:text-black">℞</span>
                  <span className="no-print text-xs text-slate-400 font-medium">Attending Physician Final Decision</span>
                </div>

                <div className="space-y-3 no-print">
                  {prescribedDrugs.map((drug, index) => (
                    <div key={drug.id} className="flex items-center gap-2 p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                      <span className="text-xs font-bold text-slate-400 w-4 text-center">{index + 1}.</span>
                      <div className="flex-1">
                        <input list={`drug-list-${drug.id}`} placeholder="Medication..." value={drug.name} onChange={(e) => handleDrugChange(drug.id, 'name', e.target.value)} className="w-full text-xs font-bold text-slate-800 bg-white border border-slate-200 rounded px-2 py-1.5 outline-none" />
                        <datalist id={`drug-list-${drug.id}`}>
                          {availableDrugs.map(d => <option key={d.name} value={d.name}>{d.name}</option>)}
                        </datalist>
                      </div>
                      <input type="text" placeholder="Dose" value={drug.dosage} onChange={(e) => handleDrugChange(drug.id, 'dosage', e.target.value)} className="w-20 text-xs bg-white border border-slate-200 rounded px-2 py-1.5 outline-none" />
                      <input type="text" placeholder="1+0+1" value={drug.frequency} onChange={(e) => handleDrugChange(drug.id, 'frequency', e.target.value)} className="w-16 text-xs bg-white border border-slate-200 rounded px-2 py-1.5 outline-none" />
                      <button onClick={() => handleRemoveDrug(drug.id)} className="p-1.5 text-slate-400 hover:text-rose-600 rounded"><Trash2 className="w-4 h-4"/></button>
                    </div>
                  ))}
                  <button onClick={handleAddDrug} className="mt-3 flex items-center gap-1.5 px-3 py-1.5 border-2 border-dashed border-indigo-200 text-indigo-600 hover:bg-indigo-50/50 rounded-lg text-xs font-bold transition w-full justify-center">
                    <Plus className="w-3.5 h-3.5"/>
                    Add Medication
                  </button>
                </div>

                {/* প্রিন্ট ভিউ */}
                <div className="hidden print:block space-y-4 my-2">
                  {prescribedDrugs.filter(d => d.name.trim() !== '').map((drug, index) => (
                    <div key={drug.id} className="flex items-baseline w-full text-base">
                      <span className="font-extrabold mr-1.5 text-slate-900">{index + 1}.</span>
                      <span className="font-bold text-slate-950 text-base mr-2">{drug.name}</span>
                      {drug.dosage && <span className="font-medium text-slate-700 mr-2 text-xs">({drug.dosage})</span>}
                      <div className="flex-1 border-b-2 border-dotted border-slate-400 mx-2 relative top-[-4px]"></div>
                      <span className="font-bold text-slate-900 ml-2 tracking-widest text-sm">{drug.frequency || '1 + 0 + 1'}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="hidden print:flex justify-between items-end mt-32 pt-6 border-t border-slate-300">
                <div className="text-[10px] text-slate-500">
                  <p>ClinicaOS Certified Electronic Prescription</p>
                  <p>Printed: {new Date().toLocaleDateString('en-GB')}</p>
                </div>
                <div className="text-center">
                  <div className="w-44 border-b-2 border-slate-800 mb-1.5"></div>
                  <p className="font-bold text-xs">Doctor's Signature & Seal</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ডান পাশ: CDS গার্ডরেইল (পালসিং এলার্ট ও ভুল ধরিয়ে দেওয়া) */}
      <div className="no-print lg:col-span-5 flex flex-col gap-4">
        <div className={`p-5 rounded-xl border shadow-sm transition-all ${
          !auditResult ? 'bg-white border-slate-200 text-slate-700' : hasHighRiskAlert ? 'alert-emergency-strobe text-white border-red-700' : 'bg-emerald-50 border-emerald-200 text-emerald-900'
        }`}>
          <div className="flex items-center gap-3">
            {isAuditing ? <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" /> : hasHighRiskAlert ? <ShieldAlert className="w-7 h-7 text-white animate-bounce"/> : <ShieldCheck className="w-6 h-6 text-emerald-600"/>}
            <div>
              <h3 className="font-black text-sm tracking-wider uppercase">
                {!auditResult ? 'CDS Auditor Ready' : hasHighRiskAlert ? '🚨 CRITICAL INTERACTION DETECTED' : 'PRESCRIPTION VALIDATED (CLEARED)'}
              </h3>
              <p className={`text-xs mt-0.5 font-medium ${hasHighRiskAlert ? 'text-white/90' : 'text-slate-500'}`}>
                {auditResult ? `Found ${auditResult.total_alerts} alert(s) for patient in ${auditResult.patient_metrics.ckd_stage}` : 'Live interaction auditing ready.'}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {auditResult && auditResult.alerts.map((alert, idx) => {
            const isHighRisk = alert.severity.toLowerCase() === 'contraindicated' || alert.severity.toLowerCase() === 'major';
            const conflictingDrugs = alert.target.split('+').map(s => s.trim());

            return (
              <div key={idx} className={`rounded-xl border shadow-lg overflow-hidden transition-all duration-300 ${isHighRisk ? 'alert-emergency-strobe text-white border-red-700' : 'bg-white border-slate-200 text-slate-800'}`}>
                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <span className={`text-[11px] uppercase font-black px-2.5 py-1 rounded shadow-sm ${isHighRisk ? 'bg-white text-red-700' : 'bg-slate-100 text-slate-700'}`}>
                      {alert.severity} RISK
                    </span>
                    <span className={`text-xs font-bold ${isHighRisk ? 'text-white/90' : 'text-slate-400'}`}>{alert.type}</span>
                  </div>

                  <h4 className={`font-black text-base mt-3 ${isHighRisk ? 'text-white' : 'text-slate-800'}`}>{alert.target}</h4>
                  <p className={`text-xs mt-1.5 leading-relaxed font-semibold ${isHighRisk ? 'text-red-50' : 'text-slate-600'}`}>{alert.clinical_risk || alert.details}</p>

                  <div className={`mt-3 p-3 rounded-lg border text-xs ${isHighRisk ? 'bg-black/30 border-white/25 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'}`}>
                    <div className="flex items-center gap-1.5 font-bold mb-2 text-yellow-300">
                      <ArrowRightLeft className="w-3.5 h-3.5"/>
                      <span>Recommended Safe Substitutions:</span>
                    </div>
                    <div className="space-y-2">
                      {conflictingDrugs.map((drugName) => {
                        const alts = safeAlternativesMap[drugName] || [];
                        if (alts.length === 0) return null;
                        return (
                          <div key={drugName} className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold opacity-90">Switch {drugName} →</span>
                            {alts.map(alt => (
                              <button key={alt} onClick={() => handleSwapDrug(drugName, alt)} className="px-2 py-0.5 rounded text-[11px] font-bold bg-white text-slate-900 hover:bg-emerald-400 hover:text-black transition shadow-sm">
                                + {alt}
                              </button>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <button onClick={() => setExpandedAlert(expandedAlert === idx ? null : idx)} className={`flex items-center gap-1.5 text-xs font-bold mt-4 transition px-2.5 py-1 rounded ${isHighRisk ? 'bg-black/25 text-white' : 'text-indigo-600 bg-indigo-50'}`}>
                    <span>{expandedAlert === idx ? 'Hide Mechanism' : 'View Action & Mechanism'}</span>
                    {expandedAlert === idx ? <ChevronUp className="w-3.5 h-3.5"/> : <ChevronDown className="w-3.5 h-3.5"/>}
                  </button>
                </div>

                {expandedAlert === idx && (
                  <div className={`p-5 text-xs space-y-3 border-t ${isHighRisk ? 'bg-black/20 text-white' : 'bg-slate-50 text-slate-700'}`}>
                    {alert.mechanism && (
                      <div>
                        <span className="font-extrabold block uppercase text-[10px]">Pharmacological Mechanism:</span>
                        <p className="mt-1 leading-relaxed">{alert.mechanism}</p>
                      </div>
                    )}
                    <div>
                      <span className="font-extrabold block uppercase text-[10px] text-yellow-300">Recommended Action:</span>
                      <p className="font-bold mt-1 leading-relaxed">{alert.mitigation_strategy || alert.clinical_guidance}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {auditResult && auditResult.alerts.length === 0 && (
            <div className="bg-white p-8 rounded-xl border border-slate-200 text-center shadow-sm">
              <ShieldCheck className="w-12 h-12 text-emerald-500 mx-auto mb-2"/>
              <h4 className="font-bold text-sm text-slate-800">No Interactions Found</h4>
              <p className="text-xs text-slate-500 mt-1">Prescription is safe for this patient profile.</p>
            </div>
          )}
        </div>
      </div>

    </div>
  );
};
