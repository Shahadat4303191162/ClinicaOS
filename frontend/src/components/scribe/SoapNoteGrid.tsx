import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { SOAPData } from '../../types/clinical';

export const SoapNoteGrid: React.FC<{ soap: SOAPData }> = ({ soap }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <div className="p-4 bg-blue-50/50 border border-blue-200 rounded-xl space-y-2">
        <div className="flex items-center gap-2 text-blue-800 font-black text-xs uppercase">
          <span className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center">S</span>
          <span>Subjective (Complaints)</span>
        </div>
        <p className="text-xs text-slate-800 font-semibold"><b>Chief Complaint:</b> {soap.subjective.chief_complaint}</p>
        <p className="text-xs text-slate-600">{soap.subjective.history_of_present_illness}</p>
      </div>

      <div className="p-4 bg-emerald-50/50 border border-emerald-200 rounded-xl space-y-2">
        <div className="flex items-center gap-2 text-emerald-800 font-black text-xs uppercase">
          <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center">O</span>
          <span>Objective (Vitals & Labs)</span>
        </div>
        <div className="p-2.5 bg-white border border-emerald-200 rounded-lg text-xs font-bold text-emerald-900">📊 {soap.objective.vitals_and_labs}</div>
        <p className="text-xs text-slate-700">{soap.objective.clinical_observations}</p>
      </div>

      <div className="p-4 bg-amber-50/50 border border-amber-200 rounded-xl space-y-2">
        <div className="flex items-center gap-2 text-amber-900 font-black text-xs uppercase">
          <span className="w-6 h-6 rounded-full bg-amber-600 text-white flex items-center justify-center">A</span>
          <span>Assessment (Diagnosis)</span>
        </div>
        <p className="text-xs text-slate-900 font-bold">🎯 {soap.assessment.primary_diagnosis}</p>
        <div className="space-y-1 mt-2">
          {soap.assessment.risk_factors.map((risk, i) => (
            <div key={i} className="text-[11px] text-amber-900 bg-white border border-amber-200 p-1.5 rounded flex items-center gap-1.5 font-medium">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> <span>{risk}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
        <div className="flex items-center gap-2 text-slate-800 font-black text-xs uppercase">
          <span className="w-6 h-6 rounded-full bg-slate-700 text-white flex items-center justify-center">P</span>
          <span>Plan & Investigations</span>
        </div>
        <p className="text-xs text-slate-700"><b>Instructions:</b> {soap.plan.patient_instructions}</p>
        <div className="flex flex-wrap gap-1 mt-2">
          {soap.plan.ordered_investigations.map((test, i) => (
            <span key={i} className="text-[10px] bg-white border border-slate-300 px-2 py-0.5 rounded text-slate-700 font-medium">▪ {test}</span>
          ))}
        </div>
      </div>
    </div>
  );
};
