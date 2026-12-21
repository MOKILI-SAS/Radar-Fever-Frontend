import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { convertCDFToUSD, formatCDF, formatUSD } from '../../utils/formatters';
import { readBusinessStore, writeBusinessStore } from '../../utils/dashboardStore';
import { EventSongRequests } from './EventSongRequests';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  Disc3,
  Flag,
  Ban,
  MessageSquare,
  Share2,
  Check
} from 'lucide-react';

export const EventDetailModal: React.FC = () => {
  const {
    selectedEventForDetail,
    setSelectedEventForDetail,
    setSelectedEventForCheckout,
    entities,
    followedEntityIds,
    toggleFollowEntity,
    setSelectedEntityProfile,
    announcements,
    reactAnnouncement,
    reportContent,
    blockUser,
    currentUser,
    djSlots,
    events,
  } = useApp();

  const [subTab, setSubTab] = useState<'INFOS' | 'SONGS' | 'COMMUNITY'>('INFOS');
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [moderationMsg, setModerationMsg] = useState<string | null>(null);

  if (!selectedEventForDetail) return null;

  const ev = events.find((event) => event.id === selectedEventForDetail.id) || selectedEventForDetail;
  const organizer = entities.find((e) => e.id === ev.organizerId);
  const eventDjs = entities.filter((e) => ev.djIds.includes(e.id));
  const eventAnnouncements = announcements.filter(
    (a) => a.eventId === ev.id && !(currentUser?.blockedUserIds || []).includes(a.authorId)
  );

  const handleInviteFriends = async () => {
    const link = new URL(window.location.href);
    link.searchParams.set('event', ev.id);
    const shareText = `Viens avec moi à ${ev.title} (${ev.dateLabel} · ${ev.commune}) sur RADAR FEVER ! ${link.toString()}`;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shareText);
      } catch {
        // ignore
      }
    }
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2500);
  };

  return (
    <article className="mx-auto max-w-5xl space-y-4 px-4 py-5 sm:px-6">
      <button type="button" onClick={() => setSelectedEventForDetail(null)} className="btn-rf-secondary text-xs">
        <ArrowLeft className="h-4 w-4" /> Retour au Radar
      </button>
      <div
        className="w-full bg-[#1A1A1A] border border-[#2B2B2B] rounded-3xl text-white flex flex-col"
      >
        {/* Top Photo (aucun degrade) */}
        <div className="relative h-48 sm:h-64 bg-[#0A0A0A] shrink-0 overflow-hidden rounded-t-3xl">
          <img src={ev.imageUrl} alt={ev.title} className="w-full h-full object-cover" />
          {ev.isAlmostSoldOut && (
            <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#FFB020] text-[#0A0A0A] text-xs font-semibold">
              Presque complet
            </span>
          )}
        </div>

        {/* En-tete Event */}
        <div className="p-5 border-b border-[#2B2B2B] space-y-2 shrink-0">
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#A3A3A3] uppercase">
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-[#FF2E4D]" />
              <span>{ev.dateLabel}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#FF2E4D]" />
              <span>
                {ev.venueName} · {ev.commune}
              </span>
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="rf-display text-white">{ev.title}</h2>
            <EventFollowButton eventId={ev.id} />
          </div>

          {/* Tabs internes */}
          <div className="flex gap-2 pt-2 overflow-x-auto no-scrollbar">
            {[
              { id: 'INFOS' as const, label: 'Infos & Billets' },
              ...(ev.djRequestsEnabled ? [{ id: 'SONGS' as const, label: 'Demandes au DJ' }] : []),
              { id: 'COMMUNITY' as const, label: `Communauté (${eventAnnouncements.length})` }
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`px-4 py-2 rounded-full text-xs font-heading font-semibold uppercase tracking-[0.04em] whitespace-nowrap transition-colors ${
                  subTab === t.id
                    ? 'bg-white text-[#0A0A0A]'
                    : 'bg-[#0A0A0A] border border-[#2B2B2B] text-[#A3A3A3] hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Contenu scrollable */}
        <div className="p-5 flex-1 space-y-5">
          {subTab === 'INFOS' && (
            <>
              <p className="text-sm text-[#A3A3A3] leading-relaxed">{ev.description}</p>
              <div className="rounded-2xl border border-[#2B2B2B] bg-[#0A0A0A] p-4">
                <h3 className="font-semibold text-white">Lieu de l’événement</h3>
                <p className="mt-1 text-sm text-[#A3A3A3]">{ev.venueName} · {ev.commune}, Kinshasa</p>
                <a className="mt-2 inline-flex text-xs font-semibold text-white underline underline-offset-4" target="_blank" rel="noopener noreferrer"
                  href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(`${ev.venueName}, ${ev.commune}, Kinshasa`)}`}>Voir sur la carte</a>
              </div>

              {/* Amis qui y vont + Inviter */}
              <div className="p-3.5 rounded-2xl bg-[#0A0A0A] border border-[#2B2B2B] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs">
                  <Users className="w-4 h-4 text-[#FF2E4D] shrink-0" />
                  <span>
                    {ev.friendsGoingCount > 0 ? (
                      <>
                        <strong className="text-white">{ev.friendsGoingCount} amis y vont</strong>
                        <span className="text-[#A3A3A3]">
                          {' '}
                          ({ev.friendsGoingNames.join(', ')})
                        </span>
                      </>
                    ) : (
                      <span className="text-[#A3A3A3]">Sois le premier de ton groupe à choper ta place</span>
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleInviteFriends}
                  className="px-3.5 py-1.5 rounded-full bg-[#1A1A1A] border border-[#2B2B2B] text-xs font-semibold text-white inline-flex items-center gap-1.5 shrink-0"
                >
                  {copiedInvite ? <Check className="w-3.5 h-3.5 text-[#22C55E]" /> : <Share2 className="w-3.5 h-3.5" />}
                  <span>{copiedInvite ? 'Lien copié !' : 'Inviter un ami'}</span>
                </button>
              </div>

              {/* Organisateur & Line-up DJs suivables */}
              <div className="space-y-2.5">
                <div className="text-xs font-heading uppercase text-[#A3A3A3]">
                  Organisateur &amp; Line-up
                </div>
                <div className="flex flex-wrap gap-2">
                  {organizer && <>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedEntityProfile(organizer);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] hover:border-white text-xs text-white flex items-center gap-2"
                    >
                      <span className="font-semibold">{organizer.name}</span>
                      <span className="text-[#A3A3A3]">Profil</span>
                    </button>
                    <button type="button" onClick={() => toggleFollowEntity(organizer.id)} aria-pressed={followedEntityIds.includes(organizer.id)}
                      className="rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3.5 py-2 text-xs text-white hover:border-white">
                      {followedEntityIds.includes(organizer.id) ? 'Abonné' : 'Suivre l’organisateur'}
                    </button>
                  </>}

                  {eventDjs.map((dj) => (
                    <button
                      key={dj.id}
                      type="button"
                      onClick={() => toggleFollowEntity(dj.id)}
                      className="px-3.5 py-2 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] hover:border-[#FF2E4D] text-xs text-white flex items-center gap-2"
                    >
                      <Disc3 className="w-3.5 h-3.5 text-[#FF2E4D]" />
                      <span className="font-semibold">{dj.name}</span>
                      <span
                        className={
                          followedEntityIds.includes(dj.id) ? 'text-[#22C55E]' : 'text-[#A3A3A3]'
                        }
                      >
                        {followedEntityIds.includes(dj.id) ? 'Abonné' : '+ Suivre'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              {djSlots.some((slot) => slot.eventId === ev.id) && <section className="space-y-2">
                <h3 className="text-xs font-heading uppercase text-[#A3A3A3]">Horaires des DJ</h3>
                {djSlots.filter((slot) => slot.eventId === ev.id).map((slot) => <div key={slot.id} className="flex flex-wrap justify-between gap-2 rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] p-3 text-sm">
                  <span className="font-semibold text-white">{slot.djName}</span><span className="text-[#A3A3A3]">{slot.slotLabel}</span>
                </div>)}
              </section>}

              {/* Categories de billets avec quotas & date de fin */}
              <div className="space-y-2.5">
                <div className="text-xs font-heading uppercase text-[#A3A3A3]">
                  Catégories de billets
                </div>
                {ev.tiers.map((tier) => (
                  <div
                    key={tier.id}
                    className="p-3.5 rounded-2xl bg-[#0A0A0A] border border-[#2B2B2B] flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-semibold text-white">{tier.name}</div>
                      <div className="text-xs text-[#A3A3A3]">
                        {tier.description} · <span className="tnum">{tier.remaining}/{tier.quota} restants</span> ·{' '}
                        {tier.endsAtLabel}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="rf-price text-white tnum">{formatCDF(tier.priceCDF)}</div>
                      <div className="text-[11px] text-[#A3A3A3] tnum">{formatUSD(convertCDFToUSD(tier.priceCDF))}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="text-xs text-[#A3A3A3] p-3 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B]">
                Règle : {ev.refundPolicy}
              </div>
            </>
          )}

          {subTab === 'SONGS' && <EventSongRequests eventId={ev.id} />}

          {subTab === 'COMMUNITY' && (
            <div className="space-y-4">
              {moderationMsg && (
                <div className="p-3 rounded-xl bg-[#22C55E]/15 border border-[#22C55E] text-xs text-white">
                  {moderationMsg}
                </div>
              )}

              {eventAnnouncements.length === 0 ? (
                <div className="p-6 rounded-2xl bg-[#0A0A0A] border border-[#2B2B2B] text-center text-xs text-[#A3A3A3]">
                  Aucune annonce publiée pour le moment sur cet événement.
                </div>
              ) : (
                eventAnnouncements.map((ann) => (
                  <div
                    key={ann.id}
                    className="p-4 rounded-2xl bg-[#0A0A0A] border border-[#2B2B2B] space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-[#1A1A1A] border border-[#2B2B2B] text-[#FF2E4D] font-semibold">
                          {ann.category}
                        </span>
                        <span className="font-semibold text-white">{ann.authorName}</span>
                      </div>
                      <span className="text-[#A3A3A3]">
                        {new Date(ann.createdAt).toLocaleDateString('fr-FR')}
                      </span>
                    </div>

                    <p className="text-sm text-[#A3A3A3] leading-relaxed">{ann.message}</p>

                    <div className="flex items-center justify-between pt-2 border-t border-[#2B2B2B] text-xs">
                      <button
                        type="button"
                        onClick={() => reactAnnouncement(ann.id)}
                        className="px-3 py-1 rounded-full bg-[#1A1A1A] border border-[#2B2B2B] text-white inline-flex items-center gap-1.5 tnum hover:border-[#FF2E4D]"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-[#FF2E4D]" />
                        <span>Réagir · {ann.reactionsCount}</span>
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            reportContent('ANNOUNCEMENT', ann.id, 'Contenu signalé par utilisateur', ev.id);
                            setModerationMsg('Signalement envoyé à la modération RADAR FEVER.');
                          }}
                          className="text-[#A3A3A3] hover:text-white inline-flex items-center gap-1"
                          title="Signaler ce contenu"
                        >
                          <Flag className="w-3.5 h-3.5" />
                          <span>Signaler</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            blockUser(ann.authorId);
                            setModerationMsg('Auteur bloqué de ton fil.');
                          }}
                          className="text-[#A3A3A3] hover:text-[#FF2E4D] inline-flex items-center gap-1"
                          title="Bloquer cet utilisateur"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Bloquer</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Footer Sticky CTA */}
        <div className="sticky bottom-0 z-20 rounded-b-3xl p-4 sm:p-5 bg-[#0A0A0A] border-t border-[#2B2B2B] flex items-center justify-between gap-4 shrink-0">
          <div>
            <span className="text-[11px] text-[#A3A3A3] block">Billets officiels</span>
            <span className="rf-price text-white tnum">dès {formatCDF(ev.priceFromCDF)}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedEventForCheckout(ev);
            }}
            className="px-7 py-3 rounded-full bg-[#FF2E4D] text-[#0A0A0A] font-heading text-sm font-semibold uppercase tracking-[0.04em] hover:brightness-95"
          >
            Réserver un billet
          </button>
        </div>
      </div>
    </article>
  );
};

const EventFollowButton: React.FC<{ eventId: string }> = ({ eventId }) => {
  const { currentUser, setAuthModalMode, setIsAuthModalOpen } = useApp();
  const [following, setFollowing] = useState(() => Boolean(currentUser && readBusinessStore().eventFollowers[eventId]?.includes(currentUser.id)));
  const [count, setCount] = useState(() => readBusinessStore().eventFollowers[eventId]?.length || 0);

  const toggle = () => {
    if (!currentUser) {
      setAuthModalMode('LOGIN');
      setIsAuthModalOpen(true);
      return;
    }
    const store = readBusinessStore();
    const followers = store.eventFollowers[eventId] || [];
    const nextFollowers = followers.includes(currentUser.id)
      ? followers.filter((userId) => userId !== currentUser.id)
      : [...followers, currentUser.id];
    store.eventFollowers[eventId] = nextFollowers;
    writeBusinessStore(store);
    setFollowing(nextFollowers.includes(currentUser.id));
    setCount(nextFollowers.length);
  };

  return <button type="button" onClick={toggle} aria-pressed={following} className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold ${following ? 'border-[#FF2E4D] bg-[#FF2E4D] text-[#0A0A0A]' : 'border-[#2B2B2B] bg-[#0A0A0A] text-[#A3A3A3]'}`}><Users className="h-3.5 w-3.5" />{following ? 'Abonné' : 'Suivre'} · {count}</button>;
};
