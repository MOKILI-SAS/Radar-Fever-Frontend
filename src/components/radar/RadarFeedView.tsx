import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { KinshasaCommune, RadarEvent, EventActivityType, ActivityTypeFilter } from '../../types';
import { formatCDF } from '../../utils/formatters';
import { MapPin, Search, Users, Plus, ShieldCheck, Heart, Check } from 'lucide-react';
import { TicketVerificationModal } from '../ticketing/TicketVerificationModal';
import { FeaturedEventCarousel } from './FeaturedEventCarousel';

const ACTIVITY_TYPES: ActivityTypeFilter[] = [
  'Tous',
  'Événement',
  'Donation',
  'Concert',
  'Festival',
  'Conférence',
  'É-vote'
];

const getActivityType = (event: RadarEvent): EventActivityType =>
  event.activityType || (event.sectionTag === 'FESTIVAL' ? 'Festival' : 'Concert');

const getActivityAction = (type: EventActivityType) => {
  if (type === 'Donation') return 'Donner';
  if (type === 'É-vote') return 'Voter';
  if (type === 'Conférence') return 'Participer';
  return 'Billets';
};

const COMMUNES: KinshasaCommune[] = [
  'Toutes les communes',
  'Gombe',
  'Ngaliema',
  'Bandalungwa',
  'Kalamu',
  'Limete',
  'Kintambo',
  'Lingwala'
];

