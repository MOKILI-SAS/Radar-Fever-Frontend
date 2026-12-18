import React, { useState } from 'react';
import { Activity, CalendarDays, CheckCircle2, Heart, MapPin, Music2, Radio, ShieldCheck, Ticket, Utensils, Users, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { EventActivityType, KinshasaCommune, MusicGenre, RadarEvent } from '../../types';

const ACTIVITY_TYPES: Array<{ type: EventActivityType; detail: string; icon: React.ComponentType<{ className?: string }> }> = [
  { type: 'Événement', detail: 'Gala, soirée ou spectacle', icon: Activity },
  { type: 'Donation', detail: 'Campagne de soutien', icon: Heart },
  { type: 'Concert', detail: 'Live, rumba ou DJ set', icon: Music2 },
  { type: 'Festival', detail: 'Plusieurs scènes ou jours', icon: Utensils },
  { type: 'Conférence', detail: 'Forum ou rencontre pro', icon: Radio },
  { type: 'É-vote', detail: 'Concours ou consultation', icon: CheckCircle2 }
];

const COMMUNES: Exclude<KinshasaCommune, 'Toutes les communes'>[] = [
  'Gombe', 'Ngaliema', 'Bandalungwa', 'Kalamu', 'Limete', 'Kintambo', 'Lingwala'
];

const GENRES: Exclude<MusicGenre, 'Tous les genres'>[] = [
  'Afro House', 'Ndombolo', 'Amapiano', 'Afro Trap', 'Rumba', 'Hip-Hop', 'Électro', 'Live / Acoustic'
];

const initialDateTime = () => {
  const date = new Date(Date.now() + 24 * 60 * 60 * 1000);
  date.setMinutes(0, 0, 0);
  date.setHours(20);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const formatDateLabel = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const day = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: '2-digit', month: 'short' })
    .format(date).replace(',', '').toUpperCase();
  const time = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date);
  return `${day} · ${time}`;
};

