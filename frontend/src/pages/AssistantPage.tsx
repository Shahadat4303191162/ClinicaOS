import React, { useState, useEffect } from 'react';
import { UserPlus, UploadCloud, FileText, CheckCircle2, Users, Sparkles, X } from 'lucide-react';
import { QueueItem } from '../types/clinical';

interface AssistantPageProps {
  apiBase: string;
  onSelectPatient: (item: QueueItem) => void;
}

export const AssistantPage: React.FC<AssistantPageProps> = ({ apiBase, onSelectPatient }) => {
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [age, setAge] = useState<number>(45);
  const [gender, setGender] = useState<'Male' | 'Female'>('Male');
  const [creatinine, setCreatinine] = useState<number>(1.1);
  const [allergies, setAllergies] = useState('');
  const [chronic, setChronic] = useState('');

  // মাল্টি-ফাইল / PDF আপলোড ও এক্সট্র্যাক্টেড ফিচার স্টেট
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [reportHighlights, setReportHighlights] = useState('');
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [statusMsg, setStatusMsg] = useState('');

  const fetchQueue = () => {
    fetch(`${apiBase}/api/reception/queue`)
      .then(res => res.json())
      .then(data => setQueue(data.queue || []));
  };

  useEffect(() => {
    fetchQueue();
  }, [apiBase]);

  // একাধিক ছবি (৫-১০টি) বা মাল্টি-পেজ PDF একসাথে আপলোড ও প্রসেস করা
  const handleMultiFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const filesArray = Array.from(fileList);
    setSelectedFiles(filesArray.map(f => f.name));
    setIsScanning(true);
    setReportHighlights('⏳ Scanning and extracting important clinical features from all uploaded pages...');

    const formData = new FormData();
    filesArray.forEach(file => {
      formData.append('files', file);
    });

    try {
      const res = await fetch(`${apiBase}/api/reception/scan-lab`, {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (data.status === 'SUCCESS') {
        if (data.extracted_creatinine) {
          setCreatinine(data.extracted_creatinine);
        }
        setReportHighlights(data.report_highlights || 'No structured features extracted.');
      }
    } catch (err) {
      setReportHighlights('❌ Failed to process files. Check backend server connection.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    setStatusMsg('⏳ Registering patient into queue...');

    const combinedNotes = [chronic.trim(), reportHighlights ? `[Lab Highlights]: ${reportHighlights.replace(/\n+/g, ' | ')}` : '']
      .filter(Boolean)
      .join(' — ') || 'None';

    try {
      const res = await fetch(`${apiBase}/api/reception/intake`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: phone.trim(),
          name: name.trim(),
          age: Number(age) || 30,
          gender,
          creatinine: Number(creatinine) || 1.0,
          allergies: allergies.trim() || 'None',
          chronic_conditions: combinedNotes
        })
      });
      const data = await res.json();
      if (res.ok && data.status === 'QUEUED') {
        setStatusMsg(`✅ ${data.message}`);
        setPhone('');
        setName('');
        setAllergies('');
        setChronic('');
        setSelectedFiles([]);
        setReportHighlights('');
        fetchQueue();
      } else {
        setStatusMsg(`❌ Error (${res.status}): ${data.detail || JSON.stringify(data)}`);
      }
    } catch (err) {
      setStatusMsg('❌ Network error: Backend server (port 8000) is unreachable.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* বাম কলাম: রোগীর রেজিস্ট্রেশন ও মাল্টি-পেজ রিপোর্ট স্ক্যানার */}
      <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-indigo-600" />
            <h2 className="text-sm font-black uppercase tracking-wider text-slate-800">
              Patient Intake & Multi-Page Lab Report OCR
            </h2>
          </div>
          <span className="text-[11px] font-bold bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded">
            Assistant Desk
          </span>
        </div>

        <form onSubmit={handleRegister} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Phone Number *</label>
              <input
                type="text" required value={phone} onChange={e => setPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:border-indigo-600 outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Patient Full Name *</label>
              <input
                type="text" required value={name} onChange={e => setName(e.target.value)}
                placeholder="e.g. Rahim Uddin"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:border-indigo-600 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Age (Years)</label>
              <input
                type="number" value={age} onChange={e => setAge(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Gender</label>
              <select
                value={gender} onChange={e => setGender(e.target.value as 'Male' | 'Female')}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white outline-none"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Creatinine (mg/dL)</label>
              <input
                type="number" step="0.01" value={creatinine} onChange={e => setCreatinine(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs font-bold text-indigo-700 border border-indigo-300 bg-indigo-50/40 rounded-lg outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Known Drug Allergies</label>
              <input
                type="text" value={allergies} onChange={e => setAllergies(e.target.value)}
                placeholder="e.g. Penicillin, Sulfa (or leave blank)"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Chronic Conditions</label>
              <input
                type="text" value={chronic} onChange={e => setChronic(e.target.value)}
                placeholder="e.g. Hypertension, Type 2 Diabetes"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg outline-none"
              />
            </div>
          </div>

          {/* মাল্টি-পেজ PDF এবং একাধিক ইমেজ আপলোড বক্স */}
          <div className="p-4 rounded-xl border-2 border-dashed border-indigo-200 bg-indigo-50/30 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <UploadCloud className="w-4 h-4 text-indigo-600" />
                  Upload Previous Lab Reports (Multi-Page PDF or 5–10 Images)
                </h4>
                <p className="text-[11px] text-slate-500">
                  Select a multi-page PDF document or multiple report photos at once.
                </p>
              </div>
              <label className="cursor-pointer px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-sm transition">
                <span>{isScanning ? 'Scanning...' : '+ Select PDF / Images'}</span>
                <input
                  type="file"
                  multiple
                  accept=".pdf,image/*"
                  onChange={handleMultiFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* আপলোড করা ফাইলগুলোর ব্যাজ তালিকা */}
            {selectedFiles.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {selectedFiles.map((fname, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-indigo-200 text-[11px] font-medium text-indigo-800">
                    <FileText className="w-3 h-3 text-indigo-500" /> {fname}
                  </span>
                ))}
                <button
                  type="button"
                  onClick={() => { setSelectedFiles([]); setReportHighlights(''); }}
                  className="text-[11px] text-rose-600 hover:underline px-1.5 flex items-center gap-0.5"
                >
                  <X className="w-3 h-3" /> Clear
                </button>
              </div>
            )}
          </div>

          {/* নিচের নতুন ঘর: রিপোর্ট থেকে তুলে আনা গুরুত্বপূর্ণ ফিচারসমূহ */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500" />
                Extracted Important Report Features & Lab Summary
              </label>
              <span className="text-[10px] text-slate-400 font-medium">Auto-extracted & editable</span>
            </div>
            <textarea
              rows={5}
              value={reportHighlights}
              onChange={e => setReportHighlights(e.target.value)}
              placeholder="Important biomarkers (Creatinine, HbA1c, Urea, Hemoglobin) and key findings from uploaded PDF/images will appear here automatically..."
              className="w-full p-3 text-xs font-mono leading-relaxed text-slate-800 bg-white border border-slate-300 rounded-lg focus:border-indigo-600 outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-slate-900 hover:bg-indigo-600 text-white font-bold rounded-lg text-xs uppercase tracking-wider shadow-md transition flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Register & Send Patient to Doctor's Queue</span>
          </button>

          {statusMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
              {statusMsg}
            </div>
          )}
        </form>
      </div>

      {/* ডান কলাম: ডাক্তারের অপেক্ষমাণ রোগীদের তালিকা (Waiting Queue) */}
      <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-600" /> Active Doctor Queue ({queue.length})
            </h3>
            <button onClick={fetchQueue} className="text-[11px] font-bold text-indigo-600 hover:underline">
              Refresh
            </button>
          </div>

          <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
            {queue.length === 0 ? (
              <div className="text-center py-16 text-slate-400 text-xs border border-dashed rounded-xl">
                No patients waiting in queue. Register a patient on the left.
              </div>
            ) : (
              queue.map((item) => (
                <div
                  key={item.id}
                  onClick={() => onSelectPatient(item)}
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-indigo-500 hover:bg-indigo-50/40 cursor-pointer transition flex items-center justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-white">
                        {item.patient_id}
                      </span>
                      <span className="text-xs font-bold text-slate-900">{item.patient_name}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {item.age}Y • {item.gender} • Serum Cr: <b className="text-indigo-700">{item.creatinine} mg/dL</b>
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg">
                    Open Scribe →
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
