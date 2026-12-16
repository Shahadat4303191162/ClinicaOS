import React, { useState } from 'react';
import { FileCheck } from 'lucide-react';

interface LabInvestigationsProps {
  tests: string[];
  onAddTest: (test: string) => void;
  onRemoveTest: (index: number) => void;
}

export const LabInvestigations: React.FC<LabInvestigationsProps> = ({ tests, onAddTest, onRemoveTest }) => {
  const [input, setInput] = useState('');

  return (
    <div className="col-span-4 border-r border-slate-200 p-4 bg-slate-50/50 print:bg-white print-left-divider print:p-2 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-3 border-b border-slate-200 pb-2">
          <span className="text-xs font-black uppercase text-slate-600 tracking-wider">Investigations</span>
          <FileCheck className="w-3.5 h-3.5 text-slate-400" />
        </div>
        <div className="space-y-2">
          {tests.map((test, idx) => (
            <div key={idx} className="flex items-start justify-between text-xs text-slate-700 bg-white print:bg-transparent border print:border-none border-slate-200 p-2 rounded print:p-1">
              <span className="leading-snug font-medium">▪ {test}</span>
              <button onClick={() => onRemoveTest(idx)} className="no-print text-slate-400 hover:text-red-500 ml-1">✕</button>
            </div>
          ))}
        </div>
        <div className="no-print mt-3 pt-2 border-t border-slate-200">
          <input
            type="text" placeholder="Add lab test..." value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && input.trim()) { onAddTest(input.trim()); setInput(''); } }}
            className="w-full text-xs p-1.5 border border-slate-200 rounded outline-none bg-white mb-1.5"
          />
          <button
            onClick={() => { if (input.trim()) { onAddTest(input.trim()); setInput(''); } }}
            className="w-full py-1 text-[11px] font-bold bg-slate-200 hover:bg-slate-300 text-slate-700 rounded"
          >+ Prescribe Test</button>
        </div>
      </div>
      <div className="text-[10px] text-slate-400 italic pt-4">Review investigations on next follow-up.</div>
    </div>
  );
};
