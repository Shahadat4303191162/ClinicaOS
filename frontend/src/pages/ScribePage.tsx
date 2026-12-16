import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, CheckCircle2, ArrowRight } from 'lucide-react';
import { PastVisit, DialogueTurn, SOAPData, SuggestedDrug } from '../types/clinical';
import { LongitudinalHistoryCard } from '../components/scribe/LongitudinalHistoryCard';
import { AudioRecorderPanel } from '../components/scribe/AudioRecorderPanel';
import { DialogueTranscript } from '../components/scribe/DialogueTranscript';
import { SoapNoteGrid } from '../components/scribe/SoapNoteGrid';
import { DrugAdvisoryBox } from '../components/scribe/DrugAdvisoryBox';

interface ScribePageProps {
  patientId: string;
  patientName: string;
  age: number;
  isFemale: boolean;
  creatinine: number;
  apiBase: string;
  onApplyApprovedDrugs: (drugs: string[]) => void;
  onProceedToPrescription: () => void;
}

export const ScribePage: React.FC<ScribePageProps> = ({
  patientId, age, isFemale, creatinine, apiBase,
  onApplyApprovedDrugs, onProceedToPrescription
}) => {
  const [pastVisits, setPastVisits] = useState<PastVisit[]>([]);
  const [knownAllergies, setKnownAllergies] = useState('Checking...');
  const [chronicConditions, setChronicConditions] = useState('Checking...');
  const [previousDrugs, setPreviousDrugs] = useState<string[]>([]);

  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [dialogue, setDialogue] = useState<DialogueTurn[]>([]);
  const [soapNote, setSoapNote] = useState<SOAPData | null>(null);
  const [suggestedDrugs, setSuggestedDrugs] = useState<SuggestedDrug[]>([]);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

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
          if (visits.length > 0 && visits[0].drugs) {
            setPreviousDrugs(visits[0].drugs.split(',').map((d: string) => d.trim()).filter(Boolean));
          } else {
            setPreviousDrugs([]);
          }
        }
      });
  }, [patientId, apiBase]);

  const startTimer = () => { timerRef.current = setInterval(() => setSeconds(s => s + 1), 1000); };
  const stopTimer = () => { if (timerRef.current) clearInterval(timerRef.current); };

  const requestSOAP = async (transcript: string) => {
    if (!transcript.trim()) return;
    const res = await fetch(`${apiBase}/api/llm/generate-soap`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript, patient_age: age, is_female: isFemale, serum_creatinine: creatinine })
    });
    const data = await res.json();
    setSoapNote(data);
    if (data.plan?.prescribed_medications) {
      setSuggestedDrugs(data.plan.prescribed_medications.map((item: string) => {
        const parts = item.split(' ');
        return { name: parts[0], dosage: parts.slice(1).join(' ') || '500mg', frequency: '1+0+1', rationale: `AI Advisory: ${data.assessment?.primary_diagnosis || 'Clinical review'}`, selected: true };
      }));
    }
  };

  const sendAudioToBackend = async (blob: Blob, filename: string) => {
    setIsProcessing(true);
    setSoapNote(null);
    const formData = new FormData();
    formData.append('file', blob, filename);
    try {
      const res = await fetch(`${apiBase}/api/audio/ingest`, { method: 'POST', body: formData });
      const data = await res.json();
      if (data.status === 'SUCCESS' && data.dialogue?.length > 0) {
        setDialogue(data.dialogue);
        await requestSOAP(data.full_transcript);
      } else {
        alert("Could not transcribe audio. Please ensure FFmpeg is installed or GROQ_API_KEY is set in .env");
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleStartRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await sendAudioToBackend(audioBlob, 'consultation_recording.webm');
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setIsPaused(false);
      setSeconds(0);
      setDialogue([]);
      setSoapNote(null);
      startTimer();
    } catch (err) {
      alert("Microphone access denied! Please allow microphone permission in your browser.");
    }
  };

  const handleStopRecording = () => {
    stopTimer();
    setIsRecording(false);
    setIsPaused(false);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await sendAudioToBackend(file, file.name);
  };

  const handleAddManualTurn = (speaker: string, text: string) => {
    const updated = [...dialogue, { speaker, text, start: dialogue.length * 4, end: (dialogue.length + 1) * 4 }];
    setDialogue(updated);
    setIsProcessing(true);
    requestSOAP(updated.map(d => `${d.speaker}: ${d.text}`).join('\n')).finally(() => setIsProcessing(false));
  };

  const handleProceed = () => {
    onApplyApprovedDrugs(suggestedDrugs.filter(d => d.selected).map(d => d.name));
    onProceedToPrescription();
  };

  return (
    <div className="no-print max-w-7xl mx-auto space-y-6">
      <LongitudinalHistoryCard
        knownAllergies={knownAllergies}
        onAddAllergy={(a) => setKnownAllergies(prev => prev === 'None' || prev === 'None Documented' ? a : `${prev}, ${a}`)}
        chronicConditions={chronicConditions}
        previousDrugs={previousDrugs}
        onAddOngoingDrug={(d) => setPreviousDrugs([...previousDrugs, d])}
        onRemoveOngoingDrug={(idx) => setPreviousDrugs(previousDrugs.filter((_, i) => i !== idx))}
        pastVisits={pastVisits}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5">
          <AudioRecorderPanel
            isRecording={isRecording} isPaused={isPaused} seconds={seconds} isProcessing={isProcessing}
            onStart={handleStartRecording}
            onPause={() => { mediaRecorderRef.current?.pause(); setIsPaused(true); stopTimer(); }}
            onResume={() => { mediaRecorderRef.current?.resume(); setIsPaused(false); startTimer(); }}
            onStop={handleStopRecording}
            onAudioUpload={handleAudioUpload}
          />
        </div>
        <div className="lg:col-span-7">
          <DialogueTranscript
            dialogue={dialogue}
            onAddManualTurn={handleAddManualTurn}
          />
        </div>
      </div>

      {soapNote && (
        <div className="bg-white rounded-xl border-2 border-indigo-200 p-6 shadow-lg space-y-6">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-600" />
              <h3 className="text-sm font-black uppercase text-slate-900">Clinical Context & Synthesized SOAP Note</h3>
            </div>
            <span className="text-[11px] font-bold bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" /> Whisper-Large-V3 + Clinical AI
            </span>
          </div>

          <SoapNoteGrid soap={soapNote} />
          <DrugAdvisoryBox
            drugs={suggestedDrugs}
            onToggleDrug={(idx) => setSuggestedDrugs(suggestedDrugs.map((d, i) => i === idx ? { ...d, selected: !d.selected } : d))}
          />

          <div className="flex justify-between items-center pt-3 border-t border-slate-200">
            <span className="text-xs text-slate-500">Selected <b>{suggestedDrugs.filter(d => d.selected).length}</b> medication(s) for Stage 3 Rx Pad.</span>
            <button onClick={handleProceed} className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs shadow-md flex items-center gap-2">
              <span>Proceed to Stage 3: Final Prescription Pad</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
