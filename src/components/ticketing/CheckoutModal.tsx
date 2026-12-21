import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { RadarEvent, RadarTicket } from '../../types';
import { convertCDFToUSD, formatCDF, formatUSD } from '../../utils/formatters';
import { cashlessForEvent } from '../../utils/productFeatures';
import { TicketPassView } from './TicketPassView';
import {
  X,
  Plus,
  Minus,
  CheckCircle2,
  CreditCard,
  Smartphone,
  ShieldAlert,
  ArrowRight,
  WalletCards
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { createLocalId, getWalletBalance, readBusinessStore, writeBusinessStore } from '../../utils/dashboardStore';

interface CheckoutModalProps {
  event: RadarEvent | null;
  onClose: () => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({ event, onClose }) => {
  const { currentUser, buyTickets, setActiveTab, setSelectedEventForDetail } = useApp();

  const [selectedTierId, setSelectedTierId] = useState(event?.tiers[0]?.id || '');
  const [quantity, setQuantity] = useState(1);
  const [holderName, setHolderName] = useState(currentUser?.name || '');
  const [countryCode, setCountryCode] = useState(currentUser?.countryCode || '+243');
  const [phone, setPhone] = useState(
    currentUser?.phone ? currentUser.phone.replace(/^\+\d+\s*/, '') : ''
  );
  const [email, setEmail] = useState(currentUser?.email || '');
  const [paymentMode, setPaymentMode] = useState<'MOBILE_MONEY' | 'CARD' | 'WALLET'>('MOBILE_MONEY');
  const [mobileOperator, setMobileOperator] = useState('M-Pesa Vodacom');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [issuedTickets, setIssuedTickets] = useState<RadarTicket[]>([]);
  const [selectedTicketIdx, setSelectedTicketIdx] = useState(0);

  useEffect(() => {
    if (!event) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [event, onClose]);

  if (!event) return null;

  const activeTier = event.tiers.find((t) => t.id === selectedTierId) || event.tiers[0];
  const totalCDF = (activeTier?.priceCDF || 0) * quantity;
  const totalUSD = convertCDFToUSD(totalCDF);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!holderName.trim() || !phone.trim() || !email.trim()) {
      setError('Renseigne ton nom, ton numéro WhatsApp et ton e-mail.');
      return;
    }

    setIsProcessing(true);
    try {
      const walletStore = readBusinessStore();
      const walletBalance = currentUser ? getWalletBalance(walletStore, currentUser.id) : 0;
      if (paymentMode === 'WALLET' && (!currentUser || walletBalance < totalCDF)) {
        setError(`Solde portefeuille insuffisant. Disponible : ${formatCDF(walletBalance)}.`);
        setIsProcessing(false);
        return;
      }
      const fullPhone = phone.trim().startsWith('+') ? phone.trim() : `${countryCode} ${phone.trim()}`;
      const res = await buyTickets({
        eventId: event.id,
        tierId: activeTier.id,
        quantity,
        holderName,
        holderPhone: fullPhone,
        holderEmail: email
      });
      if (paymentMode === 'WALLET' && currentUser) {
        walletStore.walletMovements.unshift({
          id: createLocalId('wallet-ticket'), userId: currentUser.id, kind: 'TICKET', label: `Billetterie · ${event.title}`,
          amountCDF: totalCDF, direction: 'DÉBIT', status: 'CONFIRMÉ', createdAt: new Date().toISOString(), counterparty: holderName
        });
        writeBusinessStore(walletStore);
      }
      setIssuedTickets(res);
      setSelectedTicketIdx(0);
      confetti({ particleCount: 55, spread: 60, origin: { y: 0.7 } });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la réservation.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-lg bg-[#1A1A1A] border border-[#2B2B2B] rounded-3xl p-5 sm:p-6 text-white max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0">
            <div className="text-[11px] font-heading font-semibold uppercase tracking-[0.06em] text-[#FF2E4D]">
              Billetterie Officielle · {event.commune}
            </div>
            <h2 className="rf-h1 text-white uppercase truncate">{event.title}</h2>
            <p className="text-xs text-[#A3A3A3]">{event.dateLabel} · {event.venueName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#0A0A0A] border border-[#2B2B2B] text-white flex items-center justify-center shrink-0"
            aria-label="Fermer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {issuedTickets.length > 0 ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[#0A0A0A] border border-[#22C55E] flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-[#22C55E] shrink-0" />
              <div>
                <div className="text-sm font-semibold text-white">
                  {issuedTickets.length > 1
                    ? `${issuedTickets.length} billets nominatifs générés !`
                    : 'Billet nominatif généré !'}
                </div>
                <div className="text-xs text-[#A3A3A3]">
                  Enregistré dans ton compte (aucun duplicata requis en cas de perte de téléphone).
                </div>
              </div>
            </div>

            {issuedTickets.length > 1 && (
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                {issuedTickets.map((t, idx) => (
                  <button
                    key={t.ticketId}
                    type="button"
                    onClick={() => setSelectedTicketIdx(idx)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold shrink-0 ${
                      selectedTicketIdx === idx
                        ? 'bg-[#FF2E4D] text-[#0A0A0A]'
                        : 'bg-[#0A0A0A] border border-[#2B2B2B] text-[#A3A3A3]'
                    }`}
                  >
                    Place {idx + 1}
                  </button>
                ))}
              </div>
            )}

            <TicketPassView ticket={issuedTickets[selectedTicketIdx]} />

            <button
              type="button"
              onClick={() => {
                onClose();
                setSelectedEventForDetail(null);
                setActiveTab('TICKETS');
              }}
              className="w-full py-3 rounded-full bg-[#FF2E4D] text-[#0A0A0A] font-heading text-sm font-semibold uppercase tracking-[0.04em] flex items-center justify-center gap-2"
            >
              <span>Voir tous mes billets</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <form onSubmit={handleConfirm} className="space-y-4">
            {/* Categories de billets */}
            <div className="space-y-2">
              <span className="block text-xs font-heading uppercase text-[#A3A3A3]">
                Choisis ta catégorie
              </span>
              {event.tiers.map((tier) => {
                const selected = tier.id === activeTier.id;
                const soldOut = tier.remaining <= 0;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    disabled={soldOut}
                    onClick={() => setSelectedTierId(tier.id)}
                    className={`w-full text-left p-3.5 rounded-2xl border transition-colors flex items-center justify-between gap-3 ${
                      selected
                        ? 'bg-[#0A0A0A] border-[#FF2E4D]'
                        : 'bg-[#0A0A0A] border-[#2B2B2B] hover:border-[#6B6B6B]'
                    } disabled:opacity-40`}
                  >
                    <div>
                      <div className="text-sm font-semibold text-white">{tier.name}</div>
                      <div className="text-xs text-[#A3A3A3]">
                        {tier.description} · <span className="tnum">{tier.remaining} restants</span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="rf-price text-base text-white tnum">
                        {formatCDF(tier.priceCDF)}
                      </div>
                      <div className="text-[11px] text-[#A3A3A3] tnum">{formatUSD(convertCDFToUSD(tier.priceCDF))}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Quantite (achat groupe / amis) */}
            <div className="p-3.5 rounded-2xl bg-[#0A0A0A] border border-[#2B2B2B] flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-white">Nombre de places</div>
                <div className="text-[11px] text-[#A3A3A3]">Chaque place aura son QR unique</div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-8 h-8 rounded-full bg-[#1A1A1A] border border-[#2B2B2B] flex items-center justify-center text-white"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="font-heading font-bold text-base tnum w-5 text-center">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.min(10, activeTier.remaining || 1), q + 1))}
                  className="w-8 h-8 rounded-full bg-[#1A1A1A] border border-[#2B2B2B] flex items-center justify-center text-white"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Coordonnees nominatives */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-[#A3A3A3] mb-1">Nom du titulaire</label>
                <input
                  type="text"
                  required
                  value={holderName}
                  onChange={(e) => setHolderName(e.target.value)}
                  placeholder="Ex: Sarah Mpoyi"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white focus:outline-none focus:border-[#FF2E4D]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#A3A3A3] mb-1">WhatsApp</label>
                  <div className="flex gap-1.5">
                    <select
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className="w-24 px-2 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-xs text-white focus:outline-none"
                    >
                      <option value="+243">+243</option>
                      <option value="+242">+242</option>
                      <option value="+33">+33</option>
                      <option value="+32">+32</option>
                      <option value="+1">+1</option>
                    </select>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="821 821 865"
                      className="flex-1 min-w-0 px-3 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white focus:outline-none focus:border-[#FF2E4D]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-[#A3A3A3] mb-1">E-mail</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@exemple.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white focus:outline-none focus:border-[#FF2E4D]"
                  />
                </div>
              </div>
            </div>

            {/* Moyen de paiement */}
            <div className="space-y-2">
              <span className="block text-xs font-heading uppercase text-[#A3A3A3]">
                Moyen de paiement (Mode démo client)
              </span>
              <div className={`grid grid-cols-1 gap-2 ${cashlessForEvent(event.id) ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
                <button
                  type="button"
                  onClick={() => setPaymentMode('MOBILE_MONEY')}
                  className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 ${
                    paymentMode === 'MOBILE_MONEY'
                      ? 'bg-[#0A0A0A] border-[#FF2E4D] text-white'
                      : 'bg-[#0A0A0A] border-[#2B2B2B] text-[#A3A3A3]'
                  }`}
                >
                  <Smartphone className="w-4 h-4 text-[#FF2E4D]" />
                  <span>Mobile Money</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMode('CARD')}
                  className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 ${
                    paymentMode === 'CARD'
                      ? 'bg-[#0A0A0A] border-[#FF2E4D] text-white'
                      : 'bg-[#0A0A0A] border-[#2B2B2B] text-[#A3A3A3]'
                  }`}
                >
                  <CreditCard className="w-4 h-4 text-[#FF2E4D]" />
                  <span>Carte Visa</span>
                </button>
                {cashlessForEvent(event.id) && <button
                  type="button"
                  onClick={() => setPaymentMode('WALLET')}
                  disabled={!currentUser}
                  className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-40 ${paymentMode === 'WALLET' ? 'bg-[#0A0A0A] border-[#FF2E4D] text-white' : 'bg-[#0A0A0A] border-[#2B2B2B] text-[#A3A3A3]'}`}
                >
                  <WalletCards className="w-4 h-4 text-[#FF2E4D]" />
                  <span>Portefeuille</span>
                </button>}
              </div>

              {paymentMode === 'MOBILE_MONEY' && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1">
                  {['M-Pesa Vodacom', 'Orange Money', 'Airtel Money', 'AfriMoney'].map((op) => (
                    <button
                      key={op}
                      type="button"
                      onClick={() => setMobileOperator(op)}
                      className={`py-2 px-2 rounded-lg text-[11px] font-medium border ${
                        mobileOperator === op
                          ? 'bg-white text-[#0A0A0A] border-white font-semibold'
                          : 'bg-[#0A0A0A] text-[#A3A3A3] border-[#2B2B2B]'
                      }`}
                    >
                      {op}
                    </button>
                  ))}
                </div>
              )}
              {paymentMode === 'WALLET' && (
                <p className="rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3 py-2 text-xs text-[#A3A3A3]">
                  Solde disponible : {formatCDF(currentUser ? getWalletBalance(readBusinessStore(), currentUser.id) : 0)}
                </p>
              )}
            </div>

            {/* Regle remboursement affichee AVANT paiement (Brief page 5) */}
            <div className="p-3 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] flex items-start gap-2.5 text-xs text-[#A3A3A3]">
              <ShieldAlert className="w-4 h-4 text-[#FFB020] shrink-0 mt-0.5" />
              <span>{event.refundPolicy}</span>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-[#FF2E4D]/15 border border-[#FF2E4D] text-xs text-white">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isProcessing}
              className="w-full py-3.5 rounded-full bg-[#FF2E4D] text-[#0A0A0A] font-heading text-sm font-semibold uppercase tracking-[0.04em] hover:brightness-95 transition-all disabled:opacity-50 tnum"
            >
              {isProcessing
                ? 'Émission du billet...'
                : `Chope ton billet · ${formatCDF(totalCDF)} (${formatUSD(totalUSD)})`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
