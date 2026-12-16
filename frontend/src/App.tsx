import React, { useState, useEffect } from 'react';
import { Stethoscope, Users, Mic, FileCheck2 } from 'lucide-react';
import { AssistantPage } from './pages/AssistantPage';
import { ScribePage } from './pages/ScribePage';
import { PrescriptionPage } from './pages/PrescriptionPage';
import { QueueItem, DrugItem, AuditResult } from './types/clinical';

const API_BASE = 'http://127.0.0.1:8000';

export default function App() {
  const [activePage, setActivePage] = useState<'assistant' | 'scribe' | 'prescription'>('assistant');
  const [queueCount, setQueueCount] = useState<number>(0);

  const [patientId, setPatientId] = useState<string>('P-101');
  const [patientName, setPatientName] = useState<string>('Rahim Uddin');
  const [age, setAge] = useState<number>(68);
  const [isFemale, setIsFemale] = useState<boolean>(false);
  const [creatinine, setCreatinine] = useState<number>(1.4);

  const [prescribedDrugs, setPrescribedDrugs] = useState<DrugItem[]>([
    { name: 'Paracetamol', dosage: '500mg', frequency: '1+0+1', duration: '5 Days' }
  ]);
  const [availableDrugs, setAvailableDrugs] = useState<{ name: string }[]>([]);
  const [auditResult, setAuditResult] = useState<AuditResult | null>(null);
  const [isAuditing, setIsAuditing] = useState<boolean>(false);
  const [safeAlternativesMap, setSafeAlternativesMap] = useState<Record<string, string[]>>({});

  useEffect(() => {
    fetch(`${API_BASE}/api/reception/queue`)
      .then(r => r.json())
      .then(d => setQueueCount((d.queue || []).length))
      .catch(() => {});
  }, [activePage]);

  useEffect(() => {
    fetch(`${API_BASE}/api/drugs`)
      .then(r => r.json())
      .then(d => {
        const list = d.drugs || d || [];
        if (Array.isArray(list)) {
          setAvailableDrugs(list.map((x: any) => (typeof x === 'string' ? { name: x } : { name: x.name })));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (activePage !== 'prescription') return;
    const validDrugNames = prescribedDrugs
      .map(d => d.name.split('(')[0].split('[')[0].trim())
      .filter(Boolean);

    if (validDrugNames.length === 0) return;

    setIsAuditing(true);
    fetch(`${API_BASE}/api/audit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patient_age: Number(age),
        is_female: Boolean(isFemale),
        serum_creatinine: Number(creatinine),
        prescribed_drugs: validDrugNames
      })
    })
      .then(r => r.json())
      .then(data => {
        setAuditResult(data);
        if (data?.safe_alternatives) {
          setSafeAlternativesMap(data.safe_alternatives);
        }
      })
      .catch(err => console.error('Audit API error:', err))
      .finally(() => setIsAuditing(false));
  }, [activePage, prescribedDrugs, creatinine, age, isFemale]);

  const handleSelectPatientFromQueue = (item: QueueItem) => {
    setPatientId(item.patient_id);
    setPatientName(item.patient_name);
    setAge(Number(item.age) || 45);
    setIsFemale((item.gender || '').toLowerCase() === 'female');
    setCreatinine(Number(item.creatinine) || 1.2);
    setAuditResult(null);
    setActivePage('scribe');
  };

  const handleApplyApprovedDrugs = (drugs: string[]) => {
    if (!drugs || drugs.length === 0) return;
    const mapped: DrugItem[] = drugs.map(raw => ({
      name: raw.split('(')[0].split('[')[0].trim(),
      dosage: 'Standard',
      frequency: '1+0+1',
      duration: '5 Days'
    }));
    setPrescribedDrugs(mapped);
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 font-sans pb-12">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm font-black tracking-tight text-slate-900">
                ClinicaOS Modular CDS Workstation
              </h1>
              <p className="text-xs text-slate-500">
                Active Patient: <b className="text-indigo-700">{patientId}</b> — <b>{patientName}</b> ({age}Y, {isFemale ? 'Female' : 'Male'}, Cr: <b className="text-rose-600">{creatinine} mg/dL</b>)
              </p>
            </div>
          </div>

          <nav className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setActivePage('assistant')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                activePage === 'assistant' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:bg-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Page 1: Assistant Desk ({queueCount})</span>
            </button>

            <button
              onClick={() => setActivePage('scribe')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                activePage === 'scribe' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:bg-white'
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              <span>Page 2: Doctor's Audio Scribe</span>
            </button>

            <button
              onClick={() => setActivePage('prescription')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                activePage === 'prescription' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:bg-white'
              }`}
            >
              <FileCheck2 className="w-3.5 h-3.5" />
              <span>Page 3: Prescription & Guardrail</span>
            </button>
          </nav>
        </div>
      </header>

      <main className="px-4 pt-6">
        {activePage === 'assistant' && (
          <AssistantPage apiBase={API_BASE} onSelectPatient={handleSelectPatientFromQueue} />
        )}

        {activePage === 'scribe' && (
          <ScribePage
            apiBase={API_BASE}
            patientId={patientId}
            patientName={patientName}
            age={age}
            isFemale={isFemale}
            creatinine={creatinine}
            onApplyApprovedDrugs={handleApplyApprovedDrugs}
            onProceedToPrescription={() => setActivePage('prescription')}
          />
        )}

        {activePage === 'prescription' && (
          <PrescriptionPage
            patientId={patientId}
            patientName={patientName}
            setPatientName={setPatientName}
            age={age}
            setAge={setAge}
            isFemale={isFemale}
            setIsFemale={setIsFemale}
            creatinine={creatinine}
            setCreatinine={setCreatinine}
            prescribedDrugs={prescribedDrugs}
            setPrescribedDrugs={setPrescribedDrugs}
            availableDrugs={availableDrugs}
            auditResult={auditResult}
            isAuditing={isAuditing}
            apiBase={API_BASE}
            safeAlternativesMap={safeAlternativesMap}
          />
        )}
      </main>
    </div>
  );
}
