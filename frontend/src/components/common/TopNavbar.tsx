import React from 'react';
import { Stethoscope, Users, Mic, FileText } from 'lucide-react';

interface TopNavbarProps {
  activeStage: 1 | 2 | 3;
  setActiveStage: (stage: 1 | 2 | 3) => void;
  patientId: string;
  patientName: string;
  queueCount: number;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  activeStage,
  setActiveStage,
  patientId,
  patientName,
  queueCount
}) => {
  return (
    <header className="no-print max-w-7xl mx-auto mb-6 bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm flex flex-wrap justify-between items-center gap-4">
      <div className="flex items-center gap-3">
        <div className="bg-indigo-600 text-white p-2 rounded-lg shadow-sm">
          <Stethoscope className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-sm font-black text-slate-900 tracking-tight">ClinicaOS Modular CDS Workstation</h1>
          <p className="text-xs text-slate-500">
            Active Patient: <span className="font-mono font-bold text-indigo-700">{patientId}</span> — <span className="font-bold text-slate-800">{patientName}</span>
          </p>
        </div>
      </div>

      <nav className="flex items-center gap-2 bg-slate-100 p-1 rounded-lg">
        <button
          onClick={() => setActiveStage(1)}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-bold transition ${
            activeStage === 1 ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:bg-white'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Page 1: Assistant Desk ({queueCount})</span>
        </button>

        <button
          onClick={() => setActiveStage(2)}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-bold transition ${
            activeStage === 2 ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:bg-white'
          }`}
        >
          <Mic className="w-3.5 h-3.5 text-rose-500" />
          <span>Page 2: Doctor's Audio Scribe</span>
        </button>

        <button
          onClick={() => setActiveStage(3)}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-bold transition ${
            activeStage === 3 ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:bg-white'
          }`}
        >
          <FileText className="w-3.5 h-3.5 text-emerald-600" />
          <span>Page 3: Prescription & Guardrail</span>
        </button>
      </nav>
    </header>
  );
};
