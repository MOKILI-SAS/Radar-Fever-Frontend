import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { EventActivityType, KinshasaCommune, MusicGenre } from '../../types';
import { formatCDF } from '../../utils/formatters';
import { OrganizerBusinessView } from './OrganizerBusinessView';
import {
  Plus,
  Download,
  Power,
  Trash2,
  Megaphone,
  ShieldAlert
} from 'lucide-react';

const COMMUNES: Exclude<KinshasaCommune, 'Toutes les communes'>[] = [
  'Gombe',
  'Ngaliema',
  'Bandalungwa',
  'Kalamu',
  'Limete',
  'Kintambo',
  'Lingwala'
];

const GENRES: Exclude<MusicGenre, 'Tous les genres'>[] = [
  'Afro House',
  'Ndombolo',
  'Amapiano',
  'Afro Trap',
  'Rumba',
  'Hip-Hop',
  'Électro',
  'Live / Acoustic'
];

export const OrganizerView: React.FC = () => {
  const {
    events: allEvents,
    currentUser,
    tickets,
    createOrganizerEvent,
    toggleEventActive,
    deleteOrganizerEvent,
    djSlots,
    addOrganizerDj,
    addAnnouncement,
    reports: allReports,
    removeAnnouncement
  } = useApp();

  const events = allEvents.filter((event) => event.ownerUserId === currentUser?.id);
  const managedEventIds = new Set(events.map((event) => event.id));
  const reports = allReports.filter((report) => report.eventId && managedEventIds.has(report.eventId));

  const [subSection, setSubSection] = useState<'EVENTS' | 'BUSINESS' | 'ANNOUNCE' | 'MODERATION'>('EVENTS');
  const [selectedEventId, setSelectedEventId] = useState('');

  // Creation d'evenement rapide
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createError, setCreateError] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [activityType, setActivityType] = useState<EventActivityType>('Soirée');
  const [dateLabel, setDateLabel] = useState('SAM. 27 DÉC. · 22:00');
  const [commune, setCommune] = useState<Exclude<KinshasaCommune, 'Toutes les communes'>>('Gombe');
  const [venueName, setVenueName] = useState('La Terrasse du Fleuve');
  const [selectedGenre, setSelectedGenre] = useState<Exclude<MusicGenre, 'Tous les genres'>>('Afro House');
  const [priceCDF, setPriceCDF] = useState('20000');
  const [quota, setQuota] = useState('300');
  const [djEnabled, setDjEnabled] = useState(true);
  const [djName, setDjName] = useState('DJ Kongo Pulse');
  const [slotLabel, setSlotLabel] = useState('CRÉNEAU 23:00 — 01:00');
  const [imageUrl, setImageUrl] = useState('');

  // Annonce communaute
  const [annCategory, setAnnCategory] = useState<'HORAIRES' | 'LINE-UP' | 'INFO'>('INFO');
  const [annMessage, setAnnMessage] = useState('');
  const [annSuccess, setAnnSuccess] = useState(false);

  const selectedEvent = events.find((e) => e.id === selectedEventId) || events[0];
  const selectedEventTickets = tickets.filter((ticket) => ticket.eventId === selectedEvent?.id && !['CANCELLED', 'TRANSFERRED'].includes(ticket.status));
  const selectedEventRevenue = selectedEventTickets.reduce((sum, ticket) => sum + ticket.pricePaidCDF, 0);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setImageUrl(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const cdf = Math.max(1000, parseInt(priceCDF, 10) || 15000);
    setCreateError('');
    try {
      const created = await createOrganizerEvent({
        activityType,
        title,
        dateLabel,
        commune,
        venueName,
        genres: [selectedGenre],
        description,
        imageUrl,
        djRequestsEnabled: djEnabled,
        djName,
        slotLabel,
        tiers: [
          {
            name: 'Standard',
            description: 'Entrée générale',
            priceCDF: cdf,
            priceUSD: Math.max(1, Math.round(cdf / 2850)),
            quota: Math.max(10, parseInt(quota, 10) || 200),
            endsAtLabel: 'Jusqu’au début de la soirée'
          }
        ]
      });
      setSelectedEventId(created.id);
      setShowCreateForm(false);
      setTitle('');
      setDescription('');
    } catch (error) {
      setCreateError(error instanceof Error ? error.message : 'Création de l’événement impossible.');
    }
  };

  const handleExportCSV = () => {
    if (!selectedEvent) return;
    const eventTickets = tickets.filter((t) => t.eventId === selectedEvent.id);
    const headers = ['TicketID', 'Titulaire', 'Telephone', 'Categorie', 'PrixCDF', 'Statut'];
    const rows = eventTickets.map((t) => [
      t.ticketId,
      t.holderName,
      t.holderPhone,
      t.tierName,
      t.pricePaidCDF,
      t.status
    ]);
    const csv = 'data:text/csv;charset=utf-8,' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    const a = document.createElement('a');
    a.href = encodeURI(csv);
    a.download = `Ventes-${selectedEvent.title.replace(/\s+/g, '-')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-heading font-semibold uppercase tracking-[0.06em] text-[#FF2E4D]">
            Espace Organisateur RADAR FEVER
          </p>
          <h1 className="rf-display text-white">Gère tes événements &amp; partenaires</h1>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          disabled={events.length >= 3}
          className="btn-rf-primary self-start"
        >
          <Plus className="w-4 h-4" />
          <span>{events.length >= 3 ? 'Limite de 3 événements atteinte' : 'Créer un événement'}</span>
        </button>
      </div>

      {subSection === 'BUSINESS' && currentUser && (
        <OrganizerBusinessView
          currentUser={currentUser}
          events={events}
          tickets={tickets}
          slots={djSlots}
          onAddDj={addOrganizerDj}
        />
      )}

      {/* Sous-navigation */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {[
          { id: 'EVENTS' as const, label: 'Événements & Ventes' },
          { id: 'BUSINESS' as const, label: 'Marchands & équipe' },
          { id: 'ANNOUNCE' as const, label: 'Annonces Communauté' },
          { id: 'MODERATION' as const, label: `Modération (${reports.length})` }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubSection(tab.id)}
            className={`px-4 py-2 rounded-full text-xs font-heading font-semibold uppercase tracking-[0.04em] whitespace-nowrap ${
              subSection === tab.id
                ? 'bg-white text-[#0A0A0A]'
                : 'bg-[#1A1A1A] border border-[#2B2B2B] text-[#A3A3A3] hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {showCreateForm && (
        <form
          onSubmit={handleCreateSubmit}
          className="bg-[#1A1A1A] border border-[#2B2B2B] rounded-3xl p-6 space-y-4"
        >
          <h2 className="rf-h2 text-white">Nouvel événement RADAR FEVER</h2>
          {createError && <p role="alert" className="rounded-xl border border-[#FF2E4D] bg-[#0A0A0A] px-4 py-3 text-sm text-white">{createError}</p>}
          <div className="space-y-2">
            <label htmlFor="event-description" className="block text-xs text-[#A3A3A3]">Description de l’événement *</label>
            <textarea id="event-description" required rows={4} value={description} onChange={(e) => setDescription(e.target.value)}
              placeholder="Présente ton événement, son programme et les informations utiles."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#A3A3A3] mb-1">Nom de l’événement *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: KINSHASA ROOFTOP SESSION"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white focus:outline-none focus:border-[#FF2E4D]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A3A3A3] mb-1">Date &amp; Heure *</label>
              <input
                type="text"
                required
                value={dateLabel}
                onChange={(e) => setDateLabel(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white focus:outline-none focus:border-[#FF2E4D]"
              />
            </div>
            <div>
              <label htmlFor="event-type" className="block text-xs text-[#A3A3A3] mb-1">Type d’événement</label>
              <select id="event-type" value={activityType} onChange={(e) => setActivityType(e.target.value as EventActivityType)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white">
                {(['Événement', 'Concert', 'Festival', 'Soirée'] as const).map((type) => <option key={type}>{type}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#A3A3A3] mb-1">Commune de Kinshasa</label>
              <select
                value={commune}
                onChange={(e) => setCommune(e.target.value as Exclude<KinshasaCommune, 'Toutes les communes'>)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white"
              >
                {COMMUNES.map((c) => (
                  <option key={c} value={c} className="bg-[#1A1A1A]">
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#A3A3A3] mb-1">Lieu / Salle</label>
              <input
                type="text"
                required
                value={venueName}
                onChange={(e) => setVenueName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A3A3A3] mb-1">Genre musical principal</label>
              <select
                value={selectedGenre}
                onChange={(e) => setSelectedGenre(e.target.value as Exclude<MusicGenre, 'Tous les genres'>)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white"
              >
                {GENRES.map((g) => (
                  <option key={g} value={g} className="bg-[#1A1A1A]">
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs text-[#A3A3A3] mb-1">Prix Standard (FC)</label>
                <input
                  type="number"
                  value={priceCDF}
                  onChange={(e) => setPriceCDF(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white tnum"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A3A3A3] mb-1">Quota</label>
                <input
                  type="number"
                  value={quota}
                  onChange={(e) => setQuota(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white tnum"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-xs text-[#A3A3A3] mb-1">Affiche depuis ton ordinateur</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="text-xs text-[#A3A3A3]"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-white cursor-pointer">
              <input
                type="checkbox"
                checked={djEnabled}
                onChange={(e) => setDjEnabled(e.target.checked)}
              />
              <span>Activer les demandes de chansons au DJ</span>
            </label>
          </div>

          {djEnabled && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                value={djName}
                onChange={(e) => setDjName(e.target.value)}
                placeholder="Nom du DJ rattaché"
                className="px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white"
              />
              <input
                type="text"
                value={slotLabel}
                onChange={(e) => setSlotLabel(e.target.value)}
                placeholder="Créneau (ex: CRÉNEAU 23:00 — 01:00)"
                className="px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white"
              />
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="btn-rf-secondary"
            >
              Annuler
            </button>
            <button type="submit" className="btn-rf-primary">
              Publier sur le Radar
            </button>
          </div>
        </form>
      )}

      {subSection === 'EVENTS' && (
        <div className="space-y-4">
          {selectedEvent && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-4 rounded-2xl bg-[#1A1A1A] border border-[#2B2B2B]">
                <div className="text-[11px] text-[#A3A3A3] uppercase">Billets vendus</div>
                <div className="rf-h1 text-white tnum mt-1">{selectedEventTickets.length}</div>
              </div>
              <div className="p-4 rounded-2xl bg-[#1A1A1A] border border-[#2B2B2B]">
                <div className="text-[11px] text-[#A3A3A3] uppercase">CA billetterie</div>
                <div className="text-lg font-semibold text-white tnum mt-2">{formatCDF(selectedEventRevenue)}</div>
              </div>
              <div className="p-4 rounded-2xl bg-[#1A1A1A] border border-[#2B2B2B]">
                <div className="text-[11px] text-[#A3A3A3] uppercase">Tarif min</div>
                <div className="rf-h1 text-white tnum mt-1">{formatCDF(selectedEvent.priceFromCDF)}</div>
              </div>
              <div className="p-4 rounded-2xl bg-[#1A1A1A] border border-[#2B2B2B] flex items-center justify-center">
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="inline-flex items-center gap-2 text-xs font-heading font-semibold uppercase text-white hover:text-[#FF2E4D]"
                >
                  <Download className="w-4 h-4" />
                  <span>Exporter CSV</span>
                </button>
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            {events.length === 0 && (
              <div className="rounded-2xl border border-[#2B2B2B] bg-[#1A1A1A] p-6 text-sm text-[#A3A3A3]">
                Aucun événement n’est encore rattaché à ton profil. Crée un événement pour retrouver ici sa billetterie et ses entrées.
              </div>
            )}
            {events.map((ev) => (
              <div
                key={ev.id}
                onClick={() => setSelectedEventId(ev.id)}
                className={`cursor-pointer p-4 rounded-2xl bg-[#1A1A1A] border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  selectedEvent?.id === ev.id ? 'border-[#FF2E4D]' : 'border-[#2B2B2B]'
                }`}
              >
                <div>
                  <div className="text-xs text-[#A3A3A3]">
                    {ev.dateLabel} · {ev.commune} · {ev.isActive ? 'En ligne' : 'Désactivé'}
                  </div>
                  <div className="font-heading text-base font-semibold text-white uppercase">
                    {ev.title}
                  </div>
                  <div className="text-xs text-[#A3A3A3] tnum">
                    {ev.ticketsSold} billets vendus · {formatCDF(tickets.filter((ticket) => ticket.eventId === ev.id && ticket.status !== 'CANCELLED' && ticket.status !== 'TRANSFERRED').reduce((sum, ticket) => sum + ticket.pricePaidCDF, 0))} au total
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleEventActive(ev.id);
                    }}
                    className="px-3 py-2 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-xs text-white inline-flex items-center gap-1.5"
                  >
                    <Power className="w-3.5 h-3.5 text-[#22C55E]" />
                    <span>{ev.isActive ? 'Désactiver' : 'Activer'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteOrganizerEvent(ev.id);
                    }}
                    className="px-3 py-2 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-xs text-[#FF2E4D] inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Supprimer</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subSection === 'ANNOUNCE' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!selectedEvent || !annMessage.trim()) return;
            addAnnouncement(selectedEvent.id, annCategory, annMessage);
            setAnnMessage('');
            setAnnSuccess(true);
            setTimeout(() => setAnnSuccess(false), 2500);
          }}
          className="bg-[#1A1A1A] border border-[#2B2B2B] rounded-3xl p-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-[#FF2E4D]" />
            <h2 className="rf-h2 text-white">Publier une annonce communauté</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={selectedEvent?.id || ''}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white"
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id} className="bg-[#1A1A1A]">
                  {ev.title}
                </option>
              ))}
            </select>

            <select
              value={annCategory}
              onChange={(e) => setAnnCategory(e.target.value as 'HORAIRES' | 'LINE-UP' | 'INFO')}
              className="px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white"
            >
              <option value="HORAIRES" className="bg-[#1A1A1A]">HORAIRES</option>
              <option value="LINE-UP" className="bg-[#1A1A1A]">LINE-UP</option>
              <option value="INFO" className="bg-[#1A1A1A]">INFO</option>
            </select>
          </div>

          <textarea
            rows={3}
            required
            value={annMessage}
            onChange={(e) => setAnnMessage(e.target.value)}
            placeholder="Partage les horaires de passage, un changement de scène ou une info d’entrée..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white focus:outline-none focus:border-[#FF2E4D]"
          />

          {annSuccess && (
            <div className="text-xs text-[#22C55E]">Annonce publiée dans l’espace de l’événement !</div>
          )}

          <button type="submit" className="btn-rf-primary">
            Publier l’annonce
          </button>
        </form>
      )}

      {subSection === 'MODERATION' && (
        <div className="bg-[#1A1A1A] border border-[#2B2B2B] rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-[#FF2E4D]" />
            <h2 className="rf-h2 text-white">Signalements &amp; Modération</h2>
          </div>

          {reports.length === 0 ? (
            <p className="text-xs text-[#A3A3A3]">Aucun signalement en cours.</p>
          ) : (
            <div className="space-y-2.5">
              {reports.map((rep) => (
                <div
                  key={rep.id}
                  className="p-4 rounded-2xl bg-[#0A0A0A] border border-[#2B2B2B] flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-semibold text-white">
                      {rep.targetType} · {rep.reason}
                    </div>
                    <div className="text-[#A3A3A3]">Cible : {rep.targetId}</div>
                  </div>
                  {rep.targetType === 'ANNOUNCEMENT' && (
                    <button
                      type="button"
                      onClick={() => removeAnnouncement(rep.targetId)}
                      className="px-3 py-1.5 rounded-full bg-[#FF2E4D] text-[#0A0A0A] font-semibold"
                    >
                      Retirer le contenu
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
