import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

const STATUS_LABELS = {
  SENT: 'En attente', ACCEPTED: 'Gardée', PLAYED: 'Jouée', REFUSED: 'Retirée', EXPIRED: 'Terminée'
};

export function EventSongRequests({ eventId }: { eventId: string }) {
  const { djSlots, songRequests, currentUser, hasScannedTicketForEvent,
    submitOrVoteSongRequest, voteSongRequest, setAuthModalMode, setIsAuthModalOpen } = useApp();
  const slots = djSlots.filter((slot) => slot.eventId === eventId);
  const live = slots.find((slot) => slot.isLive) || slots[0];
  const [slotId, setSlotId] = useState('');
  const slot = slots.find((item) => item.id === slotId) || live;
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [notice, setNotice] = useState('');
  const eligible = Boolean(currentUser && hasScannedTicketForEvent(eventId) && slot?.isLive && !slot.isPaused);
  const requests = songRequests.filter((item) => item.slotId === slot?.id && item.status !== 'REFUSED' && item.status !== 'EXPIRED')
    .sort((a, b) => b.votesCount - a.votesCount || a.createdAt.localeCompare(b.createdAt));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!slot || !title.trim() || !artist.trim()) return;
    const result = submitOrVoteSongRequest(slot.id, title.trim(), artist.trim());
    setNotice(result.message);
    if (result.success) { setTitle(''); setArtist(''); }
  };

  return <section className="space-y-4">
    <h3 className="rf-h2 text-white">Demandes au DJ</h3>
    {!slot ? <p className="text-sm text-[#A3A3A3]">Aucun créneau DJ annoncé pour cet événement.</p> : <>
      {slots.length > 1 && <select aria-label="Créneau DJ" value={slot.id} onChange={(event) => setSlotId(event.target.value)} className="rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] p-3 text-sm text-white">
        {slots.map((item) => <option key={item.id} value={item.id}>{item.djName} · {item.slotLabel}</option>)}
      </select>}
      <p className="text-sm text-[#A3A3A3]">{slot.djName} · {slot.slotLabel}</p>
      {!eligible && <p className="text-sm text-[#A3A3A3]">{slot.isPaused ? 'Le DJ a mis les demandes en pause.' : !slot.isLive ? 'Les demandes ouvriront pendant le créneau en direct.' : 'Connecte-toi et présente ton billet à l’entrée pour proposer un son.'}</p>}
      {!currentUser && <button type="button" className="btn-rf-secondary" onClick={() => { setAuthModalMode('LOGIN'); setIsAuthModalOpen(true); }}>Connexion</button>}
      <form onSubmit={submit} className="grid gap-2 sm:grid-cols-2">
        <input aria-label="Titre du morceau" placeholder="Titre du morceau" value={title} onChange={(event) => setTitle(event.target.value)} required className="rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] p-3 text-sm text-white" />
        <input aria-label="Artiste" placeholder="Artiste" value={artist} onChange={(event) => setArtist(event.target.value)} required className="rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] p-3 text-sm text-white" />
        <button type="submit" disabled={!eligible} className="btn-rf-primary disabled:opacity-40 sm:col-span-2">Proposer un son</button>
      </form>
      {notice && <p role="status" className="text-sm text-white">{notice}</p>}
      {requests.map((request) => <div key={request.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] p-4">
        <div><p className="font-semibold text-white">{request.title}</p><p className="text-xs text-[#A3A3A3]">{request.artist} · {request.votesCount} votes · {STATUS_LABELS[request.status]}</p></div>
        {request.status === 'SENT' && <button type="button" disabled={!eligible || request.voterUserIds.includes(currentUser?.id || '')} className="btn-rf-secondary text-xs disabled:opacity-40" onClick={() => setNotice(voteSongRequest(request.id).message)}>Voter</button>}
      </div>)}
    </>}
  </section>;
}