export const RadarFeedView: React.FC = () => {
  const {
    events,
    entities,
    followedEntityIds,
    toggleFollowEntity,
    likedEventIds,
    toggleLikeEvent,
    communeFilter,
    setCommuneFilter,
    activityTypeFilter,
    setActivityTypeFilter,
    searchQuery,
    setSearchQuery,
    setActiveTab,
    openPublishFlow,
    setSelectedEventForDetail,
    setSelectedEventForCheckout,
    setSelectedEntityProfile,
  } = useApp();

  const [quickSearch, setQuickSearch] = useState(searchQuery);
  const [isTicketVerificationOpen, setIsTicketVerificationOpen] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(quickSearch);
    setActiveTab('RADAR');
  };

  const activeEvents = events.filter((e) => e.isActive);
  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filteredEvents = activeEvents.filter((ev) => {
    const matchCommune = communeFilter === 'Toutes les communes' || ev.commune === communeFilter;
    const matchActivity = activityTypeFilter === 'Tous' || getActivityType(ev) === activityTypeFilter;
    const matchSearch = !normalizedSearch || [
      ev.title,
      ev.description,
      ev.commune,
      ev.venueName,
      ev.organizerName,
      getActivityType(ev),
      ...ev.genres
    ].some((value) => value.toLowerCase().includes(normalizedSearch));
    return matchCommune && matchActivity && matchSearch;
  });

  const visibleEntities = entities.filter((entity) => !normalizedSearch || [
    entity.name,
    entity.subtitle,
    entity.bio,
    entity.commune || '',
    ...entity.genres
  ].some((value) => value.toLowerCase().includes(normalizedSearch)));

  const getActivityCount = (type: ActivityTypeFilter) =>
    type === 'Tous'
      ? activeEvents.length
      : activeEvents.filter((event) => getActivityType(event) === type).length;

  const featuredEvents = activeEvents.slice(0, 5);

  const followedEvents = activeEvents.filter(
    (ev) =>
      followedEntityIds.includes(ev.organizerId) ||
      followedEntityIds.includes(ev.venueId) ||
      ev.djIds.some((d) => followedEntityIds.includes(d))
  );

  const renderEventCard = (ev: RadarEvent) => {
    const isLiked = likedEventIds.includes(ev.id);
    const isFollowed = followedEntityIds.includes(ev.organizerId);
    const organizerEntity = entities.find((item) => item.id === ev.organizerId);

    return (
      <article
        key={ev.id}
        onClick={() => setSelectedEventForDetail(ev)}
        className="group cursor-pointer bg-[#1A1A1A] border border-[#2B2B2B] hover:border-[#6B6B6B] rounded-2xl overflow-hidden flex flex-col justify-between transition-colors"
      >
        <div>
          {/* Photo porteuse de couleur (zero degrade) + Like en haut a droite */}
          <div className="relative aspect-[16/10] bg-[#0A0A0A] overflow-hidden">
            <img
              src={ev.imageUrl}
              alt={ev.title}
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />

            <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
              {ev.isAlmostSoldOut ? (
                <span className="px-2.5 py-1 rounded-full bg-[#FFB020] text-[#0A0A0A] text-[11px] font-semibold">
                  Presque complet
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-full bg-[#0A0A0A]/85 border border-[#2B2B2B] text-white text-[11px] font-medium">
                  {getActivityType(ev)}
                </span>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleLikeEvent(ev.id);
                }}
                aria-label={isLiked ? `Retirer ${ev.title} des favoris` : `Aimer ${ev.title}`}
                aria-pressed={isLiked}
                className={`w-9 h-9 rounded-full border flex items-center justify-center transition-all active:scale-90 shrink-0 ${
                  isLiked
                    ? 'bg-[#FF2E4D] border-[#FF2E4D] text-[#0A0A0A]'
                    : 'bg-[#0A0A0A]/85 border-[#2B2B2B] text-white hover:border-white'
                }`}
                title={isLiked ? 'Aimé' : 'Aimer'}
              >
                <Heart className={`w-4 h-4 ${isLiked ? 'fill-[#0A0A0A]' : ''}`} />
              </button>
            </div>
          </div>

          <div className="p-4 space-y-2.5">
            <div className="text-[11px] font-medium text-[#A3A3A3] uppercase tracking-wider truncate">
              {ev.dateLabel} · {ev.commune}
            </div>

            <h3 className="font-heading text-lg font-semibold text-white uppercase leading-snug line-clamp-2">
              {ev.title}
            </h3>

            {/* Organisateur + CTA Suivre / Abonne directement sur la carte */}
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (organizerEntity) setSelectedEntityProfile(organizerEntity);
                  else setSelectedEventForDetail(ev);
                }}
                className="text-xs text-[#A3A3A3] hover:text-white truncate text-left transition-colors"
                title={`Voir le profil de ${ev.organizerName}`}
              >
                Par <span className="text-white font-medium">{ev.organizerName}</span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleFollowEntity(ev.organizerId);
                }}
                aria-pressed={isFollowed}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold shrink-0 inline-flex items-center gap-1 transition-colors ${
                  isFollowed
                    ? 'bg-[#22C55E] text-[#0A0A0A]'
                    : 'bg-[#0A0A0A] border border-[#2B2B2B] text-white hover:border-white'
                }`}
              >
                {isFollowed && <Check className="w-3 h-3" />}
                <span>{isFollowed ? 'Abonné' : 'Suivre'}</span>
              </button>
            </div>

            <div className="text-xs text-[#A3A3A3] flex flex-wrap items-center gap-2">
              <span>{ev.djIds.length} DJ à l’affiche</span>
              {ev.friendsGoingCount > 0 && (
                <>
                  <span>·</span>
                  <span className="text-white font-medium inline-flex items-center gap-1">
                    <Users className="w-3 h-3 text-[#FF2E4D]" />
                    <span>{ev.friendsGoingCount} amis y vont</span>
                  </span>
                </>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {ev.genres.slice(0, 3).map((g) => (
                <span
                  key={g}
                  className="px-2 py-0.5 rounded-md bg-[#0A0A0A] border border-[#2B2B2B] text-[11px] text-[#A3A3A3]"
                >
                  {g}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="px-4 pb-4 pt-3 border-t border-[#2B2B2B] flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] text-[#A3A3A3] block">À partir de</span>
            <span className="rf-price text-white tnum">dès {formatCDF(ev.priceFromCDF)}</span>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedEventForCheckout(ev);
            }}
            className="px-5 py-2.5 rounded-full bg-[#FF2E4D] text-[#0A0A0A] font-heading text-xs font-semibold uppercase tracking-[0.04em] hover:brightness-95 active:scale-95 transition-all"
          >
            {getActivityAction(getActivityType(ev))}
          </button>
        </div>
      </article>
    );
  };

  const weekendEvents = filteredEvents.filter((e) => e.sectionTag === 'WEEKEND' || e.dateBucket === 'TODAY');
  const popularEvents = filteredEvents.filter((e) => e.sectionTag === 'POPULAR');
  const newEvents = filteredEvents.filter((e) => e.sectionTag === 'NEW');
  const festivalEvents = filteredEvents.filter((e) => e.sectionTag === 'FESTIVAL');

  const isFiltered =
    normalizedSearch.length > 0 ||
    activityTypeFilter !== 'Tous' ||
    communeFilter !== 'Toutes les communes';

  return (
    <div className="mx-auto max-w-7xl space-y-7 px-4 py-5 sm:px-6 lg:px-8">
      {/* 1. Barre de recherche, actions rapides et filtres unifies (sans bloc titre redondant) */}
      <section className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-3.5 sm:p-5 space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#A3A3A3] absolute left-4 top-3.5" />
            <input
              type="text"
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              placeholder="Rechercher un événement, un DJ, un organisateur, une commune..."
              className="w-full pl-11 pr-28 py-3 rounded-full bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white placeholder-[#A3A3A3] focus:outline-none focus:border-[#FF2E4D]"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1.5 px-4 py-1.5 rounded-full bg-[#FF2E4D] text-[#0A0A0A] font-heading text-xs font-semibold uppercase tracking-[0.04em]"
            >
              Chercher
            </button>
          </form>

          <div className="flex shrink-0 flex-col items-start gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsTicketVerificationOpen(true)}
                className="inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#2B2B2B] bg-[#0A0A0A] px-3 text-white font-heading text-xs font-semibold uppercase tracking-[0.04em] transition-colors hover:border-[#A3A3A3] sm:gap-2 sm:px-4"
              >
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#22C55E]" />
                <span>Vérifier un billet</span>
              </button>

              <button
                type="button"
                onClick={openPublishFlow}
                className="inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#FF2E4D] bg-[#0A0A0A] px-3 font-heading text-xs font-semibold uppercase tracking-[0.04em] text-white transition-colors hover:bg-[#2B2B2B] sm:gap-2 sm:px-4"
              >
                <Plus className="h-4 w-4 shrink-0 text-[#FF2E4D]" />
                <span>Publier</span>
              </button>
            </div>

            <div className="flex h-11 min-w-0 items-center gap-2 rounded-full border border-[#2B2B2B] bg-[#0A0A0A] px-3.5 sm:order-first">
              <MapPin className="h-4 w-4 shrink-0 text-[#FF2E4D]" />
              <select
                value={communeFilter}
                onChange={(e) => setCommuneFilter(e.target.value as KinshasaCommune)}
                aria-label="Filtrer par commune de Kinshasa"
                className="bg-transparent text-xs text-white focus:outline-none sm:text-sm"
              >
                {COMMUNES.map((c) => (
                  <option key={c} value={c} className="bg-[#1A1A1A] text-white">{c}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1" aria-label="Filtrer par type d’activité">
          {ACTIVITY_TYPES.map((type) => {
            const selected = activityTypeFilter === type;
            return (
              <button
                key={type}
                type="button"
                aria-pressed={selected}
                onClick={() => setActivityTypeFilter(type)}
                className={`shrink-0 px-3.5 py-2 rounded-full border text-xs font-medium transition-colors ${
                  selected
                    ? 'bg-white text-[#0A0A0A] border-white font-semibold'
                    : 'bg-[#0A0A0A] text-[#A3A3A3] border-[#2B2B2B] hover:text-white'
                }`}
              >
                {type} <span className="ml-1 tnum">{getActivityCount(type)}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Carrousel événement à la une directement visible */}
      {!isFiltered && featuredEvents.length > 0 && (
        <FeaturedEventCarousel
          events={featuredEvents}
          onDetails={setSelectedEventForDetail}
          onTickets={setSelectedEventForCheckout}
        />
      )}

      {/* 3. Grille filtree si un filtre actif */}
      {isFiltered ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="rf-h1 min-w-0 text-white">
              Résultats sur le Radar ({filteredEvents.length})
            </h2>
            <button
              type="button"
              onClick={() => {
                setCommuneFilter('Toutes les communes');
                setActivityTypeFilter('Tous');
                setSearchQuery('');
                setQuickSearch('');
              }}
              className="text-xs text-[#FF2E4D] font-semibold hover:underline"
            >
              Réinitialiser les filtres
            </button>
          </div>

          {filteredEvents.length === 0 ? (
            <div className="bg-[#1A1A1A] border border-[#2B2B2B] rounded-2xl p-10 text-center space-y-2">
              <p className="text-white font-semibold">Aucun événement trouvé avec ces filtres.</p>
              <p className="text-xs text-[#A3A3A3]">
                {activityTypeFilter !== 'Tous'
                  ? `Aucune activité de type « ${activityTypeFilter} » dans les données RADAR FEVER pour le moment.`
                  : 'Essaie une autre commune de Kinshasa ou élargis ta recherche.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEvents.map(renderEventCard)}
            </div>
          )}

          {normalizedSearch && visibleEntities.length > 0 && (
            <div className="pt-4 space-y-4">
              <h3 className="rf-h2 text-white">Profils correspondants ({visibleEntities.length})</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {visibleEntities.map((ent) => {
                  const isFollowing = followedEntityIds.includes(ent.id);
                  return (
                    <button
                      key={ent.id}
                      type="button"
                      onClick={() => setSelectedEntityProfile(ent)}
                      className="cursor-pointer p-4 rounded-2xl bg-[#1A1A1A] border border-[#2B2B2B] hover:border-[#6B6B6B] text-left flex items-center justify-between gap-3 transition-colors"
                    >
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-white truncate">{ent.name}</span>
                        <span className="block text-xs text-[#A3A3A3] truncate">{ent.subtitle}</span>
                      </span>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold shrink-0 ${isFollowing ? 'bg-[#22C55E] text-[#0A0A0A]' : 'bg-[#0A0A0A] border border-[#2B2B2B] text-white'}`}>
                        {isFollowing ? 'Abonné' : 'Profil'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      ) : (
        /* 4. Rangees d'accueil epurees (Abonnements, Ce week-end, Populaires, Nouveaux, Festivals) */
        <div className="space-y-10">
          {followedEvents.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="rf-h1 text-white">Dans tes abonnements</h2>
                <span className="text-xs text-[#A3A3A3] tnum">
                  {followedEntityIds.length} abonnements
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {followedEvents.slice(0, 3).map(renderEventCard)}
              </div>
            </section>
          )}

          {weekendEvents.length > 0 && (
            <section className="space-y-4">
              <h2 className="rf-h1 text-white">Ce week-end</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {weekendEvents.map(renderEventCard)}
              </div>
            </section>
          )}

          {popularEvents.length > 0 && (
            <section className="space-y-4">
              <h2 className="rf-h1 text-white">Populaires à Kinshasa</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {popularEvents.map(renderEventCard)}
              </div>
            </section>
          )}

          {newEvents.length > 0 && (
            <section className="space-y-4">
              <h2 className="rf-h1 text-white">Nouveaux</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {newEvents.map(renderEventCard)}
              </div>
            </section>
          )}

          {festivalEvents.length > 0 && (
            <section className="space-y-4">
              <h2 className="rf-h1 text-white">Festivals</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {festivalEvents.map(renderEventCard)}
              </div>
            </section>
          )}
        </div>
      )}

      <TicketVerificationModal
        isOpen={isTicketVerificationOpen}
        onClose={() => setIsTicketVerificationOpen(false)}
      />
    </div>
  );
};
