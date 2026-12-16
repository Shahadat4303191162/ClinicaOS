import React from 'react';
import { Volume2 } from 'lucide-react';
import { DialogueTurn } from '../../types/clinical';

export const DialogueTranscript: React.FC<{ dialogue: DialogueTurn[] }> = ({ dialogue }) => {
  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-full">
      <div className="flex items-center justify-between mb-4 border-b pb-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
          <Volume2 className="w-4 h-4 text-indigo-600" /> Diarized Dialogue Transcript
        </h3>
        <span className="text-xs text-slate-400 font-mono">{dialogue.length} Turns Ingested</span>
      </div>
      <div className="max-h-[290px] overflow-y-auto space-y-2.5 pr-2">
        {dialogue.length === 0 ? (
          <div className="text-center py-16 text-slate-400 border border-dashed rounded-lg text-xs">
            Recorded dialogue turns between Doctor and Patient will appear here.
          </div>
        ) : (
          dialogue.map((turn, idx) => {
            const isDoctor = turn.speaker.toLowerCase() === 'doctor';
            return (
              <div key={idx} className={`p-3 rounded-lg border text-xs leading-relaxed ${isDoctor ? 'bg-indigo-50/70 border-indigo-200 ml-4' : 'bg-slate-50 border-slate-200 mr-4'}`}>
                <div className="flex justify-between items-center mb-0.5">
                  <span className={`font-bold text-[11px] ${isDoctor ? 'text-indigo-700' : 'text-emerald-700'}`}>
                    {isDoctor ? '👨‍⚕️ Doctor' : '🧑 Patient'}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">{turn.start}s - {turn.end}s</span>
                </div>
                <p className="text-slate-800 font-medium">{turn.text}</p>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
