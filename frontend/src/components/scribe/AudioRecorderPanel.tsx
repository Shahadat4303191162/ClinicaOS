import React from 'react';
import { Volume2, Mic, Pause, Play, Square, UploadCloud } from 'lucide-react';

interface AudioRecorderPanelProps {
  isRecording: boolean;
  isPaused: boolean;
  seconds: number;
  isProcessing: boolean;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onAudioUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const AudioRecorderPanel: React.FC<AudioRecorderPanelProps> = ({
  isRecording, isPaused, seconds, isProcessing,
  onStart, onPause, onResume, onStop, onAudioUpload
}) => {
  const formatTime = (s: number) => `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;

  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between h-full">
      <div>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-rose-600" /> Live Audio Scribe
          </h3>
          <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${isRecording ? 'bg-rose-100 text-rose-700 animate-pulse' : 'bg-slate-100 text-slate-600'}`}>
            {isRecording ? (isPaused ? '⏸️ PAUSED' : '🔴 RECORDING') : 'READY'}
          </span>
        </div>

        <div className="p-6 rounded-xl bg-slate-900 text-white flex flex-col items-center justify-center my-4">
          <div className="text-3xl font-mono font-bold tracking-widest mb-2 text-rose-400">{formatTime(seconds)}</div>
          <p className="text-[11px] text-slate-400">
            {isRecording ? (isPaused ? 'Audio paused.' : 'Listening to Doctor & Patient...') : 'Record conversation or upload file.'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4">
          {!isRecording ? (
            <button onClick={onStart} className="col-span-2 py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-xs shadow-md flex items-center justify-center gap-2">
              <Mic className="w-4 h-4" /> Start Consultation Recording
            </button>
          ) : (
            <>
              {!isPaused ? (
                <button onClick={onPause} className="py-2.5 bg-amber-500 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-1.5">
                  <Pause className="w-4 h-4" /> Pause
                </button>
              ) : (
                <button onClick={onResume} className="py-2.5 bg-emerald-600 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-1.5">
                  <Play className="w-4 h-4" /> Resume
                </button>
              )}
              <button onClick={onStop} className="py-2.5 bg-slate-900 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-1.5">
                <Square className="w-4 h-4 fill-white" /> Stop & Synthesize
              </button>
            </>
          )}
        </div>

        <div className="pt-4 border-t border-slate-100 text-center">
          <input type="file" id="audioUploadInput" accept="audio/*" className="hidden" onChange={onAudioUpload} />
          <label htmlFor="audioUploadInput" className="cursor-pointer inline-flex items-center gap-2 text-xs font-bold text-indigo-600 bg-indigo-50 px-3.5 py-2 rounded-lg border border-indigo-200">
            <UploadCloud className="w-4 h-4" /> Upload Consultation Audio (.mp3/.wav)
          </label>
        </div>
      </div>

      {isProcessing && (
        <div className="mt-4 p-3 bg-indigo-50 border border-indigo-200 rounded-lg text-xs text-indigo-800 flex items-center gap-3">
          <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <span>Diarizing speakers & synthesizing clinical SOAP...</span>
        </div>
      )}
    </div>
  );
};
