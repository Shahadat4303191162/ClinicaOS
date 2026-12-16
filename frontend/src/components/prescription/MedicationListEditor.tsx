import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { DrugItem } from '../../types/clinical';

interface MedicationListEditorProps {
  drugs: DrugItem[];
  availableDrugs: { name: string }[];
  onAdd: () => void;
  onRemove: (id: string) => void;
  onChange: (id: string, field: keyof DrugItem, value: string) => void;
}

export const MedicationListEditor: React.FC<MedicationListEditorProps> = ({
  drugs, availableDrugs, onAdd, onRemove, onChange
}) => {
  return (
    <div className="col-span-8 p-6 print:p-4 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <span className="text-3xl font-serif font-black italic text-indigo-900 print:text-black">℞</span>
          <span className="no-print text-xs text-slate-400 font-medium">Attending Physician Final Decision</span>
        </div>

        <div className="space-y-3 no-print">
          {drugs.map((drug, index) => (
            <div key={drug.id} className="flex items-center gap-2 p-2.5 bg-slate-50 rounded-lg border border-slate-200">
              <span className="text-xs font-bold text-slate-400 w-4 text-center">{index + 1}.</span>
              <div className="flex-1">
                <input
                  list={`drug-list-${drug.id}`} placeholder="Medication..." value={drug.name}
                  onChange={(e) => onChange(drug.id, 'name', e.target.value)}
                  className="w-full text-xs font-bold text-slate-800 bg-white border border-slate-200 rounded px-2 py-1.5 outline-none"
                />
                <datalist id={`drug-list-${drug.id}`}>
                  {availableDrugs.map(d => <option key={d.name} value={d.name}>{d.name}</option>)}
                </datalist>
              </div>
              <input type="text" placeholder="Dose" value={drug.dosage} onChange={(e) => onChange(drug.id, 'dosage', e.target.value)} className="w-20 text-xs bg-white border border-slate-200 rounded px-2 py-1.5 outline-none" />
              <input type="text" placeholder="1+0+1" value={drug.frequency} onChange={(e) => onChange(drug.id, 'frequency', e.target.value)} className="w-16 text-xs bg-white border border-slate-200 rounded px-2 py-1.5 outline-none" />
              <button onClick={() => onRemove(drug.id)} className="p-1.5 text-slate-400 hover:text-rose-600 rounded"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
          <button onClick={onAdd} className="mt-3 flex items-center gap-1.5 px-3 py-1.5 border-2 border-dashed border-indigo-200 text-indigo-600 hover:bg-indigo-50/50 rounded-lg text-xs font-bold w-full justify-center">
            <Plus className="w-3.5 h-3.5" /> Add Medication
          </button>
        </div>

        <div className="hidden print:block space-y-4 my-2">
          {drugs.filter(d => d.name.trim()).map((drug, index) => (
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
  );
};
