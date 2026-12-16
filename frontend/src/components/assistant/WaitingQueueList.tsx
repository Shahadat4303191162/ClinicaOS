import React from 'react';
import { Users, UserCheck } from 'lucide-react';
import { QueuedPatient } from '../../types/clinical';

interface WaitingQueueListProps {
  queue: QueuedPatient[];
  onSelectPatient: (patient: QueuedPatient) => void;
}

export const WaitingQueueList: React.FC<WaitingQueueListProps> = ({ queue, onSelectPatient }) => {
  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
        <h2 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
          <Users className="w-4 h-4 text-indigo-600" />
          Live Waiting Patients for Doctor
        </h2>
        <span className="text-[11px] font-bold bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full">
          {queue.length} READY
        </span>
      </div>

      <div className="space-y-3">
        {queue.length === 0 ? (
          <div className="text-center py-12 text-xs text-slate-400 border border-dashed rounded-lg">
            No patients currently waiting in queue.
          </div>
        ) : (
          queue.map((p, idx) => (
            <div key={idx} className="p-4 rounded-xl border border-slate-200 hover:border-indigo-300 bg-slate-50/50 flex flex-wrap justify-between items-center gap-3 transition">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono font-bold bg-indigo-100 text-indigo-800 px-1.5 py-0.5 rounded">{p.id}</span>
                  <span className="font-bold text-sm text-slate-900">{p.name}</span>
                  <span className="text-xs text-slate-500">({p.age} Y / {p.is_female ? 'F' : 'M'})</span>
                  <span className="text-[10px] font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded">OCR Verified</span>
                </div>
                <p className="text-xs font-bold text-indigo-700 mt-1">Creatinine: {p.serum_creatinine} mg/dL</p>
                <p className="text-[11px] text-slate-500 italic mt-0.5">{p.tests_summary}</p>
              </div>

              <button
                onClick={() => onSelectPatient(p)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Select for Consultation</span>
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
