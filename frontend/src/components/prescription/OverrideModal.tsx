import React, { useState } from 'react';
import { AlertOctagon } from 'lucide-react';

interface OverrideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthorize: () => void;
}

export const OverrideModal: React.FC<OverrideModalProps> = ({ isOpen, onClose, onAuthorize }) => {
  const [reason, setReason] = useState('');
  const [ack, setAck] = useState(false);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border-2 border-red-500">
        <div className="flex items-center gap-3 text-red-600 mb-3">
          <AlertOctagon className="w-8 h-8" />
          <h2 className="text-lg font-black uppercase">Emergency Safety Hard-Stop</h2>
        </div>
        <p className="text-sm text-slate-700 mb-4">
          Prescription contains <b>CONTRAINDICATED</b> drug combinations. Override authorization is mandatory.
        </p>
        <textarea
          rows={2} value={reason} onChange={(e) => setReason(e.target.value)}
          placeholder="Clinical justification..." className="w-full text-xs p-2.5 border border-slate-300 rounded-lg mb-4 outline-none"
        />
        <label className="flex items-center gap-2 cursor-pointer mb-6">
          <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="w-4 h-4 text-red-600 rounded" />
          <span className="text-xs font-bold text-slate-800">I authorize clinical override.</span>
        </label>
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 border rounded-lg text-xs font-semibold">Cancel</button>
          <button
            disabled={!ack || !reason.trim()}
            onClick={onAuthorize}
            className="px-4 py-2 bg-red-600 disabled:bg-slate-300 text-white rounded-lg text-xs font-bold"
          >Authorize & Print</button>
        </div>
      </div>
    </div>
  );
};
