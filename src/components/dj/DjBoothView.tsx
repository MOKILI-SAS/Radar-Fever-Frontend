import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Disc3, Pause, Play, Check, Sparkles, Trash2 } from 'lucide-react';
import { BusinessDashboardStore, createLocalId, readBusinessStore, writeBusinessStore } from '../../utils/dashboardStore';

/**
 * Écran DJ (Cabine, de nuit) conforme au Brief RADAR FEVER Partie 03 (page 6) :
 * - Sombre, lisible à bout de bras, grandes zones tactiles
 * - Liste triée par votes DESC puis ancienneté ASC
 * - Contrôle Pause / Reprise à tout moment
 * - Statuts : Garder (Acceptée), Jouée (horodatage), Refuser (retirée sans message négatif)
 */
export const DjBoothView: React.FC = () => {
  const { currentUser, entities, djSlots: allDjSlots, events, songRequests, djSetRequestStatus, djTogglePauseSlot } = useApp();
  const ownedDjEntityIds = entities
    .filter((entity) => entity.type === 'ARTIST_DJ' && entity.ownerUserId === currentUser?.id)
    .map((entity) => entity.id);
  const djSlots = allDjSlots.filter((slot) =>
    slot.djUserId === currentUser?.id ||
    ownedDjEntityIds.includes(slot.djId) ||
    slot.djName.trim().toLowerCase() === currentUser?.name.trim().toLowerCase()
  );
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [recipientRole, setRecipientRole] = useState<'ORGANIZER' | 'STANDIER'>('ORGANIZER');
  const [message, setMessage] = useState('');
  const [messageStatus, setMessageStatus] = useState('');
  const [businessStore, setBusinessStore] = useState<BusinessDashboardStore>(readBusinessStore);

  const activeSlot = djSlots.find((s) => s.id === selectedSlotId) || djSlots[0];
  const linkedEvent = events.find((e) => e.id === activeSlot?.eventId);
  const eventMerchants = businessStore.standRequests.filter((request) => request.eventId === activeSlot?.eventId && request.status === 'ACCEPTÉ');
  const inbox = businessStore.messages.filter((item) => item.recipientRole === 'DJ' && (item.recipientUserId === currentUser?.id || (!item.recipientUserId && djSlots.some((slot) => slot.eventId === item.eventId))));

  const visibleRequests = activeSlot
    ? songRequests
        .filter((r) => r.slotId === activeSlot.id && r.status !== 'REFUSED' && r.status !== 'EXPIRED' && r.status !== 'PLAYED')
        .sort((a, b) => {
          // Garder les titres deja joues en bas, les demandes actives en haut triees par votes puis anciennete
          if (a.status === 'PLAYED' && b.status !== 'PLAYED') return 1;
          if (b.status === 'PLAYED' && a.status !== 'PLAYED') return -1;
          return b.votesCount - a.votesCount || a.createdAt.localeCompare(b.createdAt);
        })
    : [];

  const sendMessage = (event: React.FormEvent) => {
    event.preventDefault();
    if (!currentUser || !activeSlot || !message.trim()) return;
    const target = recipientRole === 'ORGANIZER'
      ? linkedEvent?.ownerUserId
      : eventMerchants[0]?.standierUserId;
    const next = readBusinessStore();
    next.messages.unshift({
      id: createLocalId('message'), eventId: activeSlot.eventId, senderUserId: currentUser.id, senderName: currentUser.name,
      recipientUserId: target, recipientRole, kind: 'MESSAGE', subject: `Message DJ · ${linkedEvent?.title || activeSlot.djName}`,
      body: message.trim(), createdAt: new Date().toISOString()
    });
    writeBusinessStore(next);
    setBusinessStore(next);
    setMessage('');
    setMessageStatus(`Message envoyé à ${recipientRole === 'ORGANIZER' ? 'l’organisateur' : 'un standier'}.`);
  };

  if (djSlots.length === 0) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
        <div className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-8 text-center space-y-2">
          <Disc3 className="h-8 w-8 text-[#FF2E4D] mx-auto" />
          <h1 className="rf-h2 text-white">Aucun créneau DJ rattaché à ton profil</h1>
          <p className="text-xs text-[#A3A3A3]">Les créneaux apparaîtront ici lorsqu’un organisateur t’aura associé à un événement RADAR FEVER.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="bg-[#1A1A1A] border border-[#2B2B2B] rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-heading font-semibold uppercase tracking-[0.06em] text-[#FF2E4D]">
            <Disc3 className="w-4 h-4" />
            <span>Écran DJ · Mode Cabine</span>
          </div>
          <h1 className="rf-display text-white">
            {linkedEvent?.title || 'SOIRÉE EN DIRECT'}
          </h1>
          <p className="text-sm text-[#A3A3A3]">
            {activeSlot?.djName} · {activeSlot?.slotLabel}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {djSlots.length > 1 && (
            <select
              value={activeSlot?.id || ''}
              onChange={(e) => setSelectedSlotId(e.target.value)}
              className="px-4 py-3 rounded-2xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white focus:outline-none"
            >
              {djSlots.map((slot) => (
                <option key={slot.id} value={slot.id} className="bg-[#1A1A1A]">
                  {slot.djName} · {slot.slotLabel}
                </option>
              ))}
            </select>
          )}

          {activeSlot && (
            <button
              type="button"
              onClick={() => djTogglePauseSlot(activeSlot.id)}
              className={`px-6 py-3.5 rounded-full font-heading text-sm font-semibold uppercase tracking-[0.04em] inline-flex items-center gap-2 transition-colors ${
                activeSlot.isPaused
                  ? 'bg-[#22C55E] text-[#0A0A0A]'
                  : 'bg-[#FF2E4D] text-[#0A0A0A]'
              }`}
            >
              {activeSlot.isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              <span>{activeSlot.isPaused ? 'Reprendre la file' : 'Mettre en pause'}</span>
            </button>
          )}
        </div>
      </div>

      {/* File de demandes */}
      <div className="space-y-3">
        {visibleRequests.length === 0 ? (
          <div className="bg-[#1A1A1A] border border-[#2B2B2B] rounded-3xl p-10 text-center text-[#A3A3A3]">
            Aucune demande de chanson active sur ce créneau.
          </div>
        ) : (
          visibleRequests.map((req) => (
            <div
              key={req.id}
              className="bg-[#1A1A1A] border border-[#2B2B2B] rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="px-3 py-1 rounded-full bg-[#0A0A0A] border border-[#2B2B2B] text-white font-heading font-bold text-sm tnum">
                    {req.votesCount} votes
                  </span>
                  {req.status === 'PLAYED' && (
                    <span className="px-3 py-1 rounded-full bg-[#22C55E] text-[#0A0A0A] text-xs font-semibold">
                      Jouée à {req.playedAt}
                    </span>
                  )}
                  {req.status === 'ACCEPTED' && (
                    <span className="px-3 py-1 rounded-full bg-white text-[#0A0A0A] text-xs font-semibold">
                      Gardée
                    </span>
                  )}
                  {req.status === 'SENT' && (
                    <span className="px-3 py-1 rounded-full bg-[#0A0A0A] border border-[#2B2B2B] text-[#A3A3A3] text-xs">
                      En attente
                    </span>
                  )}
                </div>

                <h2 className="font-heading text-xl sm:text-2xl font-semibold text-white truncate pt-1">
                  {req.title}
                </h2>
                <p className="text-sm text-[#A3A3A3] truncate">
                  {req.artist} · Demandé par {req.requesterName}
                </p>
              </div>

              {/* Grandes zones tactiles cabine DJ */}
              {req.status !== 'PLAYED' && (
                <div className="grid grid-cols-3 gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => djSetRequestStatus(req.id, 'ACCEPTED')}
                    disabled={req.status === 'ACCEPTED'}
                    className="px-4 py-3.5 rounded-2xl bg-[#0A0A0A] hover:bg-[#2B2B2B] border border-[#2B2B2B] text-white font-heading text-xs sm:text-sm font-semibold uppercase inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
                  >
                    <Sparkles className="w-4 h-4 text-white" />
                    <span>Garder</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => djSetRequestStatus(req.id, 'PLAYED')}
                    className="px-4 py-3.5 rounded-2xl bg-[#22C55E] text-[#0A0A0A] font-heading text-xs sm:text-sm font-semibold uppercase inline-flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>Jouée</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => djSetRequestStatus(req.id, 'REFUSED')}
                    className="px-4 py-3.5 rounded-2xl bg-[#0A0A0A] hover:bg-[#FF2E4D] hover:text-[#0A0A0A] border border-[#2B2B2B] text-[#A3A3A3] font-heading text-xs sm:text-sm font-semibold uppercase inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Retirer</span>
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <details className="rounded-2xl border border-[#2B2B2B] bg-[#1A1A1A] p-5">
        <summary className="cursor-pointer font-semibold text-white">Historique des titres joués</summary>
        {songRequests.filter((request) => request.slotId === activeSlot?.id && request.status === 'PLAYED').map((request) =>
          <p key={request.id} className="mt-3 text-sm text-[#A3A3A3]">{request.title} · {request.artist} · {request.playedAt}</p>)}
      </details>

      <section className="grid gap-4 xl:grid-cols-2">
        <form onSubmit={sendMessage} className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6 space-y-3">
          <h2 className="rf-h2 text-white">Écrire à l’organisateur ou au standier</h2>
          <div className="flex gap-2">{(['ORGANIZER', 'STANDIER'] as const).map((role) => <button key={role} type="button" onClick={() => setRecipientRole(role)} className={`rounded-full border px-3 py-1.5 text-xs ${recipientRole === role ? 'border-[#FF2E4D] bg-[#FF2E4D] text-[#0A0A0A]' : 'border-[#2B2B2B] text-[#A3A3A3]'}`}>{role === 'ORGANIZER' ? 'Organisateur' : 'Standier'}</button>)}</div>
          <textarea required value={message} onChange={(event) => setMessage(event.target.value)} rows={3} placeholder="Message lié à ton créneau" className="w-full rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] p-3 text-sm text-white placeholder:text-[#A3A3A3]" />
          <button type="submit" className="btn-rf-secondary text-xs">Envoyer</button>
          {messageStatus && <p role="status" className="text-xs text-[#22C55E]">{messageStatus}</p>}
        </form>
        <div className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6 space-y-3">
          <h2 className="rf-h2 text-white">Messages des organisateurs</h2>
          {inbox.length === 0 ? <p className="text-xs text-[#A3A3A3]">Aucun message reçu pour ce profil.</p> : inbox.map((item) => <article key={item.id} className="rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] p-3"><p className="text-xs font-semibold text-white">{item.subject}</p><p className="mt-1 text-[11px] text-[#A3A3A3]">{item.senderName} · {item.body}</p></article>)}
        </div>
      </section>
    </div>
  );
};
