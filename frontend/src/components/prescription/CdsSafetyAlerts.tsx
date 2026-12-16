import React, { useState } from 'react';
import { ShieldAlert, ShieldCheck, ArrowRightLeft, ChevronUp, ChevronDown } from 'lucide-react';
import { AuditResult } from '../../types/clinical';

interface CdsSafetyAlertsProps {
  auditResult: AuditResult | null;
  isAuditing: boolean;
  safeAlternativesMap: Record<string, string[]>;
  onSwapDrug: (oldName: string, newName: string) => void;
}

export const CdsSafetyAlerts: React.FC<CdsSafetyAlertsProps> = ({
  auditResult, isAuditing, safeAlternativesMap, onSwapDrug
}) => {
  const [expandedAlert, setExpandedAlert] = useState<number | null>(null);
  const hasHighRisk = auditResult?.alerts.some(a => a.severity.toLowerCase() === 'contraindicated' || a.severity.toLowerCase() === 'major');

  return (
    <div className="no-print flex flex-col gap-4">
      <div className={`p-5 rounded-xl border shadow-sm ${!auditResult ? 'bg-white border-slate-200' : hasHighRisk ? 'alert-emergency-strobe text-white border-red-700' : 'bg-emerald-50 border-emerald-200 text-emerald-900'}`}>
        <div className="flex items-center gap-3">
          {isAuditing ? <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" /> : hasHighRisk ? <ShieldAlert className="w-7 h-7 text-white animate-bounce" /> : <ShieldCheck className="w-6 h-6 text-emerald-600" />}
          <div>
            <h3 className="font-black text-sm tracking-wider uppercase">
              {!auditResult ? 'CDS Auditor Ready' : hasHighRisk ? '🚨 CRITICAL INTERACTION DETECTED' : 'PRESCRIPTION VALIDATED (CLEARED)'}
            </h3>
            <p className={`text-xs mt-0.5 font-medium ${hasHighRisk ? 'text-white/90' : 'text-slate-500'}`}>
              {auditResult ? `Found ${auditResult.total_alerts} alert(s) in ${auditResult.patient_metrics.ckd_stage}` : 'Live interaction auditing ready.'}
            </p>
          </div>
        </div>
      </div>

      {auditResult?.alerts.map((alert, idx) => {
        const isHigh = alert.severity.toLowerCase() === 'contraindicated' || alert.severity.toLowerCase() === 'major';
        const drugs = alert.target.split('+').map(s => s.trim());
        return (
          <div key={idx} className={`rounded-xl border shadow-lg overflow-hidden ${isHigh ? 'alert-emergency-strobe text-white border-red-700' : 'bg-white border-slate-200 text-slate-800'}`}>
            <div className="p-5">
              <div className="flex items-center justify-between">
                <span className={`text-[11px] uppercase font-black px-2.5 py-1 rounded ${isHigh ? 'bg-white text-red-700' : 'bg-slate-100 text-slate-700'}`}>{alert.severity} RISK</span>
                <span className="text-xs font-bold opacity-80">{alert.type}</span>
              </div>
              <h4 className="font-black text-base mt-3">{alert.target}</h4>
              <p className="text-xs mt-1.5 leading-relaxed font-semibold">{alert.clinical_risk || alert.details}</p>

              <div className={`mt-3 p-3 rounded-lg border text-xs ${isHigh ? 'bg-black/30 border-white/25 text-white' : 'bg-slate-50 border-slate-200'}`}>
                <div className="flex items-center gap-1.5 font-bold mb-2 text-yellow-300">
                  <ArrowRightLeft className="w-3.5 h-3.5" /> <span>Recommended Safe Substitutions:</span>
                </div>
                <div className="space-y-2">
                  {drugs.map(dName => {
                    const alts = safeAlternativesMap[dName] || [];
                    if (!alts.length) return null;
                    return (
                      <div key={dName} className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold opacity-90">Switch {dName} →</span>
                        {alts.map(alt => (
                          <button key={alt} onClick={() => onSwapDrug(dName, alt)} className="px-2 py-0.5 rounded text-[11px] font-bold bg-white text-slate-900 hover:bg-emerald-400">
                            + {alt}
                          </button>
                        ))}
                      </div>
                    );
                  })}
                </div>
              </div>

              <button onClick={() => setExpandedAlert(expandedAlert === idx ? null : idx)} className="flex items-center gap-1.5 text-xs font-bold mt-4 px-2.5 py-1 rounded bg-black/20">
                <span>{expandedAlert === idx ? 'Hide Mechanism' : 'View Action & Mechanism'}</span>
                {expandedAlert === idx ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            </div>
            {expandedAlert === idx && (
              <div className="p-5 text-xs space-y-2 border-t bg-black/20">
                {alert.mechanism && <p><b>Mechanism:</b> {alert.mechanism}</p>}
                <p><b>Guidance:</b> {alert.mitigation_strategy || alert.clinical_guidance}</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
