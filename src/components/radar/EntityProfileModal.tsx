import React from 'react';
import { useApp } from '../../context/AppContext';
import { X, CheckCircle2, MapPin, Calendar } from 'lucide-react';
import { formatCDF } from '../../utils/formatters';

export const EntityProfileModal: React.FC = () => {
  const {
    selectedEntityProfile,
    setSelectedEntityProfile,
    followedEntityIds,
    toggleFollowEntity,
    events,
    setSelectedEventForDetail
  } = useApp();

  if (!selectedEntityProfile) return null;

  const ent = selectedEntityProfile;
  const isFollowing = followedEntityIds.includes(ent.id);
  const linkedEvents = events.filter(
    (e) =>
      e.isActive &&
      (e.organizerId === ent.id || e.venueId === ent.id || e.djIds.includes(ent.id))
  );

  const typeLabel =
    ent.type === 'ARTIST_DJ'
      ? 'DJ / Artiste'
      : ent.type === 'ORGANIZER'
      ? 'Organisateur'
      : ent.type === 'VENUE'
      ? 'Lieu'
      : 'Festival';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
      onClick={() => setSelectedEntityProfile(null)}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-lg bg-[#1A1A1A] border border-[#2B2B2B] rounded-3xl overflow-hidden text-white max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-[#2B2B2B] bg-[#0A0A0A] space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-2xl bg-[#FF2E4D] text-[#0A0A0A] font-heading font-bold text-2xl flex items-center justify-center shrink-0">
                {ent.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs text-[#A3A3A3]">
                  <span className="uppercase font-heading font-semibold text-[#FF2E4D]">{typeLabel}</span>
                  {ent.verified && <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E]" />}
                </div>
                <h2 className="rf-h1 text-white">{ent.name}</h2>
                <p className="text-xs text-[#A3A3A3]">{ent.subtitle}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedEntityProfile(null)}
              className="w-9 h-9 rounded-full bg-[#1A1A1A] border border-[#2B2B2B] text-white flex items-center justify-center"
              aria-label="Fermer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-sm text-[#A3A3A3] leading-relaxed">{ent.bio}</p>

          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-xs text-[#A3A3A3] tnum">
              <strong className="text-white">{ent.followersCount.toLocaleString('fr-FR')}</strong> abonnés
            </span>
            <button
              type="button"
              onClick={() => toggleFollowEntity(ent.id)}
              className={`px-5 py-2 rounded-full text-xs font-heading font-semibold uppercase tracking-[0.04em] transition-colors ${
                isFollowing
                  ? 'bg-[#22C55E] text-[#0A0A0A]'
                  : 'bg-[#FF2E4D] text-[#0A0A0A]'
              }`}
            >
              {isFollowing ? 'Abonné' : '+ Suivre'}
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto space-y-3">
          <div className="text-xs font-heading uppercase text-[#A3A3A3]">
            Événements à venir ({linkedEvents.length})
          </div>
          {linkedEvents.map((ev) => (
            <div
              key={ev.id}
              onClick={() => {
                setSelectedEntityProfile(null);
                setSelectedEventForDetail(ev);
              }}
              className="cursor-pointer p-3 rounded-2xl bg-[#0A0A0A] border border-[#2B2B2B] hover:border-white flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="text-[11px] text-[#A3A3A3] flex items-center gap-2">
                  <Calendar className="w-3 h-3 text-[#FF2E4D]" />
                  <span>{ev.dateLabel}</span>
                  <MapPin className="w-3 h-3" />
                  <span>{ev.commune}</span>
                </div>
                <div className="font-heading text-sm font-semibold text-white uppercase truncate mt-0.5">
                  {ev.title}
                </div>
              </div>
              <span className="rf-price text-sm text-white tnum shrink-0">
                dès {formatCDF(ev.priceFromCDF)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
