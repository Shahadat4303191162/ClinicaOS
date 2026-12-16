import React from 'react';
import { ArrowRight } from 'lucide-react';

interface PatientIntakeFormProps {
  name: string;
  setName: (v: string) => void;
  phone: string;
  setPhone: (v: string) => void;
  age: number;
  setAge: (v: number) => void;
  isFemale: boolean;
  setIsFemale: (v: boolean) => void;
  creatinine: number;
  setCreatinine: (v: number) => void;
  summary: string;
  setSummary: (v: string) => void;
  isSubmitting: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export const PatientIntakeForm: React.FC<PatientIntakeFormProps> = ({
  name, setName, phone, setPhone, age, setAge, isFemale, setIsFemale,
  creatinine, setCreatinine, summary, setSummary, isSubmitting, onSubmit
}) => {
  return (
    <form onSubmit={onSubmit} className="space-y-3.5">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Patient Full Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Saiful Islam"
            className="w-full text-xs p-2.5 border border-slate-300 rounded-lg outline-none focus:border-indigo-600"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Unique Phone / ID</label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. 01711000103"
            className="w-full text-xs p-2.5 border border-slate-300 rounded-lg outline-none focus:border-indigo-600 font-mono"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Age</label>
          <input
            type="number"
            value={age}
            onChange={(e) => setAge(Number(e.target.value))}
            className="w-full text-xs p-2.5 border border-slate-300 rounded-lg outline-none focus:border-indigo-600"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Sex</label>
          <select
            value={isFemale ? 'F' : 'M'}
            onChange={(e) => setIsFemale(e.target.value === 'F')}
            className="w-full text-xs p-2.5 border border-slate-300 rounded-lg outline-none bg-white focus:border-indigo-600"
          >
            <option value="M">Male</option>
            <option value="F">Female</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-600 mb-1">Extracted Serum Creatinine (mg/dL)</label>
        <input
          type="number"
          step="0.05"
          value={creatinine}
          onChange={(e) => setCreatinine(Number(e.target.value))}
          className="w-full text-xs font-bold text-indigo-700 p-2.5 border border-slate-300 rounded-lg outline-none focus:border-indigo-600"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-600 mb-1">Extracted Lab Summary</label>
        <textarea
          rows={2}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="OCR extracted biomarker notes..."
          className="w-full text-xs p-2.5 border border-slate-300 rounded-lg outline-none focus:border-indigo-600"
        />
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs shadow-md flex items-center justify-center gap-2 transition"
      >
        <span>{isSubmitting ? 'Forwarding...' : "Forward to Doctor's Queue"}</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </form>
  );
};
