import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { X, ShieldCheck, Search, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';

interface TicketVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TicketVerificationModal: React.FC<TicketVerificationModalProps> = ({ isOpen, onClose }) => {
  const { verifyTicketByCode } = useApp();
  const [code, setCode] = useState('');
  const [result, setResult] = useState<ReturnType<typeof verifyTicketByCode> | null>(null);

  if (!isOpen) return null;

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setResult(verifyTicketByCode(code));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-md bg-[#1A1A1A] border border-[#2B2B2B] rounded-3xl p-6 text-white space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#22C55E]" />
            <h3 className="rf-h2 text-white">Vérifier un billet</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#0A0A0A] border border-[#2B2B2B] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#A3A3A3]">
          Entre la référence du billet (ex: <span className="font-mono text-white">TCK-RF-8421</span>) ou son code QR (<span className="font-mono text-white">RF-AFRO-8421</span>).
        </p>

        <form onSubmit={handleCheck} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#A3A3A3] absolute left-3 top-3" />
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="TCK-RF-..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-xs text-white font-mono focus:outline-none focus:border-[#FF2E4D]"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-[#FF2E4D] text-[#0A0A0A] font-heading text-xs font-semibold uppercase"
          >
            Vérifier
          </button>
        </form>

        {result && (
          <div
            className={`p-4 rounded-2xl border space-y-1.5 text-xs ${
              result.status === 'VALID'
                ? 'bg-[#22C55E]/15 border-[#22C55E]'
                : result.status === 'ALREADY_USED'
                ? 'bg-[#FFB020]/15 border-[#FFB020]'
                : 'bg-[#FF2E4D]/15 border-[#FF2E4D]'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold text-white">
              {result.status === 'VALID' && <CheckCircle2 className="w-4 h-4 text-[#22C55E]" />}
              {result.status === 'ALREADY_USED' && <AlertTriangle className="w-4 h-4 text-[#FFB020]" />}
              {(result.status === 'NOT_FOUND' || result.status === 'CANCELLED') && (
                <XCircle className="w-4 h-4 text-[#FF2E4D]" />
              )}
              <span>
                {result.status === 'VALID'
                  ? 'BILLET AUTHENTIQUE & VALIDE'
                  : result.status === 'ALREADY_USED'
                  ? 'BILLET DÉJÀ SCANNÉ À L’ENTRÉE'
                  : result.status === 'CANCELLED'
                  ? 'QR ANNULÉ (TRANSFÉRÉ)'
                  : 'CODE NON RECONNU'}
              </span>
            </div>
            <p className="text-[#A3A3A3]">{result.details}</p>
          </div>
        )}
      </div>
    </div>
  );
};
