import React from 'react';
import { Stethoscope } from 'lucide-react';
import { SuggestedDrug } from '../../types/clinical';

interface DrugAdvisoryBoxProps {
  drugs: SuggestedDrug[];
  onToggleDrug: (index: number) => void;
}

export const DrugAdvisoryBox: React.FC<DrugAdvisoryBoxProps> = ({ drugs, onToggleDrug }) => {
  return (
    <div className="p-5 bg-indigo-50/60 border border-indigo-200 rounded-xl space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-indigo-900 font-black text-xs uppercase tracking-wider">
          <Stethoscope className="w-4 h-4 text-indigo-600" />
          <span>AI Recommended Drug Regimen (Advisory Only — Doctor Review Required)</span>
        </div>
        <span className="text-[11px] text-indigo-600 italic">*Doctor retains 100% prescribing authority</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
        {drugs.map((drug, idx) => (
          <div key={idx} className={`p-3 rounded-lg border transition flex items-start justify-between ${drug.selected ? 'bg-white border-indigo-400 shadow-sm' : 'bg-slate-100 border-slate-200 opacity-60'}`}>
            <div className="flex items-start gap-3">
              <input type="checkbox" checked={drug.selected} onChange={() => onToggleDrug(idx)} className="mt-1 w-4 h-4 text-indigo-600 rounded cursor-pointer" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-xs text-slate-900">{drug.name}</span>
                  <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono">{drug.dosage}</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">{drug.rationale}</p>
              </div>
            </div>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${drug.selected ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200 text-slate-600'}`}>
              {drug.selected ? 'Included' : 'Ignored'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
