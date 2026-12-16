import React, { useState, useRef, useEffect } from 'react';
import { 
  Mic, 
  Square, 
  Pause, 
  Play, 
  Volume2, 
  Sparkles, 
  UploadCloud, 
  ArrowRight, 
  CheckCircle2, 
  AlertTriangle,
  Stethoscope,
  History,
  AlertCircle,
  Clock,
  Pill,
  Plus,
  Edit3
} from 'lucide-react';

interface DialogueTurn {
  speaker: string;
  text: string;
  start: number;
  end: number;
}

interface SuggestedDrug {
  name: string;
  dosage: string;
  frequency: string;
  rationale: string;
  selected: boolean;
}

interface PastVisit {
  date: string;
  creatinine: number;
  egfr: number;
  drugs: string;
  notes: string;
}

interface SOAPData {
  subjective: {
    chief_complaint: string;
    history_of_present_illness: string;
    reported_symptoms: string[];
  };
  objective: {
    vitals_and_labs: string;
    clinical_observations: string;
  };
  assessment: {
    primary_diagnosis: string;
    risk_factors: string[];
  };
  plan: {
    prescribed_medications: string[];
    ordered_investigations: string[];
    patient_instructions: string;
  };
}

interface DoctorScribeProps {
  patientId: string;
  patientName: string;
  age: number;
  isFemale: boolean;
  creatinine: number;
  apiBase: string;
  onApplyExtractedData: (data: { age?: number; is_female?: boolean; serum_creatinine?: number; drugs?: string[] }) => void;
  onProceedToPrescription: () => void;
}

