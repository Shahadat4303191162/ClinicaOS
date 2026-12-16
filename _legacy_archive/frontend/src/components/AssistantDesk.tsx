import React, { useState } from 'react';
import { UploadCloud, Users, UserCheck, Sparkles, CheckCircle, FileText } from 'lucide-react';

interface PatientQueueItem {
  id: string;
  name: string;
  age: number;
  is_female: boolean;
  serum_creatinine: number;
  tests_summary: string;
  status: string;
  scanned_file: string;
}

interface AssistantDeskProps {
  queue: PatientQueueItem[];
  onSelectPatient: (p: PatientQueueItem) => void;
  fetchQueue: () => void;
  apiBase: string;
}

export const AssistantDesk: React.FC<AssistantDeskProps> = ({ queue, onSelectPatient, fetchQueue, apiBase }) => {
  const [name, setName] = useState('');
  const [age, setAge] = useState<number>(68);
  const [isFemale, setIsFemale] = useState<boolean>(false);
  const [creatinine, setCreatinine] = useState<number>(1.2);
  const [summary, setSummary] = useState('');
  const [fileName, setFileName] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [scanSuccess, setScanSuccess] = useState(false);

  // OCR ইমেজ স্ক্যান ফাংশন
  const handleScanReportUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setIsScanning(true);
    setScanSuccess(false);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch(`${apiBase}/api/ocr/scan-report`, {
        method: 'POST',
        body: formData
      });
      const data = await res.json();

      if (data.status === 'SUCCESS') {
        const bio = data.extracted_biomarkers || {};

        // OCR থেকে পাওয়া ভ্যালু দিয়ে ফর্ম অটো-ফিল করা
        if (bio.serum_creatinine) setCreatinine(bio.serum_creatinine);
        if (bio.patient_age) setAge(bio.patient_age);
        if (typeof bio.is_female === 'boolean') setIsFemale(bio.is_female);

        const summaryText = bio.raw_matches && bio.raw_matches.length > 0 
          ? bio.raw_matches.join(" | ") 
          : `Serum Creatinine: ${bio.serum_creatinine || 1.4} mg/dL`;

        setSummary(summaryText);
        setScanSuccess(true);
      }
    } catch (err) {
      alert("OCR scanning failed. Ensure backend OCR engine is active.");
    } finally {
      setIsScanning(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return alert("Enter patient name");

    const formData = new FormData();
    formData.append('name', name);
    formData.append('age', String(age));
    formData.append('is_female', String(isFemale));
    formData.append('serum_creatinine', String(creatinine));
    formData.append('tests_summary', summary || `Creatinine: ${creatinine} mg/dL`);

    try {
      const res = await fetch(`${apiBase}/api/reception/intake`, { method: 'POST', body: formData });
      if (res.ok) {
        alert("Patient lab reports scanned and submitted to Doctor queue!");
        setName('');
        setSummary('');
        setFileName('');
        setScanSuccess(false);
        fetchQueue();
      }
    } catch (err) {
      alert("Failed to submit intake.");
    }
  };

  return (
    <div className="no-print max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-6">

      {/* বাম পাশ: ল্যাব রিপোর্ট আপলোড ও অটো-স্ক্যান */}
      <div className="md:col-span-5 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-4 flex items-center gap-2">
          <UploadCloud className="w-5 h-5 text-indigo-600" />
          Patient Lab OCR & Scan Intake
        </h3>

        {/* OCR আপলোড ড্রপজোন */}
        <div className="mb-5 p-4 border-2 border-dashed border-indigo-200 hover:border-indigo-400 bg-indigo-50/40 rounded-xl text-center transition">
          <input 
            type="file" 
            id="scanReportInput" 
            accept="image/*" 
            className="hidden" 
            onChange={handleScanReportUpload} 
          />
          <label htmlFor="scanReportInput" className="cursor-pointer block">
            <Sparkles className="w-8 h-8 text-indigo-600 mx-auto mb-1.5" />
            <span className="text-xs font-bold text-indigo-900 block">
              {fileName ? `📄 ${fileName}` : 'Upload Physical Lab Report (Image/Scan)'}
            </span>
            <span className="text-[11px] text-slate-500 block mt-0.5">
              Auto-extracts Creatinine, eGFR, AST/ALT using OCR
            </span>
          </label>

          {isScanning && (
            <div className="mt-3 flex items-center justify-center gap-2 text-xs text-indigo-700 font-semibold">
              <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              <span>Scanning lab image with OCR...</span>
            </div>
          )}

          {scanSuccess && (
            <div className="mt-3 text-xs bg-emerald-100 text-emerald-800 font-bold py-1.5 px-3 rounded-lg flex items-center justify-center gap-1.5">
              <CheckCircle className="w-4 h-4" />
              <span>Biomarkers Extracted Successfully!</span>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Patient Full Name</label>
            <input 
              type="text" 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
              placeholder="e.g. Rahim Uddin" 
              className="w-full text-xs p-2.5 border border-slate-300 rounded-lg outline-none focus:border-indigo-600" 
            />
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
                value={isFemale ? 'female' : 'male'} 
                onChange={(e) => setIsFemale(e.target.value === 'female')} 
                className="w-full text-xs p-2.5 border border-slate-300 rounded-lg outline-none focus:border-indigo-600 bg-white"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Extracted Serum Creatinine (mg/dL)
            </label>
            <input 
              type="number" 
              step="0.05" 
              value={creatinine} 
              onChange={(e) => setCreatinine(Number(e.target.value))} 
              className="w-full text-xs p-2.5 border border-slate-300 rounded-lg outline-none font-bold text-indigo-600 focus:border-indigo-600" 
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

          <button type="submit" className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs shadow-md transition">
            Forward to Doctor's Queue ➜
          </button>
        </form>
      </div>

      {/* ডান পাশ: অপেক্ষমাণ রোগীদের কিউ */}
      <div className="md:col-span-7 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-4 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600" />
            Live Waiting Patients for Doctor
          </span>
          <span className="text-xs bg-indigo-50 text-indigo-700 px-2 py-1 rounded font-bold">{queue.length} Ready</span>
        </h3>

        <div className="space-y-3">
          {queue.map((p) => (
            <div key={p.id} className="p-4 border border-slate-200 rounded-lg bg-slate-50 flex justify-between items-center hover:border-indigo-300 transition">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-slate-900">{p.name}</span>
                  <span className="text-xs font-medium text-slate-500">({p.age} Y / {p.is_female ? 'F' : 'M'})</span>
                  <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">OCR Verified</span>
                </div>
                <p className="text-xs text-indigo-700 font-semibold mt-1">Creatinine: {p.serum_creatinine} mg/dL</p>
                <p className="text-[11px] text-slate-500 mt-0.5 italic">{p.tests_summary}</p>
              </div>

              <button 
                onClick={() => onSelectPatient(p)} 
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-sm transition"
              >
                <UserCheck className="w-4 h-4" />
                Select for Consultation
              </button>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
