import React, { useEffect, useMemo, useState } from 'react';
import { Download, Link2, MessageSquare, Plus, QrCode, WalletCards } from 'lucide-react';
import QRCode from 'qrcode';
import { DjSlot, RadarEvent, RadarTicket, UserAccount } from '../../types';
import { BusinessDashboardStore, createLocalId, downloadCsv, findLocalAccount, formatCDF, readBusinessStore, writeBusinessStore } from '../../utils/dashboardStore';
import { useApp } from '../../context/AppContext';
import { cashlessAvailable } from '../../utils/productFeatures';

export const OrganizerBusinessView: React.FC<{
  currentUser: UserAccount;
  events: RadarEvent[];
  tickets: RadarTicket[];
  slots: DjSlot[];
  onAddDj: (eventId: string, name: string, slotLabel: string, djUserId?: string) => void;
}> = ({ currentUser, events, tickets, slots, onAddDj }) => {
  const [store, setStore] = useState<BusinessDashboardStore>(readBusinessStore);
  const [selectedEventId, setSelectedEventId] = useState(events[0]?.id || '');
  const [merchantIdentifier, setMerchantIdentifier] = useState('');
  const [merchantName, setMerchantName] = useState('');
  const [djName, setDjName] = useState('');
  const [djContact, setDjContact] = useState('');
  const [slotLabel, setSlotLabel] = useState('CRÉNEAU 23:00 — 01:00');
  const [recipientRole, setRecipientRole] = useState<'DJ' | 'STANDIER'>('DJ');
  const [merchantRecipientId, setMerchantRecipientId] = useState('');
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [linkCopied, setLinkCopied] = useState('');

  const event = events.find((item) => item.id === selectedEventId) || events[0];
  const eventTickets = tickets.filter((ticket) => ticket.eventId === event?.id && ticket.status !== 'CANCELLED' && ticket.status !== 'TRANSFERRED');
  const ticketRevenue = eventTickets.reduce((sum, ticket) => sum + ticket.pricePaidCDF, 0);
  const relations = store.standRequests.filter((request) => request.eventId === event?.id && request.organizerUserId === currentUser.id && request.status !== 'RETIRÉ');
  const pendingRequests = relations.filter((request) => request.status === 'EN_ATTENTE');
  const accepted = relations.filter((request) => request.status === 'ACCEPTÉ');
  const commissionTotal = accepted.reduce((sum, relation) => {
    const gross = store.products.filter((product) => product.ownerUserId === relation.standierUserId && product.eventId === relation.eventId).reduce((value, product) => value + product.grossCDF, 0);
    return sum + Math.round(gross * relation.commissionRate / 100);
  }, 0);
  const followers = store.eventFollowers[event?.id || '']?.length || 0;
  const availableTicketRevenue = Math.max(0, ticketRevenue - store.walletMovements.filter((movement) => movement.userId === currentUser.id && movement.kind === 'RETRAIT' && movement.status === 'EN ATTENTE').reduce((sum, movement) => sum + movement.amountCDF, 0));
  const eventSlots = slots.filter((slot) => slot.eventId === event?.id);
  const messages = store.messages.filter((item) => item.eventId === event?.id && (item.recipientUserId === currentUser.id || item.senderUserId === currentUser.id));

  const persist = (next: BusinessDashboardStore) => { setStore(next); writeBusinessStore(next); };
  useEffect(() => { if (!selectedEventId && events[0]) setSelectedEventId(events[0].id); }, [events, selectedEventId]);

  const updateRequest = (requestId: string, status: 'ACCEPTÉ' | 'REFUSÉ') => {
    const next = readBusinessStore();
    next.standRequests = next.standRequests.map((request) => request.id === requestId ? { ...request, status } : request);
    persist(next);
    setNotice(status === 'ACCEPTÉ' ? 'Stand rattaché à cet événement.' : 'Demande refusée.');
  };

  const setCommission = (requestId: string, value: number) => {
    const rate = Math.min(50, Math.max(0, Math.floor(value)));
    const next = readBusinessStore();
    next.standRequests = next.standRequests.map((request) => request.id === requestId ? { ...request, commissionRate: rate } : request);
    persist(next);
  };

  const removeMerchant = (requestId: string) => {
    const next = readBusinessStore();
    next.standRequests = next.standRequests.map((request) => request.id === requestId ? { ...request, status: 'RETIRÉ' } : request);
    persist(next);
    setNotice('Rattachement retiré.');
  };

  const associateMerchant = (submitEvent: React.FormEvent) => {
    submitEvent.preventDefault();
    const account = findLocalAccount(merchantIdentifier);
    if (!account || !account.roles.includes('STANDIER') || !event || !merchantName.trim()) {
      setNotice('Pour associer un marchand, saisis un standier déjà inscrit avec son nom de stand.');
      return;
    }
    if (store.standRequests.some((request) => request.eventId === event.id && request.standierUserId === account.id && request.status === 'ACCEPTÉ')) {
      setNotice('Ce standier est déjà associé à l’événement.');
      return;
    }
    const next = readBusinessStore();
    next.standRequests.unshift({ id: createLocalId('stand-link'), eventId: event.id, organizerUserId: currentUser.id, standierUserId: account.id, standName: merchantName.trim(), contact: merchantIdentifier, status: 'ACCEPTÉ', commissionRate: 10, createdAt: new Date().toISOString() });
    persist(next);
    setMerchantIdentifier(''); setMerchantName(''); setNotice('Marchand associé. Commission initiale : 10 %.');
  };

  const addDj = (submitEvent: React.FormEvent) => {
    submitEvent.preventDefault();
    if (!event || !djName.trim()) return;
    const account = djContact.trim() ? findLocalAccount(djContact) : null;
    onAddDj(event.id, djName.trim(), slotLabel.trim(), account?.roles.includes('DJ') ? account.id : undefined);
    setNotice('Créneau DJ ajouté à l’événement.');
    setDjName(''); setDjContact('');
  };

  const sendMessage = (submitEvent: React.FormEvent) => {
    submitEvent.preventDefault();
    if (!event || !message.trim()) return;
    const recipientUserId = recipientRole === 'DJ'
      ? eventSlots.find((slot) => slot.djUserId)?.djUserId
      : accepted.find((item) => item.standierUserId === merchantRecipientId)?.standierUserId || accepted[0]?.standierUserId;
    if (!recipientUserId) {
      setNotice(recipientRole === 'STANDIER' ? 'Associe un standier à cet événement avant de lui écrire.' : 'Aucun compte DJ lié à cet événement.');
      return;
    }
    const next = readBusinessStore();
    next.messages.unshift({ id: createLocalId('message'), eventId: event.id, senderUserId: currentUser.id, senderName: currentUser.name, recipientUserId, recipientRole, kind: 'MESSAGE', subject: `Message organisateur · ${event.title}`, body: message.trim(), createdAt: new Date().toISOString() });
    persist(next); setMessage(''); setNotice(`Message envoyé à ${recipientRole === 'DJ' ? 'l’artiste' : 'un standier'} de l’événement.`);
  };

  const requestWithdrawal = () => {
    if (!event || availableTicketRevenue <= 0) { setNotice('Aucun revenu billeterie disponible au retrait.'); return; }
    const next = readBusinessStore();
    next.walletMovements.unshift({ id: createLocalId('withdrawal'), userId: currentUser.id, kind: 'RETRAIT', label: `Demande de retrait · ${event.title}`, amountCDF: availableTicketRevenue, direction: 'DÉBIT', status: 'EN ATTENTE', createdAt: new Date().toISOString() });
    persist(next); setNotice('Demande de retrait enregistrée en attente de traitement.');
  };

  const exportEvent = () => {
    if (!event) return;
    downloadCsv(`radar-${event.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`, [
      ['Type', 'Référence', 'Détail', 'Montant FC', 'Statut'],
      ...eventTickets.map((ticket) => ['Billet', ticket.ticketId, `${ticket.holderName} · ${ticket.tierName}`, ticket.pricePaidCDF, ticket.status]),
      ...store.products.filter((product) => product.eventId === event.id).map((product) => ['Produit', product.name, `Ventes ${product.soldCount}`, product.grossCDF, product.active ? 'Actif' : 'Désactivé']),
      ...messages.map((item) => ['Message', item.senderName, item.subject, '', item.createdAt])
    ]);
  };

  if (!events.length) return <div className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-8 text-center"><h2 className="rf-h2 text-white">Crée ton premier événement</h2><p className="mt-2 text-sm text-[#A3A3A3]">Les ventes, stands, messages et statistiques apparaîtront ici après publication.</p></div>;

  return (
    <div className="space-y-4">
      <section className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] uppercase tracking-[0.08em] text-[#FF2E4D]">Supervision organisateur</p><h1 className="rf-h1 mt-1 text-white">{event?.title}</h1><p className="mt-1 text-xs text-[#A3A3A3]">{event?.venueName} · {event?.dateLabel}</p></div><select value={event?.id || ''} onChange={(e) => setSelectedEventId(e.target.value)} className="rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3 py-2.5 text-sm text-white">{events.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[['Billets vendus', String(eventTickets.length)], ['CA billetterie', formatCDF(ticketRevenue)], ...(cashlessAvailable() ? [['Commissions stands', formatCDF(commissionTotal)]] : []), ['Abonnés événement', String(followers)]].map(([label, value]) => <div key={label} className="rounded-2xl border border-[#2B2B2B] bg-[#0A0A0A] p-4"><p className="text-[10px] uppercase tracking-wide text-[#A3A3A3]">{label}</p><p className="mt-2 text-lg font-semibold text-white tnum">{value}</p></div>)}</div>
        <div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={exportEvent} className="btn-rf-secondary text-xs"><Download className="h-4 w-4 text-[#FF2E4D]" /> Exporter les données (CSV)</button><button type="button" onClick={requestWithdrawal} disabled={availableTicketRevenue <= 0} className="btn-rf-primary text-xs"><WalletCards className="h-4 w-4" /> Retirer {formatCDF(availableTicketRevenue)}</button></div>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <div className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="rf-h2 text-white">Lien direct de billetterie</h2><p className="mt-1 text-xs text-[#A3A3A3]">Un QR différent pour chaque tarif.</p></div><button type="button" onClick={() => { void navigator.clipboard?.writeText(`${window.location.origin}/?event=${event?.id}`); setLinkCopied(event?.id || ''); }} className="btn-rf-secondary text-xs"><Link2 className="h-4 w-4 text-[#FF2E4D]" /> Copier le lien</button></div>
          <div className="grid gap-2 sm:grid-cols-2">{event?.tiers.map((tier) => <TierTicketLink key={tier.id} eventId={event.id} tierId={tier.id} tierName={tier.name} price={tier.priceCDF} />)}</div>{linkCopied === event?.id && <p className="text-xs text-[#22C55E]">Lien copié.</p>}
        </div>
        <div className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6 space-y-4">
          <div><h2 className="rf-h2 text-white">Ajouter un DJ</h2><p className="mt-1 text-xs text-[#A3A3A3]">Le créneau ajouté apparaîtra dans son écran artiste.</p></div>
          <form onSubmit={addDj} className="grid gap-2 sm:grid-cols-2"><input required value={djName} onChange={(e) => setDjName(e.target.value)} placeholder="Nom d’artiste" className="rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3 py-2.5 text-xs text-white placeholder:text-[#A3A3A3]" /><input value={djContact} onChange={(e) => setDjContact(e.target.value)} placeholder="E-mail / téléphone du DJ" className="rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3 py-2.5 text-xs text-white placeholder:text-[#A3A3A3]" /><input required value={slotLabel} onChange={(e) => setSlotLabel(e.target.value)} className="rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3 py-2.5 text-xs text-white sm:col-span-2" /><button type="submit" className="btn-rf-primary text-xs sm:col-span-2"><Plus className="h-4 w-4" /> Ajouter le créneau</button></form>
          {eventSlots.length > 0 && <div className="space-y-1">{eventSlots.map((slot) => <div key={slot.id} className="rounded-lg bg-[#0A0A0A] p-2 text-xs text-white">{slot.djName} · {slot.slotLabel}</div>)}</div>}
        </div>
      </section>

      {cashlessAvailable() && (
      <section className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="rf-h2 text-white">Marchands partenaires &amp; ventilation financière</h2><p className="mt-1 text-xs text-[#A3A3A3]">Ventes brutes, commission, part organisation et net standier.</p></div><span className="text-xs text-[#A3A3A3]">{accepted.length} stands associés</span></div>
        <form onSubmit={associateMerchant} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]"><input required value={merchantName} onChange={(e) => setMerchantName(e.target.value)} placeholder="Nom du stand" className="rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3 py-2.5 text-xs text-white placeholder:text-[#A3A3A3]" /><input required value={merchantIdentifier} onChange={(e) => setMerchantIdentifier(e.target.value)} placeholder="E-mail / téléphone du standier" className="rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3 py-2.5 text-xs text-white placeholder:text-[#A3A3A3]" /><button type="submit" className="btn-rf-primary text-xs"><Plus className="h-4 w-4" /> Associer un marchand</button></form>
        {pendingRequests.length > 0 && <div className="space-y-2"><p className="text-xs font-semibold uppercase tracking-wide text-[#A3A3A3]">Demandes de rattachement</p>{pendingRequests.map((request) => <div key={request.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] p-3"><div><p className="text-sm text-white">{request.standName}</p><p className="text-[11px] text-[#A3A3A3]">{request.contact}</p></div><div className="flex gap-2"><button type="button" onClick={() => updateRequest(request.id, 'ACCEPTÉ')} className="rounded-full bg-[#22C55E] px-3 py-1.5 text-xs font-semibold text-[#0A0A0A]">Accepter</button><button type="button" onClick={() => updateRequest(request.id, 'REFUSÉ')} className="rounded-full border border-[#2B2B2B] px-3 py-1.5 text-xs text-white">Refuser</button></div></div>)}</div>}
        {accepted.length === 0 ? <p className="rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] p-5 text-center text-xs text-[#A3A3A3]">Aucun marchand associé à cet événement.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[780px] text-left text-xs"><thead className="text-[10px] uppercase tracking-wide text-[#A3A3A3]"><tr>{['Stand & contact', 'Ventes brutes', 'Taux (%)', 'Part organisation', 'Net à reverser', 'Action'].map((label) => <th key={label} className="border-b border-[#2B2B2B] px-3 py-3">{label}</th>)}</tr></thead><tbody>{accepted.map((relation) => { const gross = store.products.filter((product) => product.ownerUserId === relation.standierUserId && product.eventId === relation.eventId).reduce((sum, product) => sum + product.grossCDF, 0); const org = Math.round(gross * relation.commissionRate / 100); return <tr key={relation.id} className="border-b border-[#2B2B2B]"><td className="px-3 py-3 text-white">{relation.standName}<span className="block text-[10px] text-[#A3A3A3]">{relation.contact}</span></td><td className="px-3 py-3 text-white tnum">{formatCDF(gross)}</td><td className="px-3 py-3"><input aria-label={`Commission ${relation.standName}`} type="number" min="0" max="50" value={relation.commissionRate} onChange={(e) => setCommission(relation.id, Number(e.target.value))} className="w-16 rounded-lg border border-[#2B2B2B] bg-[#0A0A0A] px-2 py-1 text-white" />%</td><td className="px-3 py-3 text-white tnum">{formatCDF(org)}</td><td className="px-3 py-3 text-white tnum">{formatCDF(gross - org)}</td><td className="px-3 py-3"><button type="button" onClick={() => removeMerchant(relation.id)} className="text-[#FF2E4D]">Retirer</button></td></tr>; })}</tbody></table></div>}
      </section>
      )}

      <section className="grid gap-4 xl:grid-cols-2">
        <form onSubmit={sendMessage} className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6 space-y-3"><h2 className="rf-h2 text-white">{cashlessAvailable() ? 'Écrire à un DJ ou un standier' : 'Écrire à un DJ'}</h2><div className="flex gap-2">{(cashlessAvailable() ? ['DJ', 'STANDIER'] as const : ['DJ'] as const).map((role) => <button key={role} type="button" onClick={() => setRecipientRole(role)} className={`rounded-full border px-3 py-1.5 text-xs ${recipientRole === role ? 'border-[#FF2E4D] bg-[#FF2E4D] text-[#0A0A0A]' : 'border-[#2B2B2B] text-[#A3A3A3]'}`}>{role === 'DJ' ? 'DJ' : 'Standier'}</button>)}</div>
          {recipientRole === 'STANDIER' && <label className="block text-xs text-[#A3A3A3]">Standier destinataire
            <select value={accepted.some((item) => item.standierUserId === merchantRecipientId) ? merchantRecipientId : accepted[0]?.standierUserId || ''}
              onChange={(e) => setMerchantRecipientId(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] p-3 text-sm text-white">
              {!accepted.length && <option value="">Aucun standier associé</option>}
              {accepted.map((item) => <option key={item.id} value={item.standierUserId}>{item.standName}</option>)}
            </select>
          </label>}
          <textarea required value={message} onChange={(e) => setMessage(e.target.value)} rows={3} placeholder="Message lié à cet événement" className="w-full rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] p-3 text-sm text-white placeholder:text-[#A3A3A3]" /><button type="submit" className="btn-rf-secondary text-xs"><MessageSquare className="h-4 w-4 text-[#FF2E4D]" /> Envoyer le message</button></form>
        <div className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6 space-y-3"><h2 className="rf-h2 text-white">Retours et messages reçus</h2>{messages.length === 0 ? <p className="text-xs text-[#A3A3A3]">Aucun retour reçu pour cet événement.</p> : messages.slice(0, 10).map((item) => <article key={item.id} className="rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] p-3"><div className="flex justify-between gap-2"><p className="text-xs font-semibold text-white">{item.subject}</p><span className="text-[10px] text-[#A3A3A3]">{item.kind === 'FEEDBACK' ? 'Retour' : item.kind === 'DEMANDE_STAND' ? 'Demande stand' : 'Message'}</span></div><p className="mt-1 text-[11px] text-[#A3A3A3]">{item.senderName} · {item.body}</p></article>)}</div>
      </section>
      {notice && <div role="status" className="rounded-xl border border-[#2B2B2B] bg-[#111111] p-3 text-xs text-white">{notice}</div>}
    </div>
  );
};

const TierTicketLink: React.FC<{ eventId: string; tierId: string; tierName: string; price: number }> = ({ eventId, tierId, tierName, price }) => {
  const [image, setImage] = useState('');
  const url = `${window.location.origin}/?event=${encodeURIComponent(eventId)}&tier=${encodeURIComponent(tierId)}`;
  useEffect(() => { void QRCode.toDataURL(url, { margin: 1, width: 112, color: { dark: '#0A0A0A', light: '#FFFFFF' } }).then(setImage); }, [url]);
  return <div className="flex items-center gap-3 rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] p-3">{image ? <img src={image} alt={`QR ${tierName}`} className="h-16 w-16 rounded bg-white p-1" /> : <QrCode className="h-8 w-8 text-[#FF2E4D]" />}<div className="min-w-0"><p className="truncate text-xs font-semibold text-white">{tierName}</p><p className="text-[11px] text-[#A3A3A3]">{formatCDF(price)}</p><button type="button" onClick={async () => { await navigator.clipboard?.writeText(url); }} className="mt-1 text-[10px] font-semibold text-[#FF2E4D]">Copier le lien tarif</button></div></div>;
};
