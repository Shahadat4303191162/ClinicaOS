import React from 'react';
import { Stethoscope, Save, Printer } from 'lucide-react';

interface RxHeaderStripProps {
  patientId: string;
  patientName: string;
  setPatientName: (v: string) => void;
  age: number;
  setAge: (v: number) => void;
  isFemale: boolean;
  setIsFemale: (v: boolean) => void;
  creatinine: number;
  setCreatinine: (v: number) => void;
  egfr?: number;
  isBlocked: boolean;
  isSaved: boolean;
  onSave: () => void;
  onPrint: () => void;
}

export const RxHeaderStrip: React.FC<RxHeaderStripProps> = ({
  patientId, patientName, setPatientName, age, setAge, isFemale, setIsFemale,
  creatinine, setCreatinine, egfr, isBlocked, isSaved, onSave, onPrint
}) => {
  return (
    <>
      <div className="border-b-2 border-slate-100 p-6 bg-slate-50 flex justify-between items-start print:bg-white print-border-b print:px-2 print:py-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-700 print:text-black">
            <Stethoscope className="w-6 h-6 print:text-black" />
            <h1 className="text-xl font-bold tracking-tight print:text-2xl">ClinicaOS Digital Health</h1>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">Autonomous Clinical Decision Support Unit</p>
          <div className="mt-3 text-xs text-slate-600 print:text-black">
            <p className="font-semibold text-slate-700 print:font-bold text-sm">Dr. S. Hossen, MD, FCPS</p>
            <p>Consultant - Internal Medicine & Nephrology | Reg: A-84920</p>
          </div>
        </div>

        <div className="no-print flex items-center gap-2">
          <button onClick={onSave} className="flex items-center gap-1.5 px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-bold">
            <Save className="w-4 h-4" /> {isSaved ? '✓ Saved' : 'Save Rx'}
          </button>
          <button onClick={onPrint} className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold shadow-sm ${isBlocked ? 'bg-rose-50 text-rose-700 border-2 border-rose-500' : 'bg-slate-900 text-white'}`}>
            <Printer className="w-4 h-4" /> {isBlocked ? '🔒 Blocked' : 'Print Rx'}
          </button>
        </div>
      </div>

      <div className="p-6 border-b border-slate-100 bg-white grid grid-cols-2 sm:grid-cols-4 gap-4 print:grid-cols-4 print:px-2 print:py-3 print:border-b-2 print:border-slate-300">
        <div>
          <label className="text-[11px] font-semibold uppercase text-slate-400 block mb-1">Patient ({patientId})</label>
          <input type="text" value={patientName} onChange={(e) => setPatientName(e.target.value)} className="no-print w-full text-sm font-semibold border-b border-slate-200 outline-none pb-1" />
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
          <span className={`text-sm font-extrabold px-2 py-0.5 rounded print:p-0 print:text-black ${egfr && egfr < 30 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
            {egfr ? `${egfr} mL/min` : '--'}
          </span>
        </div>
      </div>
    </>
  );
};