export const PublishActivityModal: React.FC = () => {
  const {
    isPublishModalOpen,
    setIsPublishModalOpen,
    createOrganizerEvent,
    setActiveTab,
    setSelectedEventForDetail
  } = useApp();

  const [activityType, setActivityType] = useState<EventActivityType>('Événement');
  const [title, setTitle] = useState('');
  const [dateTime, setDateTime] = useState(initialDateTime);
  const [commune, setCommune] = useState<Exclude<KinshasaCommune, 'Toutes les communes'>>('Gombe');
  const [venueName, setVenueName] = useState('');
  const [genre, setGenre] = useState<Exclude<MusicGenre, 'Tous les genres'>>('Afro House');
  const [priceUSD, setPriceUSD] = useState('5');
  const [quota, setQuota] = useState('200');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [djRequestsEnabled, setDjRequestsEnabled] = useState(true);
  const [error, setError] = useState('');
  const [createdEvent, setCreatedEvent] = useState<RadarEvent | null>(null);

  if (!isPublishModalOpen) return null;

  const selectActivityType = (type: EventActivityType) => {
    setActivityType(type);
    setPriceUSD(type === 'É-vote' ? '0' : type === 'Donation' ? '5' : type === 'Conférence' ? '10' : '5');
    setDjRequestsEnabled(type === 'Concert' || type === 'Festival' || type === 'Événement');
    setError('');
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (!title.trim()) return setError('Ajoute un titre à ton activité.');
    if (!dateTime) return setError('Choisis la date et l’heure.');
    if (!venueName.trim()) return setError('Indique le lieu de l’activité.');

    const isFreeVote = activityType === 'É-vote';
    const usd = isFreeVote ? 0 : Math.max(1, Number.parseFloat(priceUSD) || 1);
    const cdf = Math.round(usd * 2850);
    try {
      const activity = await createOrganizerEvent({
        activityType,
        title,
        dateLabel: formatDateLabel(dateTime),
        commune,
        venueName,
        genres: [genre],
        description: description.trim() || `Activité ${activityType.toLowerCase()} publiée sur RADAR FEVER.`,
        imageUrl,
        djRequestsEnabled,
        djName: 'DJ Résident',
        slotLabel: 'CRÉNEAU À CONFIRMER',
        tiers: [{
          name: activityType === 'Donation' ? 'Don suggéré' : isFreeVote ? 'Participation' : 'Standard',
          description: activityType === 'Donation' ? 'Contribution à la campagne.' : isFreeVote ? 'Inscription gratuite à l’activité.' : 'Entrée générale avec QR nominatif.',
          priceCDF: cdf,
          priceUSD: usd,
          quota: Math.max(1, Number.parseInt(quota, 10) || 200),
          endsAtLabel: 'Jusqu’au début de l’activité'
        }]
      });
      setCreatedEvent(activity);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Publication impossible.');
    }
  };

  const closeModal = () => {
    setIsPublishModalOpen(false);
    setCreatedEvent(null);
    setError('');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 p-3 sm:p-6" role="dialog" aria-modal="true" aria-labelledby="publish-title">
      <div className="mx-auto my-4 w-full max-w-3xl rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 text-white sm:my-8 sm:p-7">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-[0.08em] text-[#FF2E4D]">Espace organisateur</p>
            <h2 id="publish-title" className="rf-h1">{createdEvent ? 'Activité publiée' : 'Publier une activité'}</h2>
            <p className="mt-1 text-sm text-[#A3A3A3]">
              {createdEvent ? 'Elle est ajoutée au Radar et à ton espace organisateur.' : 'Les informations sont enregistrées dans le catalogue RADAR FEVER.'}
            </p>
          </div>
          <button type="button" onClick={closeModal} aria-label="Fermer" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#2B2B2B] bg-[#0A0A0A] text-[#A3A3A3] hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        {createdEvent ? (
          <div className="space-y-5 rounded-2xl border border-[#2B2B2B] bg-[#0A0A0A] p-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-[#22C55E]" />
            <div className="space-y-1">
              <p className="font-heading text-lg font-semibold uppercase">{createdEvent.title}</p>
              <p className="text-sm text-[#A3A3A3]">{createdEvent.dateLabel} · {createdEvent.venueName}, {createdEvent.commune}</p>
            </div>
            <div className="flex flex-col justify-center gap-2 sm:flex-row">
              <button type="button" onClick={closeModal} className="btn-rf-secondary">Fermer</button>
              <button type="button" onClick={() => { closeModal(); setActiveTab('RADAR'); setSelectedEventForDetail(createdEvent); }} className="btn-rf-primary">Voir l’activité</button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && <p role="alert" className="rounded-xl border border-[#FF2E4D] bg-[#0A0A0A] px-4 py-3 text-sm text-white">{error}</p>}

            <fieldset className="space-y-2">
              <legend className="mb-2 text-xs font-semibold uppercase tracking-[0.05em] text-[#A3A3A3]">Type d’activité</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {ACTIVITY_TYPES.map(({ type, detail, icon: Icon }) => (
                  <button key={type} type="button" onClick={() => selectActivityType(type)} aria-pressed={activityType === type}
                    className={`flex min-h-[68px] items-center gap-2 rounded-xl border p-3 text-left transition-colors ${activityType === type ? 'border-[#FF2E4D] bg-[#0A0A0A]' : 'border-[#2B2B2B] bg-[#0A0A0A] hover:border-[#6B6B6B]'}`}>
                    <Icon className={`h-4 w-4 shrink-0 ${activityType === type ? 'text-[#FF2E4D]' : 'text-[#A3A3A3]'}`} />
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold text-white">{type}</span>
                      <span className="mt-0.5 block text-[10px] leading-4 text-[#A3A3A3]">{detail}</span>
                    </span>
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="space-y-1.5 sm:col-span-2">
                <span className="text-xs font-medium text-[#A3A3A3]">Titre de l’activité *</span>
                <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={180} placeholder="Ex. Congo Fever Live" className="w-full rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3.5 py-3 text-sm text-white placeholder-[#6B6B6B] focus:border-[#FF2E4D] focus:outline-none" />
              </label>

              <label className="space-y-1.5">
                <span className="text-xs font-medium text-[#A3A3A3]">Date et heure *</span>
                <span className="relative block">
                  <CalendarDays className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#A3A3A3]" />
                  <input type="datetime-local" value={dateTime} onChange={(e) => setDateTime(e.target.value)} required className="w-full rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] py-3 pl-9 pr-2 text-xs text-white focus:border-[#FF2E4D] focus:outline-none" />
                </span>
              </label>

              <label className="space-y-1.5">
                <span className="text-xs font-medium text-[#A3A3A3]">Commune *</span>
                <span className="relative block">
                  <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#A3A3A3]" />
                  <select value={commune} onChange={(e) => setCommune(e.target.value as typeof commune)} className="w-full appearance-none rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] py-3 pl-9 pr-3 text-sm text-white focus:border-[#FF2E4D] focus:outline-none">
                    {COMMUNES.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </span>
              </label>

              <label className="space-y-1.5">
                <span className="text-xs font-medium text-[#A3A3A3]">Lieu *</span>
                <input value={venueName} onChange={(e) => setVenueName(e.target.value)} required maxLength={160} placeholder="Nom du lieu" className="w-full rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3.5 py-3 text-sm text-white placeholder-[#6B6B6B] focus:border-[#FF2E4D] focus:outline-none" />
              </label>

              <label className="space-y-1.5">
                <span className="text-xs font-medium text-[#A3A3A3]">Genre associé</span>
                <span className="relative block">
                  <Music2 className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#A3A3A3]" />
                  <select value={genre} onChange={(e) => setGenre(e.target.value as typeof genre)} className="w-full appearance-none rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] py-3 pl-9 pr-3 text-sm text-white focus:border-[#FF2E4D] focus:outline-none">
                    {GENRES.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </span>
              </label>

              <label className="space-y-1.5">
                <span className="text-xs font-medium text-[#A3A3A3]">{activityType === 'Donation' ? 'Don suggéré (USD)' : activityType === 'É-vote' ? 'Participation (gratuite)' : 'Prix à partir de (USD)'}</span>
                <span className="relative block">
                  <Ticket className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#A3A3A3]" />
                  <input type="number" min={activityType === 'É-vote' ? 0 : 1} step="1" value={priceUSD} onChange={(e) => setPriceUSD(e.target.value)} disabled={activityType === 'É-vote'} className="w-full rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] py-3 pl-9 pr-3 text-sm text-white disabled:text-[#A3A3A3]" />
                </span>
              </label>

              <label className="space-y-1.5">
                <span className="text-xs font-medium text-[#A3A3A3]">{activityType === 'Donation' ? 'Objectif de participants' : 'Quota disponible'}</span>
                <span className="relative block">
                  <Users className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#A3A3A3]" />
                  <input type="number" min="1" max="100000" value={quota} onChange={(e) => setQuota(e.target.value)} className="w-full rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] py-3 pl-9 pr-3 text-sm text-white" />
                </span>
              </label>

              <label className="space-y-1.5 sm:col-span-2">
                <span className="text-xs font-medium text-[#A3A3A3]">Affiche (URL, facultatif)</span>
                <input type="url" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://..." className="w-full rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3.5 py-3 text-sm text-white placeholder-[#6B6B6B] focus:border-[#FF2E4D] focus:outline-none" />
              </label>

              <label className="space-y-1.5 sm:col-span-2">
                <span className="text-xs font-medium text-[#A3A3A3]">Description</span>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} maxLength={1200} placeholder="Présente l’activité, les accès et les informations utiles." className="w-full resize-y rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3.5 py-3 text-sm text-white placeholder-[#6B6B6B] focus:border-[#FF2E4D] focus:outline-none" />
              </label>

              {(activityType === 'Concert' || activityType === 'Festival' || activityType === 'Événement') && (
                <label className="flex items-center gap-2 text-xs text-[#A3A3A3] sm:col-span-2">
                  <input type="checkbox" checked={djRequestsEnabled} onChange={(e) => setDjRequestsEnabled(e.target.checked)} className="accent-[#FF2E4D]" />
                  Activer les demandes de chansons au DJ
                </label>
              )}
            </div>

            <div className="flex items-center gap-2 border-t border-[#2B2B2B] pt-4 text-[11px] text-[#A3A3A3]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#22C55E]" />
              Billetterie et billets QR RADAR FEVER associés à ton activité.
            </div>
            <div className="flex flex-col-reverse justify-end gap-2 sm:flex-row">
              <button type="button" onClick={closeModal} className="btn-rf-secondary">Annuler</button>
              <button type="submit" className="btn-rf-primary">Publier sur le Radar</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