export const DoctorScribe: React.FC<DoctorScribeProps> = ({
  patientId,
  patientName,
  age,
  isFemale,
  creatinine,
  apiBase,
  onApplyExtractedData,
  onProceedToPrescription
}) => {
  // Longitudinal EHR & Past History States (Page 2 এর মূল অংশ)
  const [pastVisits, setPastVisits] = useState<PastVisit[]>([]);
  const [knownAllergies, setKnownAllergies] = useState<string>('Checking records...');
  const [chronicConditions, setChronicConditions] = useState<string>('Checking records...');
  const [previousDrugsList, setPreviousDrugsList] = useState<string[]>([]);
  const [newOngoingDrug, setNewOngoingDrug] = useState<string>('');
  const [newAllergyInput, setNewAllergyInput] = useState<string>('');

  // অডিও রেকর্ডিং ও ট্রান্সক্রিপশন স্টেট
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);

  const [dialogue, setDialogue] = useState<DialogueTurn[]>([]);
  const [soapNote, setSoapNote] = useState<SOAPData | null>(null);
  const [suggestedDrugs, setSuggestedDrugs] = useState<SuggestedDrug[]>([]);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // রোগী সিলেক্ট হওয়া মাত্রই ব্যাকএন্ড থেকে তার আগের সমস্ত রেকর্ড ও প্রেসক্রিপশন ফেচ করা
  useEffect(() => {
    if (!patientId) return;
    fetch(`${apiBase}/api/patient/history/${patientId}`)
      .then(res => res.json())
      .then(data => {
        if (data.found) {
          const visits: PastVisit[] = data.past_visits || [];
          setPastVisits(visits);
          setKnownAllergies(data.allergies || 'None Documented');
          setChronicConditions(data.chronic_conditions || 'None');

          // আগের ভিজিটের ওষুধগুলো আলাদা করে লিস্টে রাখা
          if (visits.length > 0 && visits[0].drugs) {
            const parsedDrugs = visits[0].drugs.split(',').map((d: string) => d.trim()).filter(Boolean);
            setPreviousDrugsList(parsedDrugs);
          } else {
            setPreviousDrugsList([]);
          }
        }
      })
      .catch(err => console.error("History fetch error:", err));
  }, [patientId, apiBase]);

  // রোগী কাগজ না আনলে ডাক্তার মুখে শুনে চলমান ওষুধ এখানে যোগ করতে পারবেন
  const handleAddOngoingDrug = () => {
    if (newOngoingDrug.trim()) {
      setPreviousDrugsList([...previousDrugsList, newOngoingDrug.trim()]);
      setNewOngoingDrug('');
    }
  };

  // নতুন কোনো অ্যালার্জি জানা গেলে ডাক্তার এখানে আপডেট করতে পারবেন
  const handleUpdateAllergy = () => {
    if (newAllergyInput.trim()) {
      setKnownAllergies(prev => prev === 'None' || prev === 'None Documented' ? newAllergyInput.trim() : `${prev}, ${newAllergyInput.trim()}`);
      setNewAllergyInput('');
    }
  };

  const startTimer = () => {
    timerRef.current = setInterval(() => {
      setRecordingSeconds((prev) => prev + 1);
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleStartRecording = () => {
    setIsRecording(true);
    setIsPaused(false);
    setRecordingSeconds(0);
    setSoapNote(null);
    setSuggestedDrugs([]);
    startTimer();
  };

  const handlePauseRecording = () => {
    setIsPaused(true);
    stopTimer();
  };

  const handleResumeRecording = () => {
    setIsPaused(false);
    startTimer();
  };

  const requestSOAPNote = async (transcriptText: string) => {
    try {
      const res = await fetch(`${apiBase}/api/llm/generate-soap`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: transcriptText || "Patient consultation with chest infection and renal review.",
          patient_age: age,
          is_female: isFemale,
          serum_creatinine: creatinine
        })
      });
      const data = await res.json();
      setSoapNote(data);

      if (data.plan && data.plan.prescribed_medications) {
        const parsedSuggestions: SuggestedDrug[] = data.plan.prescribed_medications.map((item: string) => {
          const parts = item.split(' ');
          const name = parts[0];
          const dosage = parts.slice(1).join(' ') || '500mg';
          return {
            name,
            dosage,
            frequency: '1+0+1',
            rationale: `AI Advisory based on ${data.assessment?.primary_diagnosis || 'clinical context'}.`,
            selected: true
          };
        });
        setSuggestedDrugs(parsedSuggestions);
      }
    } catch (err) {
      console.error("Failed to generate SOAP note:", err);
    }
  };

  const handleStopAndSynthesize = async () => {
    stopTimer();
    setIsRecording(false);
    setIsPaused(false);
    setIsProcessing(true);

    const fullText = dialogue.map(d => `${d.speaker}: ${d.text}`).join('\n');
    await requestSOAPNote(fullText);
    setIsProcessing(false);
  };

  const handleAudioUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    setSoapNote(null);
    setSuggestedDrugs([]);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch(`${apiBase}/api/audio/ingest`, { method: 'POST', body: formData });
      const data = await res.json();

      if (data.status === 'SUCCESS') {
        const dialogList: DialogueTurn[] = data.dialogue || [];
        setDialogue(dialogList);
        await requestSOAPNote(data.full_transcript);
      }
    } catch (err) {
      alert("Audio ingestion failed.");
    } finally {
      setIsProcessing(false);
    }
  };

  const toggleDrugSelection = (index: number) => {
    const updated = [...suggestedDrugs];
    updated[index].selected = !updated[index].selected;
    setSuggestedDrugs(updated);
  };

  const handleProceedWithDoctorApproval = () => {
    const approvedDrugs = suggestedDrugs.filter(d => d.selected).map(d => d.name);

    onApplyExtractedData({
      age,
      is_female: isFemale,
      serum_creatinine: creatinine,
      drugs: approvedDrugs
    });

    onProceedToPrescription();
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}`;
  };

  return (
    <div className="no-print max-w-7xl mx-auto space-y-6">

      {/* পেশেন্ট হেডার বার */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-100 text-indigo-700 p-2.5 rounded-lg">
            <Stethoscope className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono font-bold bg-indigo-600 text-white px-2 py-0.5 rounded">{patientId}</span>
              <h2 className="text-base font-bold text-slate-800">{patientName}</h2>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">Stage 2: Clinical Decision & Longitudinal Review</p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-semibold">
          <span className="bg-slate-100 px-3 py-1.5 rounded-lg text-slate-700">Age: <b>{age} Y</b></span>
          <span className="bg-slate-100 px-3 py-1.5 rounded-lg text-slate-700">Sex: <b>{isFemale ? 'Female' : 'Male'}</b></span>
          <span className="bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-lg border border-indigo-200">Today's Creatinine: <b>{creatinine} mg/dL</b></span>
        </div>
      </div>

      {/* ================= নতুন সেকশন: রোগীর পূর্বের ইতিহাস ও চলমান ওষুধ (Page 2 এর মূল সিদ্ধান্ত সহায়ক অংশ) ================= */}
      <div className="bg-white p-5 rounded-xl border-2 border-indigo-100 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-indigo-600"/>
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
              Longitudinal EHR & Previous Prescription History (Database + Manual Entry)
            </h3>
          </div>
          <span className="text-[11px] text-slate-500 italic">
            *রোগী আগের প্রেসক্রিপশন না আনলেও ডাক্তার এখানে চলমান ওষুধ ও অ্যালার্জি নোট করতে পারবেন
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">

          {/* ১. অ্যালার্জি ও ক্রনিক ডিজিজ (ডাক্তার এডিট করতে পারবেন) */}
          <div className="p-3.5 bg-rose-50/60 border border-rose-200 rounded-lg flex flex-col justify-between space-y-2">
            <div>
              <span className="font-bold text-rose-900 block mb-1 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 text-rose-600"/>
                Documented Drug Allergies:
              </span>
              <p className="font-bold text-rose-800 bg-white px-2.5 py-1.5 rounded border border-rose-200">{knownAllergies}</p>
              <p className="text-[11px] text-slate-600 mt-2"><b>Chronic Conditions:</b> {chronicConditions}</p>
            </div>

            <div className="flex gap-1.5 pt-2 border-t border-rose-200/60">
              <input 
                type="text" 
                placeholder="Add new allergy..." 
                value={newAllergyInput}
                onChange={(e) => setNewAllergyInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleUpdateAllergy()}
                className="flex-1 text-[11px] px-2 py-1 border border-rose-300 rounded bg-white outline-none"
              />
              <button onClick={handleUpdateAllergy} className="px-2.5 py-1 bg-rose-600 text-white rounded text-[11px] font-bold hover:bg-rose-700">
                + Add
              </button>
            </div>
          </div>

          {/* ২. আগের প্রেসক্রিপশনের ওষুধসমূহ (রোগী কাগজ না আনলে ডাক্তার এখানে লিখতে পারবেন) */}
          <div className="p-3.5 bg-indigo-50/50 border border-indigo-200 rounded-lg flex flex-col justify-between space-y-2">
            <div>
              <span className="font-bold text-indigo-900 block mb-1.5 flex items-center gap-1">
                <Pill className="w-3.5 h-3.5 text-indigo-600"/>
                Previous / Ongoing Medications:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {previousDrugsList.length === 0 ? (
                  <span className="text-slate-400 italic text-[11px]">No prior drugs recorded in database.</span>
                ) : (
                  previousDrugsList.map((drug, i) => (
                    <span key={i} className="px-2 py-0.5 bg-white border border-indigo-200 text-indigo-800 font-semibold rounded text-[11px] flex items-center gap-1">
                      💊 {drug}
                      <button 
                        onClick={() => setPreviousDrugsList(previousDrugsList.filter((_, idx) => idx !== i))}
                        className="text-slate-400 hover:text-rose-600 ml-1"
                      >×</button>
                    </span>
                  ))
                )}
              </div>
            </div>

            <div className="flex gap-1.5 pt-2 border-t border-indigo-200/60">
              <input 
                type="text" 
                placeholder="Patient mentions taking..." 
                value={newOngoingDrug}
                onChange={(e) => setNewOngoingDrug(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddOngoingDrug()}
                className="flex-1 text-[11px] px-2 py-1 border border-indigo-300 rounded bg-white outline-none"
              />
              <button onClick={handleAddOngoingDrug} className="px-2.5 py-1 bg-indigo-600 text-white rounded text-[11px] font-bold hover:bg-indigo-700 flex items-center gap-1">
                <Edit3 className="w-3 h-3"/> Log Drug
              </button>
            </div>
          </div>

          {/* ৩. পূর্বের ল্যাব রিপোর্ট ও ক্রিয়েটিনিন ট্রেন্ড */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
            <span className="font-bold text-slate-700 block mb-1 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-500"/>
              Past Visits & Renal Progression:
            </span>
            {pastVisits.length === 0 ? (
              <p className="text-slate-400 italic text-[11px]">First visit for this patient.</p>
            ) : (
              <div className="space-y-1.5 max-h-[110px] overflow-y-auto pr-1">
                {pastVisits.map((v, i) => (
                  <div key={i} className="p-2 bg-white border border-slate-200 rounded text-[11px]">
                    <div className="flex justify-between font-bold text-slate-700">
                      <span>📅 {v.date}</span>
                      <span className="text-indigo-700">Cr: {v.creatinine} mg/dL (eGFR: {v.egfr})</span>
                    </div>
                    <p className="text-slate-500 mt-0.5 truncate" title={v.notes}>{v.notes}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>

      {/* ================= কনসালটেশন রেকর্ডার ও ডায়রাইজেশন গ্রিড ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* কলাম ১: লাইভ অডিও কনসোল */}
        <div className="lg:col-span-5 bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-rose-600" />
                Live Audio Scribe
              </h3>
              <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                isRecording ? 'bg-rose-100 text-rose-700 animate-pulse' : 'bg-slate-100 text-slate-600'
              }`}>
                {isRecording ? (isPaused ? '⏸️ PAUSED' : '🔴 RECORDING') : 'READY'}
              </span>
            </div>

            <div className="p-6 rounded-xl bg-slate-900 text-white flex flex-col items-center justify-center my-4 relative overflow-hidden">
              <div className="text-3xl font-mono font-bold tracking-widest mb-2 text-rose-400">
                {formatTime(recordingSeconds)}
              </div>
              <p className="text-[11px] text-slate-400">
                {isRecording 
                  ? (isPaused ? 'Audio paused.' : 'Listening to Doctor and Patient...') 
                  : 'Record conversation or upload consultation file.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              {!isRecording ? (
                <button 
                  onClick={handleStartRecording}
                  className="col-span-2 py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-xs shadow-md flex items-center justify-center gap-2 transition"
                >
                  <Mic className="w-4 h-4" />
                  Start Consultation Recording
                </button>
              ) : (
                <>
                  {!isPaused ? (
                    <button 
                      onClick={handlePauseRecording}
                      className="py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-1.5"
                    >
                      <Pause className="w-4 h-4" /> Pause
                    </button>
                  ) : (
                    <button 
                      onClick={handleResumeRecording}
                      className="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-1.5"
                    >
                      <Play className="w-4 h-4" /> Resume
                    </button>
                  )}

                  <button 
                    onClick={handleStopAndSynthesize}
                    className="py-2.5 bg-slate-900 hover:bg-black text-white font-bold rounded-lg text-xs flex items-center justify-center gap-1.5"
                  >
                    <Square className="w-4 h-4 fill-white text-white" /> Stop & Synthesize
                  </button>
                </>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 text-center">
              <input type="file" id="demoAudioInput" accept="audio/*" className="hidden" onChange={handleAudioUpload} />
              <label 
                htmlFor="demoAudioInput"
                className="cursor-pointer inline-flex items-center gap-2 text-xs font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 px-3.5 py-2 rounded-lg border border-indigo-200 transition"
              >
                <UploadCloud className="w-4 h-4" />
                Upload Consultation Audio (.mp3/.wav)
              </label>
            </div>
          </div>

          {isProcessing && (
            <div className="mt-4 p-3 bg-indigo-50 border border-indigo-200 rounded-lg text-xs text-indigo-800 flex items-center gap-3">
              <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              <span>Diarizing speakers & extracting clinical observations...</span>
            </div>
          )}
        </div>

        {/* কলাম ২: ডায়রাইজড ডায়ালগ */}
        <div className="lg:col-span-7 bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 border-b pb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-indigo-600" />
                Diarized Dialogue Transcript
              </h3>
              <span className="text-xs text-slate-400 font-mono">{dialogue.length} Turns Ingested</span>
            </div>

            <div className="max-h-[290px] overflow-y-auto space-y-2.5 pr-2">
              {dialogue.length === 0 ? (
                <div className="text-center py-16 text-slate-400 border border-dashed rounded-lg text-xs">
                  Recorded dialogue turns between Doctor and Patient will appear here with exact timestamps.
                </div>
              ) : (
                dialogue.map((turn, idx) => {
                  const isDoctor = turn.speaker.toLowerCase() === 'doctor';
                  return (
                    <div 
                      key={idx} 
                      className={`p-3 rounded-lg border text-xs leading-relaxed ${
                        isDoctor ? 'bg-indigo-50/70 border-indigo-200 ml-4' : 'bg-slate-50 border-slate-200 mr-4'
                      }`}
                    >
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
        </div>

      </div>

      {/* ================= ৪-বক্স SOAP নোট ও এআই সাজেশন ================= */}
      {soapNote && (
        <div className="bg-white rounded-xl border-2 border-indigo-200 p-6 shadow-lg space-y-6 animate-in fade-in duration-300">

          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-600" />
              <h3 className="text-sm font-black uppercase tracking-wider text-slate-900">
                Clinical Context & Synthesized SOAP Summary
              </h3>
            </div>
            <span className="text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 px-3 py-1 rounded-full flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />
              AI Advisory Note
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* S - Subjective */}
            <div className="p-4 bg-blue-50/50 border border-blue-200 rounded-xl space-y-2">
              <div className="flex items-center gap-2 text-blue-800 font-black text-xs uppercase tracking-wider">
                <span className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs">S</span>
                <span>Subjective (Patient Complaints)</span>
              </div>
              <p className="text-xs text-slate-800 font-semibold leading-relaxed">
                <b>Chief Complaint:</b> {soapNote.subjective.chief_complaint}
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                {soapNote.subjective.history_of_present_illness}
              </p>
            </div>

            {/* O - Objective */}
            <div className="p-4 bg-emerald-50/50 border border-emerald-200 rounded-xl space-y-2">
              <div className="flex items-center gap-2 text-emerald-800 font-black text-xs uppercase tracking-wider">
                <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs">O</span>
                <span>Objective (Vitals & Labs)</span>
              </div>
              <div className="p-2.5 bg-white border border-emerald-200 rounded-lg text-xs font-bold text-emerald-900">
                📊 {soapNote.objective.vitals_and_labs}
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">
                {soapNote.objective.clinical_observations}
              </p>
            </div>

            {/* A - Assessment */}
            <div className="p-4 bg-amber-50/50 border border-amber-200 rounded-xl space-y-2">
              <div className="flex items-center gap-2 text-amber-900 font-black text-xs uppercase tracking-wider">
                <span className="w-6 h-6 rounded-full bg-amber-600 text-white flex items-center justify-center text-xs">A</span>
                <span>Assessment (Working Diagnosis)</span>
              </div>
              <p className="text-xs text-slate-900 font-bold leading-relaxed">
                🎯 {soapNote.assessment.primary_diagnosis}
              </p>
              <div className="space-y-1 mt-2">
                {soapNote.assessment.risk_factors.map((risk, i) => (
                  <div key={i} className="text-[11px] text-amber-900 bg-white border border-amber-200 p-1.5 rounded flex items-center gap-1.5 font-medium">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                    <span>{risk}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* P - Plan Instructions */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="flex items-center gap-2 text-slate-800 font-black text-xs uppercase tracking-wider">
                <span className="w-6 h-6 rounded-full bg-slate-700 text-white flex items-center justify-center text-xs">P</span>
                <span>Ordered Tests & Follow-up Instructions</span>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">
                <b>Patient Instructions:</b> {soapNote.plan.patient_instructions}
              </p>
              <div className="flex flex-wrap gap-1 mt-2">
                {soapNote.plan.ordered_investigations.map((test, i) => (
                  <span key={i} className="text-[10px] bg-white border border-slate-300 px-2 py-0.5 rounded text-slate-700 font-medium">
                    ▪ {test}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* এআই সাজেস্টেড ড্রাগ অ্যাডভাইজরি (ডাক্তারের ডিসিশন বক্স) */}
          <div className="p-5 bg-indigo-50/60 border border-indigo-200 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-indigo-900 font-black text-xs uppercase tracking-wider">
                <Stethoscope className="w-4 h-4 text-indigo-600" />
                <span>AI Recommended Drug Regimen (Advisory Suggestion — Review Required)</span>
              </div>
              <span className="text-[11px] text-indigo-600 italic">
                *Doctor maintains 100% prescribing discretion
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
              {suggestedDrugs.map((drug, idx) => (
                <div 
                  key={idx} 
                  className={`p-3 rounded-lg border transition flex items-start justify-between ${
                    drug.selected 
                      ? 'bg-white border-indigo-400 shadow-sm' 
                      : 'bg-slate-100 border-slate-200 opacity-60'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input 
                      type="checkbox" 
                      checked={drug.selected} 
                      onChange={() => toggleDrugSelection(idx)}
                      className="mt-1 w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-slate-900">{drug.name}</span>
                        <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono">
                          {drug.dosage}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">{drug.rationale}</p>
                    </div>
                  </div>

                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                    drug.selected ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200 text-slate-600'
                  }`}>
                    {drug.selected ? 'Included' : 'Ignored'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-between items-center pt-3 border-t border-slate-200">
            <span className="text-xs text-slate-500">
              Selected <b>{suggestedDrugs.filter(d => d.selected).length}</b> suggested medication(s) to draft in Stage 3 Rx Pad.
            </span>

            <button 
              onClick={handleProceedWithDoctorApproval}
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs shadow-md transition flex items-center gap-2"
            >
              <span>Proceed to Stage 3: Final Prescription Pad</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

        </div>
      )}

    </div>
  );
};
