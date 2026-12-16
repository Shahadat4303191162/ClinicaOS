import React, { useState } from 'react';
import { History, AlertCircle, Pill, Clock, Edit3 } from 'lucide-react';
import { PastVisit } from '../../types/clinical';

interface LongitudinalHistoryCardProps {
  knownAllergies: string;
  onAddAllergy: (allergy: string) => void;
  chronicConditions: string;
  previousDrugs: string[];
  onAddOngoingDrug: (drug: string) => void;
  onRemoveOngoingDrug: (index: number) => void;
  pastVisits: PastVisit[];
}

export const LongitudinalHistoryCard: React.FC<LongitudinalHistoryCardProps> = ({
  knownAllergies, onAddAllergy, chronicConditions,
  previousDrugs, onAddOngoingDrug, onRemoveOngoingDrug, pastVisits
}) => {
  const [allergyInput, setAllergyInput] = useState('');
  const [drugInput, setDrugInput] = useState('');

  return (
    <div className="bg-white p-5 rounded-xl border-2 border-indigo-100 shadow-sm space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-indigo-600" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
            Longitudinal EHR & Previous Prescription History
          </h3>
        </div>
        <span className="text-[11px] text-slate-500 italic">
          *রোগী আগের প্রেসক্রিপশন না আনলেও চলমান ওষুধ ও অ্যালার্জি নোট করা যাবে
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="p-3.5 bg-rose-50/60 border border-rose-200 rounded-lg flex flex-col justify-between space-y-2">
          <div>
            <span className="font-bold text-rose-900 block mb-1 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 text-rose-600" /> Documented Drug Allergies:
            </span>
            <p className="font-bold text-rose-800 bg-white px-2.5 py-1.5 rounded border border-rose-200">{knownAllergies}</p>
            <p className="text-[11px] text-slate-600 mt-2"><b>Chronic Conditions:</b> {chronicConditions}</p>
          </div>
          <div className="flex gap-1.5 pt-2 border-t border-rose-200/60">
            <input
              type="text" placeholder="Add new allergy..." value={allergyInput}
              onChange={(e) => setAllergyInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && allergyInput.trim()) { onAddAllergy(allergyInput.trim()); setAllergyInput(''); } }}
              className="flex-1 text-[11px] px-2 py-1 border border-rose-300 rounded bg-white outline-none"
            />
            <button
              onClick={() => { if (allergyInput.trim()) { onAddAllergy(allergyInput.trim()); setAllergyInput(''); } }}
              className="px-2.5 py-1 bg-rose-600 text-white rounded text-[11px] font-bold hover:bg-rose-700"
            >+ Add</button>
          </div>
        </div>

        <div className="p-3.5 bg-indigo-50/50 border border-indigo-200 rounded-lg flex flex-col justify-between space-y-2">
          <div>
            <span className="font-bold text-indigo-900 block mb-1.5 flex items-center gap-1">
              <Pill className="w-3.5 h-3.5 text-indigo-600" /> Previous / Ongoing Medications:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {previousDrugs.length === 0 ? (
                <span className="text-slate-400 italic text-[11px]">No prior drugs recorded.</span>
              ) : (
                previousDrugs.map((drug, i) => (
                  <span key={i} className="px-2 py-0.5 bg-white border border-indigo-200 text-indigo-800 font-semibold rounded text-[11px] flex items-center gap-1">
                    💊 {drug}
                    <button onClick={() => onRemoveOngoingDrug(i)} className="text-slate-400 hover:text-rose-600 ml-1">×</button>
                  </span>
                ))
              )}
            </div>
          </div>
          <div className="flex gap-1.5 pt-2 border-t border-indigo-200/60">
            <input
              type="text" placeholder="Patient mentions taking..." value={drugInput}
              onChange={(e) => setDrugInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && drugInput.trim()) { onAddOngoingDrug(drugInput.trim()); setDrugInput(''); } }}
              className="flex-1 text-[11px] px-2 py-1 border border-indigo-300 rounded bg-white outline-none"
            />
            <button
              onClick={() => { if (drugInput.trim()) { onAddOngoingDrug(drugInput.trim()); setDrugInput(''); } }}
              className="px-2.5 py-1 bg-indigo-600 text-white rounded text-[11px] font-bold hover:bg-indigo-700 flex items-center gap-1"
            ><Edit3 className="w-3 h-3" /> Log Drug</button>
          </div>
        </div>

        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
          <span className="font-bold text-slate-700 block mb-1 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-slate-500" /> Past Visits & Renal Progression:
          </span>
          {pastVisits.length === 0 ? (
            <p className="text-slate-400 italic text-[11px]">First visit for this patient.</p>
          ) : (
            <div className="space-y-1.5 max-h-[110px] overflow-y-auto pr-1">
              {pastVisits.map((v, i) => (
                <div key={i} className="p-2 bg-white border border-slate-200 rounded text-[11px]">
                  <div className="flex justify-between font-bold text-slate-700">
                    <span>📅 {v.date}</span>
                    <span className="text-indigo-700">Cr: {v.creatinine} (eGFR: {v.egfr})</span>
                  </div>
                  <p className="text-slate-500 mt-0.5 truncate">{v.notes}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
