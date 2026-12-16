import React from 'react';
import { Sparkles, Loader2 } from 'lucide-react';

interface LabOcrDropzoneProps {
  isScanning: boolean;
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const LabOcrDropzone: React.FC<LabOcrDropzoneProps> = ({ isScanning, onFileSelect }) => {
  return (
    <div className="mb-4">
      <input type="file" id="labOcrInput" accept="image/*" className="hidden" onChange={onFileSelect} />
      <label
        htmlFor="labOcrInput"
        className="cursor-pointer border-2 border-dashed border-indigo-200 hover:border-indigo-400 bg-indigo-50/40 rounded-xl p-5 flex flex-col items-center justify-center text-center transition"
      >
        {isScanning ? (
          <Loader2 className="w-6 h-6 text-indigo-600 animate-spin mb-1.5" />
        ) : (
          <Sparkles className="w-6 h-6 text-indigo-600 mb-1.5" />
        )}
        <span className="text-xs font-bold text-slate-800">
          {isScanning ? 'Extracting Biomarkers via Local OCR...' : 'Upload Physical Lab Report (Image/Scan)'}
        </span>
        <span className="text-[11px] text-slate-500 mt-0.5">
          Auto-extracts Creatinine, eGFR, AST/ALT using OCR
        </span>
      </label>
    </div>
  );
};
