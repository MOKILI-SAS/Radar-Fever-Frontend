import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { RadarTicket } from '../../types';
import { TicketPassView } from './TicketPassView';
import { TicketVerificationModal } from './TicketVerificationModal';
import { Ticket, ShieldCheck, X } from 'lucide-react';

export const TicketsView: React.FC = () => {
  const { tickets: allTickets, currentUser, transferTicket, setActiveTab } = useApp();
  const tickets = allTickets.filter((ticket) =>
    ticket.holderEmail.toLowerCase() === currentUser?.email.toLowerCase() ||
    Boolean(currentUser?.phone && ticket.holderPhone.replace(/\s/g, '') === currentUser.phone.replace(/\s/g, ''))
  );
  const [transferTarget, setTransferTarget] = useState<RadarTicket | null>(null);
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('+243 ');
  const [transferFeedback, setTransferFeedback] = useState<string | null>(null);
  const [isVerifyOpen, setIsVerifyOpen] = useState(false);

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferTarget || !recipientName.trim() || !recipientPhone.trim()) return;
    const res = transferTicket(transferTarget.ticketId, recipientName, recipientPhone);
    if (res.success) {
      setTransferFeedback(
        `Billet transféré à ${recipientName}. L’ancien QR a été annulé et un nouveau QR a été créé.`
      );
      setTransferTarget(null);
      setRecipientName('');
      setRecipientPhone('+243 ');
    } else {
      setTransferFeedback(res.error || 'Transfert impossible.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="rf-display text-white">Mes Billets</h1>
          <p className="text-xs sm:text-sm text-[#A3A3A3] mt-1">
            Tes billets vivent dans ton compte : en cas de perte de téléphone, reconnecte-toi simplement.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsVerifyOpen(true)}
          className="px-4 py-2.5 rounded-full bg-[#1A1A1A] border border-[#2B2B2B] hover:border-white text-xs font-heading font-semibold uppercase tracking-[0.04em] text-white inline-flex items-center gap-2 self-start"
        >
          <ShieldCheck className="w-4 h-4 text-[#22C55E]" />
          <span>Vérifier un billet</span>
        </button>
      </div>

      {transferFeedback && (
        <div className="p-4 rounded-2xl bg-[#22C55E]/15 border border-[#22C55E] text-xs text-white flex items-center justify-between gap-3">
          <span>{transferFeedback}</span>
          <button type="button" onClick={() => setTransferFeedback(null)} className="text-[#A3A3A3]">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {tickets.length === 0 ? (
        <div className="bg-[#1A1A1A] border border-[#2B2B2B] rounded-3xl p-10 text-center space-y-4">
          <Ticket className="w-10 h-10 text-[#FF2E4D] mx-auto" />
          <div className="space-y-1">
            <h2 className="rf-h2 text-white">Tu n’as encore aucun billet</h2>
            <p className="text-xs text-[#A3A3A3]">
              Explore le Radar pour choper ton premier pass QR nominatif.
            </p>
          </div>
          <button type="button" onClick={() => setActiveTab('RADAR')} className="btn-rf-primary">
            Découvrir le Radar
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {tickets.map((t) => (
              <div key={t.ticketId} className="space-y-3">
                <TicketPassView ticket={t} onTransferClick={(tk) => setTransferTarget(tk)} />
              </div>
          ))}
        </div>
      )}

      {/* Modal Transfert de Billet (Brief page 4-5) */}
      {transferTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
          onClick={() => setTransferTarget(null)}
        >
          <div
            className="w-full max-w-md bg-[#1A1A1A] border border-[#2B2B2B] rounded-3xl p-6 text-white space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="rf-h2 text-white">Transférer ce billet</h3>
              <button
                type="button"
                onClick={() => setTransferTarget(null)}
                className="w-8 h-8 rounded-full bg-[#0A0A0A] border border-[#2B2B2B] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#A3A3A3]">
              Le transfert annule immédiatement ton QR code actuel (<span className="font-mono text-white">{transferTarget.qrToken}</span>) et émet un nouveau billet nominatif pour ton ami.
            </p>
            <form onSubmit={handleTransferSubmit} className="space-y-3">
              <div>
                <label className="block text-xs text-[#A3A3A3] mb-1">Nom du destinataire</label>
                <input
                  type="text"
                  required
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Ex: Patrick Tshilombo"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white focus:outline-none focus:border-[#FF2E4D]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A3A3A3] mb-1">Numéro WhatsApp</label>
                <input
                  type="tel"
                  required
                  value={recipientPhone}
                  onChange={(e) => setRecipientPhone(e.target.value)}
                  placeholder="+243 812 000 000"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white focus:outline-none focus:border-[#FF2E4D]"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-full bg-[#FF2E4D] text-[#0A0A0A] font-heading text-xs font-semibold uppercase tracking-[0.04em]"
              >
                Confirmer le transfert
              </button>
            </form>
          </div>
        </div>
      )}

      <TicketVerificationModal isOpen={isVerifyOpen} onClose={() => setIsVerifyOpen(false)} />
    </div>
  );
};
