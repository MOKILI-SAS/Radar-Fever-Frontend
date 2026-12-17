import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { RadarTicket } from '../../types';
import { formatCDF, formatUSD } from '../../utils/formatters';
import { QrCode, Download, Printer, Copy, Check, Send, ArrowRightLeft } from 'lucide-react';

interface TicketPassViewProps {
  ticket: RadarTicket;
  onTransferClick?: (ticket: RadarTicket) => void;
}

export const TicketPassView: React.FC<TicketPassViewProps> = ({ ticket, onTransferClick }) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    QRCode.toDataURL(ticket.qrToken, {
      width: 200,
      margin: 1,
      color: { dark: '#0A0A0A', light: '#FFFFFF' }
    })
      .then(setQrDataUrl)
      .catch(console.error);
  }, [ticket.qrToken]);

  const handleDownload = () => {
    const content = [
      '==================================================',
      '        RADAR FEVER — BILLET NOMINATIF QR         ',
      '==================================================',
      `RÉFÉRENCE : ${ticket.ticketId}`,
      `CODE QR   : ${ticket.qrToken}`,
      `ÉVÉNEMENT : ${ticket.eventTitle}`,
      `DATE      : ${ticket.eventDateLabel}`,
      `LIEU      : ${ticket.venueName} · ${ticket.eventCommune}`,
      `CATÉGORIE : ${ticket.tierName}`,
      `TITULAIRE : ${ticket.holderName}`,
      `TÉLÉPHONE : ${ticket.holderPhone}`,
      `PRIX      : ${formatCDF(ticket.pricePaidCDF)} (${formatUSD(ticket.pricePaidUSD)})`,
      `STATUT    : ${ticket.status}`,
      '--------------------------------------------------',
      'Présente ce QR à l’entrée pour scanner ton pass',
      'et débloquer les demandes de chansons au DJ.',
      'Propulsé par MOKILI — RADAR FEVER',
      '=================================================='
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Billet-RADAR-FEVER-${ticket.ticketId}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const shareText = `Mon billet RADAR FEVER (${ticket.ticketId})\nÉvénement : ${ticket.eventTitle}\nDate : ${ticket.eventDateLabel}\nTitulaire : ${ticket.holderName}\nCode QR : ${ticket.qrToken}`;

  const handleWhatsApp = () => {
    window.open(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleCopy = async () => {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shareText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      } catch {
        // ignore
      }
    }
  };

  return (
    <div className="bg-[#1A1A1A] border border-[#2B2B2B] rounded-3xl overflow-hidden text-white max-w-md mx-auto">
      <div className="bg-[#0A0A0A] px-5 py-4 border-b border-[#2B2B2B] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-heading font-semibold uppercase tracking-[0.06em] text-[#FF2E4D]">
            Billet Officiel · {ticket.tierName}
          </div>
          <h3 className="font-heading text-lg font-semibold uppercase text-white truncate">
            {ticket.eventTitle}
          </h3>
          <div className="text-xs text-[#A3A3A3] truncate">
            {ticket.eventDateLabel} · {ticket.eventCommune}
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-md bg-[#1A1A1A] border border-[#2B2B2B] font-mono text-[11px] text-white shrink-0">
          {ticket.qrToken}
        </span>
      </div>

      <div className="p-5 space-y-4">
        {/* QR Code */}
        <div className="bg-white rounded-2xl p-4 flex flex-col items-center justify-center">
          {ticket.status === 'TRANSFERRED' || ticket.status === 'CANCELLED' ? (
            <div className="py-10 text-center space-y-1 text-[#0A0A0A]">
              <div className="font-heading font-bold text-sm uppercase">QR ANNULÉ</div>
              <div className="text-xs text-[#6B6B6B]">
                Transféré vers {ticket.transferredToName || 'un autre participant'}
              </div>
            </div>
          ) : qrDataUrl ? (
            <img src={qrDataUrl} alt={`QR ${ticket.qrToken}`} className="w-40 h-40 object-contain" />
          ) : (
            <div className="w-40 h-40 flex items-center justify-center text-[#0A0A0A]">
              <QrCode className="w-8 h-8 animate-spin" />
            </div>
          )}
          <span className="text-[11px] font-mono font-bold text-[#0A0A0A] mt-2">
            {ticket.ticketId}
          </span>
        </div>

        {/* Infos Titulaire & Statut */}
        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="p-3 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B]">
            <div className="text-[10px] uppercase text-[#A3A3A3]">Titulaire</div>
            <div className="font-semibold text-white truncate mt-0.5">{ticket.holderName}</div>
          </div>
          <div className="p-3 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B]">
            <div className="text-[10px] uppercase text-[#A3A3A3]">Prix réglé</div>
            <div className="font-semibold text-white tnum mt-0.5">
              {formatCDF(ticket.pricePaidCDF)}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] col-span-2 flex items-center justify-between">
            <span className="text-[10px] uppercase text-[#A3A3A3]">Statut d’entrée</span>
            {ticket.status === 'VALID' && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#22C55E] text-[#0A0A0A] text-[11px] font-semibold">
                Valide · Prêt pour l’entrée
              </span>
            )}
            {ticket.status === 'SCANNED_ENTERED' && (
              <span className="px-2.5 py-0.5 rounded-full bg-white text-[#0A0A0A] text-[11px] font-semibold">
                Scanné à l’entrée · Sons DJ débloqués
              </span>
            )}
            {(ticket.status === 'TRANSFERRED' || ticket.status === 'CANCELLED') && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#2B2B2B] text-[#A3A3A3] text-[11px] font-semibold">
                Annulé (Transféré)
              </span>
            )}
          </div>
        </div>

        {copied && (
          <div className="p-2 rounded-xl bg-[#22C55E]/15 border border-[#22C55E] text-xs text-white text-center flex items-center justify-center gap-1.5">
            <Check className="w-4 h-4 text-[#22C55E]" />
            <span>Références du billet copiées !</span>
          </div>
        )}

        {/* Actions billet */}
        {ticket.status !== 'TRANSFERRED' && ticket.status !== 'CANCELLED' && (
          <div className="space-y-2 pt-2 border-t border-[#2B2B2B]">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={handleDownload}
                className="py-2.5 px-2 rounded-xl bg-[#0A0A0A] hover:bg-[#2B2B2B] border border-[#2B2B2B] text-xs font-medium text-white flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-[#FF2E4D]" />
                <span>Télécharger</span>
              </button>
              <button
                type="button"
                onClick={handleWhatsApp}
                className="py-2.5 px-2 rounded-xl bg-[#0A0A0A] hover:bg-[#2B2B2B] border border-[#2B2B2B] text-xs font-medium text-white flex items-center justify-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5 text-[#22C55E]" />
                <span>WhatsApp</span>
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="py-2.5 px-2 rounded-xl bg-[#0A0A0A] hover:bg-[#2B2B2B] border border-[#2B2B2B] text-xs font-medium text-white flex items-center justify-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5 text-white" />
                <span>Copier</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="py-2.5 px-2 rounded-xl bg-[#0A0A0A] hover:bg-[#2B2B2B] border border-[#2B2B2B] text-xs font-medium text-white flex items-center justify-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5 text-[#A3A3A3]" />
                <span>Imprimer</span>
              </button>
            </div>

            {ticket.status === 'VALID' && onTransferClick && (
              <button
                type="button"
                onClick={() => onTransferClick(ticket)}
                className="w-full py-2.5 rounded-xl bg-[#0A0A0A] hover:bg-[#2B2B2B] border border-[#2B2B2B] text-xs font-semibold text-white flex items-center justify-center gap-2"
              >
                <ArrowRightLeft className="w-3.5 h-3.5 text-[#FF2E4D]" />
                <span>Transférer ce billet à un ami (annule ce QR)</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
