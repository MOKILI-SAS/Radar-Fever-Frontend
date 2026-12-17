import React from 'react';
import { useApp } from '../../context/AppContext';
import { Search, Calendar, MapPin, Disc3, Building2, Sparkles } from 'lucide-react';
import { formatCDF } from '../../utils/formatters';

/**
 * Recherche unique groupée par type :
 * Événement, Artiste / DJ, Organisateur, Lieu / Festival (Brief page 4)
 */
export const SearchView: React.FC = () => {
  const {
    searchQuery,
    setSearchQuery,
    events,
    entities,
    followedEntityIds,
    toggleFollowEntity,
    setSelectedEventForDetail,
    setSelectedEntityProfile
  } = useApp();

  const q = searchQuery.trim().toLowerCase();

  const matchingEvents = events.filter(
    (e) =>
      e.isActive &&
      (!q ||
        e.title.toLowerCase().includes(q) ||
        e.commune.toLowerCase().includes(q) ||
        e.venueName.toLowerCase().includes(q) ||
        e.organizerName.toLowerCase().includes(q) ||
        e.genres.some((g) => g.toLowerCase().includes(q)))
  );

  const matchingDjs = entities.filter(
    (ent) =>
      ent.type === 'ARTIST_DJ' &&
      (!q ||
        ent.name.toLowerCase().includes(q) ||
        ent.genres.some((g) => g.toLowerCase().includes(q)))
  );

  const matchingOrganizers = entities.filter(
    (ent) =>
      ent.type === 'ORGANIZER' &&
      (!q || ent.name.toLowerCase().includes(q) || (ent.commune || '').toLowerCase().includes(q))
  );

  const matchingVenuesFestivals = entities.filter(
    (ent) =>
      (ent.type === 'VENUE' || ent.type === 'FESTIVAL') &&
      (!q || ent.name.toLowerCase().includes(q) || (ent.commune || '').toLowerCase().includes(q))
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-8">
      <div className="space-y-3">
        <h1 className="rf-display text-white">Rechercher</h1>
        <p className="text-sm text-[#A3A3A3]">
          Trouve un événement, un DJ, un organisateur, un lieu ou une commune de Kinshasa.
        </p>

        <div className="relative">
          <Search className="w-5 h-5 text-[#A3A3A3] absolute left-4 top-3.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Ex : Afro House, Gombe, DJ Kongo Pulse, Congolicious..."
            className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-[#1A1A1A] border border-[#2B2B2B] text-white text-sm placeholder-[#A3A3A3] focus:outline-none focus:border-[#FF2E4D]"
          />
        </div>
      </div>

      {/* Groupe 1 : Événements */}
      <section className="space-y-3">
        <h2 className="rf-h2 text-white flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#FF2E4D]" />
          <span>Événements ({matchingEvents.length})</span>
        </h2>
        {matchingEvents.length === 0 ? (
          <p className="text-xs text-[#A3A3A3]">Aucun événement correspondant.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {matchingEvents.map((ev) => (
              <div
                key={ev.id}
                onClick={() => setSelectedEventForDetail(ev)}
                className="cursor-pointer p-3.5 rounded-2xl bg-[#1A1A1A] border border-[#2B2B2B] hover:border-[#6B6B6B] flex items-center gap-3.5"
              >
                <img
                  src={ev.imageUrl}
                  alt={ev.title}
                  className="w-16 h-16 rounded-xl object-cover shrink-0 bg-[#0A0A0A]"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] text-[#A3A3A3] uppercase truncate">
                    {ev.dateLabel} · {ev.commune}
                  </div>
                  <div className="font-heading text-sm font-semibold text-white uppercase truncate">
                    {ev.title}
                  </div>
                  <div className="text-xs text-[#FF2E4D] font-semibold tnum mt-0.5">
                    dès {formatCDF(ev.priceFromCDF)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Groupe 2 : Artistes & DJs */}
      <section className="space-y-3">
        <h2 className="rf-h2 text-white flex items-center gap-2">
          <Disc3 className="w-4 h-4 text-[#FF2E4D]" />
          <span>DJs &amp; Artistes ({matchingDjs.length})</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {matchingDjs.map((dj) => {
            const isFollowing = followedEntityIds.includes(dj.id);
            return (
              <div
                key={dj.id}
                onClick={() => setSelectedEntityProfile(dj)}
                className="cursor-pointer p-4 rounded-2xl bg-[#1A1A1A] border border-[#2B2B2B] hover:border-[#6B6B6B] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white truncate">{dj.name}</div>
                  <div className="text-xs text-[#A3A3A3] truncate">{dj.subtitle}</div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFollowEntity(dj.id);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 ${
                    isFollowing
                      ? 'bg-[#22C55E] text-[#0A0A0A]'
                      : 'bg-[#0A0A0A] border border-[#2B2B2B] text-white'
                  }`}
                >
                  {isFollowing ? 'Abonné' : 'Suivre'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Groupe 3 : Organisateurs */}
      <section className="space-y-3">
        <h2 className="rf-h2 text-white flex items-center gap-2">
          <Building2 className="w-4 h-4 text-[#FF2E4D]" />
          <span>Organisateurs ({matchingOrganizers.length})</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {matchingOrganizers.map((org) => {
            const isFollowing = followedEntityIds.includes(org.id);
            return (
              <div
                key={org.id}
                onClick={() => setSelectedEntityProfile(org)}
                className="cursor-pointer p-4 rounded-2xl bg-[#1A1A1A] border border-[#2B2B2B] hover:border-[#6B6B6B] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white truncate">{org.name}</div>
                  <div className="text-xs text-[#A3A3A3] truncate">{org.subtitle}</div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFollowEntity(org.id);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 ${
                    isFollowing
                      ? 'bg-[#22C55E] text-[#0A0A0A]'
                      : 'bg-[#0A0A0A] border border-[#2B2B2B] text-white'
                  }`}
                >
                  {isFollowing ? 'Abonné' : 'Suivre'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Groupe 4 : Lieux & Festivals */}
      <section className="space-y-3">
        <h2 className="rf-h2 text-white flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#FF2E4D]" />
          <span>Lieux &amp; Festivals ({matchingVenuesFestivals.length})</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {matchingVenuesFestivals.map((v) => {
            const isFollowing = followedEntityIds.includes(v.id);
            return (
              <div
                key={v.id}
                onClick={() => setSelectedEntityProfile(v)}
                className="cursor-pointer p-4 rounded-2xl bg-[#1A1A1A] border border-[#2B2B2B] hover:border-[#6B6B6B] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white truncate">{v.name}</div>
                  <div className="text-xs text-[#A3A3A3] flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span>{v.subtitle}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFollowEntity(v.id);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 ${
                    isFollowing
                      ? 'bg-[#22C55E] text-[#0A0A0A]'
                      : 'bg-[#0A0A0A] border border-[#2B2B2B] text-white'
                  }`}
                >
                  {isFollowing ? 'Abonné' : 'Suivre'}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
