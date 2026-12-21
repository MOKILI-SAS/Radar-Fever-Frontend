import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  AppTab,
  UserAccount,
  RadarEvent,
  RadarTicket,
  FollowableEntity,
  DjSlot,
  SongRequest,
  EventAnnouncement,
  ModerationReport,
  KinshasaCommune,
  MusicGenre,
  DateFilter,
  RadarRole,
  TicketTier,
  EventActivityType,
  ActivityTypeFilter
} from '../types';
import {
  INITIAL_EVENTS,
  INITIAL_ENTITIES,
  INITIAL_DJ_SLOTS,
  INITIAL_SONG_REQUESTS,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_TICKETS,
  DEFAULT_REFUND_POLICY
} from '../data/mockData';
import { generateUniqueQRToken } from '../utils/formatters';
import { refreshDemoSongs } from '../data/demoLabels';
import { apiRequest, canUseLocalPreviewFallback, saveApiToken } from '../utils/api';
import { APP_STATE_KEY as STORAGE_KEY, getAppStorage, IS_PRESENTATION_MODE, PresentationRole } from '../utils/appMode';
import { createLocalId, readBusinessStore, writeBusinessStore } from '../utils/dashboardStore';

interface AppContextType {
  // Navigation
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  selectedEventForDetail: RadarEvent | null;
  setSelectedEventForDetail: (ev: RadarEvent | null) => void;
  selectedEventForCheckout: RadarEvent | null;
  setSelectedEventForCheckout: (ev: RadarEvent | null) => void;
  selectedEntityProfile: FollowableEntity | null;
  setSelectedEntityProfile: (ent: FollowableEntity | null) => void;

  // Auth & Compte (roles cumulatifs)
  currentUser: UserAccount | null;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  closeAuthModal: () => void;
  authModalMode: 'LOGIN' | 'REGISTER';
  setAuthModalMode: (mode: 'LOGIN' | 'REGISTER') => void;
  loginUser: (identifier: string, password: string) => Promise<UserAccount>;
  registerUser: (name: string, email: string, phone: string, password: string, roles?: RadarRole[]) => Promise<UserAccount>;
  presentationProfiles: UserAccount[];
  createPresentationProfile: (name: string, role: PresentationRole) => void;
  resumePresentationProfile: (id: string) => void;
  logoutUser: () => void;
  updateUserProfile: (data: Partial<UserAccount>) => void;
  toggleUserRole: (role: RadarRole) => void;
  openPublishFlow: () => void;

  // Radar & Filtres
  events: RadarEvent[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  communeFilter: KinshasaCommune;
  setCommuneFilter: (c: KinshasaCommune) => void;
  genreFilter: MusicGenre;
  setGenreFilter: (g: MusicGenre) => void;
  dateFilter: DateFilter;
  setDateFilter: (d: DateFilter) => void;
  activityTypeFilter: ActivityTypeFilter;
  setActivityTypeFilter: (type: ActivityTypeFilter) => void;

  // Communaute : Entites, Abonnements, Favoris, Annonces & Moderation
  entities: FollowableEntity[];
  followedEntityIds: string[];
  toggleFollowEntity: (entityId: string) => void;
  likedEventIds: string[];
  toggleLikeEvent: (eventId: string) => void;
  announcements: EventAnnouncement[];
  addAnnouncement: (eventId: string, category: EventAnnouncement['category'], message: string) => void;
  reactAnnouncement: (announcementId: string) => void;
  removeAnnouncement: (announcementId: string) => void;
  reports: ModerationReport[];
  reportContent: (targetType: ModerationReport['targetType'], targetId: string, reason: string, eventId?: string) => void;
  blockUser: (userId: string) => void;

  // Billetterie & Controle d'acces
  tickets: RadarTicket[];
  buyTickets: (params: {
    eventId: string;
    tierId: string;
    quantity: number;
    holderName: string;
    holderPhone: string;
    holderEmail: string;
  }) => Promise<RadarTicket[]>;
  transferTicket: (ticketId: string, recipientName: string, recipientPhone: string) => { success: boolean; newTicket?: RadarTicket; error?: string };
  scanGateTicket: (qrOrId: string) => {
    success: boolean;
    status: 'VALID' | 'ALREADY_USED' | 'NOT_FOUND' | 'CANCELLED';
    ticket?: RadarTicket;
    message: string;
  };
  verifyTicketByCode: (qrOrId: string) => {
    status: 'VALID' | 'ALREADY_USED' | 'NOT_FOUND' | 'CANCELLED';
    ticket?: RadarTicket;
    details: string;
  };
  hasScannedTicketForEvent: (eventId: string) => boolean;

  // Demandes de chansons au DJ (Partie 03)
  djSlots: DjSlot[];
  songRequests: SongRequest[];
  submitOrVoteSongRequest: (slotId: string, title: string, artist: string) => {
    success: boolean;
    mode: 'CREATED' | 'VOTED' | 'BLOCKED';
    message: string;
  };
  voteSongRequest: (requestId: string) => { success: boolean; message: string };
  djSetRequestStatus: (requestId: string, status: 'ACCEPTED' | 'PLAYED' | 'REFUSED') => void;
  djTogglePauseSlot: (slotId: string) => void;
  getUserActiveRequestsCountInSlot: (slotId: string) => number;

  // Espace Organisateur
  isPublishModalOpen: boolean;
  setIsPublishModalOpen: (open: boolean) => void;
  createOrganizerEvent: (params: {
    activityType?: EventActivityType;
    title: string;
    dateLabel: string;
    commune: RadarEvent['commune'];
    venueName: string;
    genres: RadarEvent['genres'];
    description: string;
    imageUrl: string;
    djRequestsEnabled: boolean;
    djName: string;
    slotLabel: string;
    tiers: Omit<TicketTier, 'id' | 'remaining'>[];
  }) => Promise<RadarEvent>;
  addOrganizerDj: (eventId: string, name: string, slotLabel: string, djUserId?: string) => void;
  toggleEventActive: (eventId: string) => void;
  deleteOrganizerEvent: (eventId: string) => void;
}

const ROLE_INDEX_KEY = `${STORAGE_KEY}_role_index`;

const userIdFromEmail = (email: string) =>
  `usr-${email.trim().toLowerCase().replace(/[^a-z0-9]/g, '-')}`;

type RoleIndex = Record<string, { id: string; roles: RadarRole[] }>;

const roleLookupKeys = (identifier: string) => {
  const value = identifier.trim();
  return value.includes('@')
    ? [`email:${value.toLowerCase()}`]
    : [`phone:${value.replace(/\D/g, '')}`];
};

const userFromApi = (value: Partial<UserAccount>): UserAccount => ({
  id: value.id || '',
  name: value.name || 'Festivalier RADAR',
  pseudo: value.pseudo || '@radar-fever',
  email: value.email || '',
  phone: value.phone || '',
  countryCode: value.countryCode || '+243',
  avatarUrl: value.avatarUrl,
  preferredGenres: value.preferredGenres || ['Afro House'],
  showPastEvents: value.showPastEvents ?? true,
  roles: value.roles || ['FESTIVALIER'],
  blockedUserIds: value.blockedUserIds || [],
  createdAt: value.createdAt || new Date().toISOString()
});

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeTab, setActiveTab] = useState<AppTab>('RADAR');
  const [selectedEventForDetail, setSelectedEventForDetail] = useState<RadarEvent | null>(null);
  const [selectedEventForCheckout, setSelectedEventForCheckout] = useState<RadarEvent | null>(null);
  const [selectedEntityProfile, setSelectedEntityProfile] = useState<FollowableEntity | null>(null);

  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => {
    try {
      const raw = getAppStorage().getItem(`${STORAGE_KEY}_user`);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [presentationProfiles, setPresentationProfiles] = useState<UserAccount[]>(() => {
    if (!IS_PRESENTATION_MODE) return [];
    try {
      const raw = getAppStorage().getItem(`${STORAGE_KEY}_profiles`);
      const profiles: unknown = raw ? JSON.parse(raw) : [];
      return Array.isArray(profiles) ? profiles as UserAccount[] : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (!IS_PRESENTATION_MODE || !currentUser) return;
    setPresentationProfiles((profiles) => [
      currentUser,
      ...profiles.filter((profile) => profile.id !== currentUser.id)
    ]);
  }, [currentUser]);

  useEffect(() => {
    if (!IS_PRESENTATION_MODE) return;
    try {
      getAppStorage().setItem(`${STORAGE_KEY}_profiles`, JSON.stringify(presentationProfiles));
    } catch {
      // The current profile remains available in memory.
    }
  }, [presentationProfiles]);
  const [roleIndex, setRoleIndex] = useState<RoleIndex>(() => {
    try {
      const raw = getAppStorage().getItem(ROLE_INDEX_KEY);
      return raw ? JSON.parse(raw) as RoleIndex : {};
    } catch {
      return {};
    }
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [publishIntentPending, setPublishIntentPending] = useState(false);

  const rememberUserRoles = (user: Pick<UserAccount, 'id' | 'email' | 'phone' | 'roles'>) => {
    const next = { ...roleIndex };
    const entry = { id: user.id, roles: user.roles };
    [...roleLookupKeys(user.email), ...roleLookupKeys(user.phone)].forEach((key) => {
      if (!key.endsWith(':')) next[key] = entry;
    });
    setRoleIndex(next);
    try {
      getAppStorage().setItem(ROLE_INDEX_KEY, JSON.stringify(next));
    } catch {
      // Keep the role selection for the current preview session.
    }
  };

  const recalledUserRoles = (identifier: string) => roleIndex[roleLookupKeys(identifier)[0]] || null;

  const [events, setEvents] = useState<RadarEvent[]>(() => {
    try {
      const raw = getAppStorage().getItem(`${STORAGE_KEY}_events`);
      return raw ? JSON.parse(raw) : INITIAL_EVENTS;
    } catch {
      return INITIAL_EVENTS;
    }
  });

  const [entities, setEntities] = useState<FollowableEntity[]>(() => {
    if (!IS_PRESENTATION_MODE) return INITIAL_ENTITIES;
    try {
      const raw = getAppStorage().getItem(`${STORAGE_KEY}_entities`);
      return raw ? (JSON.parse(raw) as FollowableEntity[]).map((entity) => entity.id === 'ent-dj-2' && entity.name === 'Maman Beya' ? { ...entity, name: 'DJ Sango Lumen' } : entity) : INITIAL_ENTITIES;
    } catch {
      return INITIAL_ENTITIES;
    }
  });
  const [followedEntityIds, setFollowedEntityIds] = useState<string[]>(() => {
    try {
      const raw = getAppStorage().getItem(`${STORAGE_KEY}_follows`);
      return raw ? JSON.parse(raw) : ['ent-org-1', 'ent-dj-1'];
    } catch {
      return ['ent-org-1', 'ent-dj-1'];
    }
  });
  const [likedEventIds, setLikedEventIds] = useState<string[]>(() => {
    try {
      const raw = getAppStorage().getItem(`${STORAGE_KEY}_likes`);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [tickets, setTickets] = useState<RadarTicket[]>(() => {
    try {
      const raw = getAppStorage().getItem(`${STORAGE_KEY}_tickets`);
      return raw ? JSON.parse(raw) : INITIAL_TICKETS;
    } catch {
      return INITIAL_TICKETS;
    }
  });

  const [djSlots, setDjSlots] = useState<DjSlot[]>(() => {
    try {
      const raw = getAppStorage().getItem(`${STORAGE_KEY}_slots`);
      return raw ? (JSON.parse(raw) as DjSlot[]).map((slot) => slot.djId === 'ent-dj-2' && slot.djName === 'Maman Beya' ? { ...slot, djName: 'DJ Sango Lumen' } : slot) : INITIAL_DJ_SLOTS;
    } catch {
      return INITIAL_DJ_SLOTS;
    }
  });

  const [songRequests, setSongRequests] = useState<SongRequest[]>(() => {
    try {
      const raw = getAppStorage().getItem(`${STORAGE_KEY}_requests`);
      return raw ? refreshDemoSongs(JSON.parse(raw) as SongRequest[]) : INITIAL_SONG_REQUESTS;
    } catch {
      return INITIAL_SONG_REQUESTS;
    }
  });

  const [announcements, setAnnouncements] = useState<EventAnnouncement[]>(INITIAL_ANNOUNCEMENTS);
  const [reports, setReports] = useState<ModerationReport[]>([]);

  // Filtres Radar
  const [searchQuery, setSearchQuery] = useState('');
  const [communeFilter, setCommuneFilter] = useState<KinshasaCommune>('Toutes les communes');
  const [genreFilter, setGenreFilter] = useState<MusicGenre>('Tous les genres');
  const [dateFilter, setDateFilter] = useState<DateFilter>('ALL');
  const [activityTypeFilter, setActivityTypeFilter] = useState<ActivityTypeFilter>('Tous');
  const directLinkProcessed = useRef(false);

  useEffect(() => {
    if (IS_PRESENTATION_MODE) return;
    let active = true;
    void apiRequest<{ events: Partial<RadarEvent>[]; entities: Partial<FollowableEntity>[] }>('/radar/events')
      .then(({ events: apiEvents, entities: apiEntities }) => {
        if (!active) return;
        const normalizedEvents = apiEvents.map((event): RadarEvent => {
          const localEvent = INITIAL_EVENTS.find((item) => item.id === event.id) || INITIAL_EVENTS[0];
          return {
            ...localEvent,
            ...event,
            activityType: event.activityType || localEvent.activityType,
            dateBucket: event.dateBucket || 'THIS_WEEK',
            venueId: event.venueId || localEvent.venueId,
            djIds: event.djIds || [],
            imageUrl: event.imageUrl || localEvent.imageUrl,
            description: event.description || '',
            sectionTag: event.sectionTag || 'NEW',
            friendsGoingCount: event.friendsGoingCount || 0,
            friendsGoingNames: event.friendsGoingNames || [],
            priceFromCDF: event.priceFromCDF ?? (event.tiers?.length ? Math.min(...event.tiers.map((tier) => tier.priceCDF)) : localEvent.priceFromCDF),
            priceFromUSD: event.priceFromUSD ?? (event.tiers?.length ? Math.min(...event.tiers.map((tier) => tier.priceUSD)) : localEvent.priceFromUSD),
            tiers: event.tiers || [],
            djRequestsEnabled: event.djRequestsEnabled ?? false,
            refundPolicy: event.refundPolicy || DEFAULT_REFUND_POLICY,
            isActive: event.isActive ?? true,
            ticketsSold: event.ticketsSold || 0,
            entriesScanned: event.entriesScanned || 0
          };
        });
        setEvents(normalizedEvents);
        setEntities(apiEntities.map((entity) => ({
          ...entity,
          id: entity.id || '',
          type: entity.type || 'ORGANIZER',
          name: entity.name || 'Profil RADAR FEVER',
          subtitle: entity.subtitle || '',
          genres: entity.genres || [],
          bio: entity.bio || '',
          followersCount: entity.followersCount || 0,
          verified: entity.verified || false
        })));
      })
      .catch(() => {
        // Le site reste disponible avec les données locales de prévisualisation si l’API est arrêtée.
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (directLinkProcessed.current) return;
    const params = new URLSearchParams(window.location.search);
    const eventId = params.get('event');
    if (!eventId) return;
    const target = events.find((event) => event.id === eventId);
    if (!target) return;
    directLinkProcessed.current = true;
    const tierId = params.get('tier');
    const selectedTier = target.tiers.find((tier) => tier.id === tierId);
    if (selectedTier) {
      setSelectedEventForCheckout({ ...target, tiers: [selectedTier, ...target.tiers.filter((tier) => tier.id !== tierId)] });
    } else setSelectedEventForDetail(target);
    setActiveTab('RADAR');
  }, [events]);

  // Persistance locale securisee (sans secrets)
  useEffect(() => {
    try {
      if (currentUser) getAppStorage().setItem(`${STORAGE_KEY}_user`, JSON.stringify(currentUser));
      else getAppStorage().removeItem(`${STORAGE_KEY}_user`);
      getAppStorage().setItem(`${STORAGE_KEY}_events`, JSON.stringify(events));
      if (IS_PRESENTATION_MODE) getAppStorage().setItem(`${STORAGE_KEY}_entities`, JSON.stringify(entities));
      getAppStorage().setItem(`${STORAGE_KEY}_follows`, JSON.stringify(followedEntityIds));
      getAppStorage().setItem(`${STORAGE_KEY}_likes`, JSON.stringify(likedEventIds));
      getAppStorage().setItem(`${STORAGE_KEY}_tickets`, JSON.stringify(tickets));
      getAppStorage().setItem(`${STORAGE_KEY}_slots`, JSON.stringify(djSlots));
      getAppStorage().setItem(`${STORAGE_KEY}_requests`, JSON.stringify(songRequests));
    } catch {
      // Ignore storage quota errors
    }
  }, [currentUser, events, entities, followedEntityIds, likedEventIds, tickets, djSlots, songRequests]);

  const toggleLikeEvent = (eventId: string) => {
    setLikedEventIds((prev) =>
      prev.includes(eventId) ? prev.filter((id) => id !== eventId) : [...prev, eventId]
    );
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
    setPublishIntentPending(false);
  };

  const openPublishFlow = () => {
    if (currentUser) {
      if (currentUser.roles.includes('ORGANIZER')) {
        if (events.filter((event) => event.ownerUserId === currentUser.id).length < 3) setIsPublishModalOpen(true);
        else setActiveTab('ORGANIZER');
      }
      else setActiveTab('ACCOUNT');
      return;
    }
    setPublishIntentPending(true);
    setAuthModalMode('LOGIN');
    setIsAuthModalOpen(true);
  };

  const continuePendingPublish = (roles?: RadarRole[]) => {
    if (!publishIntentPending) return false;
    setPublishIntentPending(false);
    if (!roles?.includes('ORGANIZER')) return false;
    setIsPublishModalOpen(true);
    return true;
  };

  const seedPresentationRole = (profile: UserAccount, role: PresentationRole) => {
    if (!IS_PRESENTATION_MODE) return;
    const sampleId = `demo-${profile.id}-${role.toLowerCase()}`;
    const sampleEvent = events.find((event) => event.isActive && event.ownerUserId)
      || events.find((event) => event.isActive) || INITIAL_EVENTS[0];
    const now = new Date().toISOString();

    if (role === 'ORGANIZER' || role === 'DJ') {
      const entity: FollowableEntity = {
        id: `entity-${sampleId}`,
        type: role === 'DJ' ? 'ARTIST_DJ' : 'ORGANIZER',
        ownerUserId: profile.id,
        name: profile.name,
        subtitle: role === 'DJ' ? 'DJ de démonstration' : 'Organisateur de démonstration',
        genres: ['Afro House'],
        bio: 'Profil de démonstration.',
        followersCount: 0,
        verified: false
      };
      setEntities((items) => items.some((item) => item.id === entity.id) ? items : [entity, ...items]);

      if (role === 'ORGANIZER') {
        const eventId = `event-${sampleId}`;
        const event: RadarEvent = {
          ...INITIAL_EVENTS[0],
          id: eventId,
          title: `SOIRÉE DÉMO · ${profile.name.toUpperCase()}`,
          organizerId: entity.id,
          organizerName: profile.name,
          ownerUserId: profile.id,
          sectionTag: 'NEW',
          tiers: INITIAL_EVENTS[0].tiers.map((tier, index) => ({ ...tier, id: `tier-${eventId}-${index}`, remaining: tier.quota })),
          ticketsSold: 0,
          entriesScanned: 0,
          friendsGoingCount: 0,
          friendsGoingNames: [],
          isAlmostSoldOut: false,
          isLiveNow: false
        };
        setEvents((items) => items.some((item) => item.id === eventId) ? items : [event, ...items]);
      } else {
        const slotId = `slot-${sampleId}`;
        setDjSlots((items) => items.some((item) => item.id === slotId) ? items : [{
          id: slotId,
          eventId: sampleEvent.id,
          djId: entity.id,
          djUserId: profile.id,
          djName: profile.name,
          slotLabel: 'CRÉNEAU DÉMO',
          isLive: true,
          isPaused: false
        }, ...items]);
        setSongRequests((items) => {
          if (items.some((item) => item.slotId === slotId)) return items;
          return [...INITIAL_SONG_REQUESTS.slice(0, 3).map((request, index) => ({
            ...request,
            id: `request-${sampleId}-${index}`,
            slotId,
            eventId: sampleEvent.id,
            createdAt: now
          })), ...items];
        });
      }
    }

    if (role === 'FESTIVALIER') {
      const tier = sampleEvent.tiers[0];
      if (tier) {
        const ticket: RadarTicket = {
          ticketId: `ticket-${sampleId}`,
          eventId: sampleEvent.id,
          eventTitle: sampleEvent.title,
          eventDateLabel: sampleEvent.dateLabel,
          eventCommune: sampleEvent.commune,
          venueName: sampleEvent.venueName,
          tierId: tier.id,
          tierName: tier.name,
          holderName: profile.name,
          holderPhone: '',
          holderEmail: profile.email,
          pricePaidCDF: tier.priceCDF,
          pricePaidUSD: tier.priceUSD,
          qrToken: generateUniqueQRToken(),
          status: 'VALID',
          purchasedAt: now
        };
        setTickets((items) => items.some((item) => item.ticketId === ticket.ticketId) ? items : [ticket, ...items]);
      }
    }

    if (role === 'FESTIVALIER' || role === 'STANDIER') {
      const store = readBusinessStore();
      if (role === 'FESTIVALIER' && !store.walletMovements.some((item) => item.id === `wallet-${sampleId}`)) {
        store.walletMovements.unshift({
          id: `wallet-${sampleId}`, userId: profile.id, kind: 'RECHARGE',
          label: 'Crédit de démonstration', amountCDF: 50000, direction: 'CRÉDIT',
          status: 'CONFIRMÉ', createdAt: now
        });
      }
      if (role === 'STANDIER' && !store.standRequests.some((item) => item.id === `stand-${sampleId}`)) {
        store.standRequests.unshift({
          id: `stand-${sampleId}`, eventId: sampleEvent.id,
          organizerUserId: sampleEvent.ownerUserId || '', standierUserId: profile.id,
          standName: `Stand ${profile.name}`, contact: profile.email, status: 'ACCEPTÉ',
          commissionRate: 10, createdAt: now
        });
        store.products.unshift({
          id: `product-${sampleId}`, ownerUserId: profile.id, eventId: sampleEvent.id,
          name: 'Eau minérale', category: 'BOISSON', priceCDF: 2500, stock: 30,
          active: true, grossCDF: 10000, soldCount: 4
        });
        store.standOpen[`${profile.id}:${sampleEvent.id}`] = true;
      }
      writeBusinessStore(store);
    }
  };

  const openPresentationProfile = (profile: UserAccount) => {
    if (!IS_PRESENTATION_MODE) return;
    setCurrentUser(profile);
    rememberUserRoles(profile);
    setIsAuthModalOpen(false);
    if (!continuePendingPublish(profile.roles)) setActiveTab('ACCOUNT');
  };

  const createPresentationProfile = (name: string, role: PresentationRole) => {
    if (!IS_PRESENTATION_MODE || !name.trim()) return;
    const id = createLocalId('demo');
    const cleanName = name.trim().slice(0, 60);
    const slug = cleanName.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const profile: UserAccount = {
      id,
      name: cleanName,
      pseudo: `@${slug || 'profil'}-${id.slice(-4)}`,
      email: `${id}@demo.invalid`,
      phone: '',
      countryCode: '+243',
      preferredGenres: ['Afro House', 'Ndombolo'],
      showPastEvents: true,
      roles: [role],
      blockedUserIds: [],
      createdAt: new Date().toISOString()
    };
    seedPresentationRole(profile, role);
    openPresentationProfile(profile);
  };

  const resumePresentationProfile = (id: string) => {
    const profile = presentationProfiles.find((item) => item.id === id);
    if (profile) openPresentationProfile(profile);
  };

  const loginUser = async (identifier: string, password: string): Promise<UserAccount> => {
    const clean = identifier.trim();
    try {
      const response = await apiRequest<{ token: string; user: Partial<UserAccount> }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier: clean, password })
      });
      saveApiToken(response.token);
      const apiUser = userFromApi(response.user);
      setCurrentUser(apiUser);
      rememberUserRoles(apiUser);
      setIsAuthModalOpen(false);
      if (!continuePendingPublish(apiUser.roles)) setActiveTab('ACCOUNT');
      return apiUser;
    } catch (error) {
      if (!canUseLocalPreviewFallback(error)) throw error;
    }

    const email = clean.includes('@') ? clean : `${clean.replace(/[^a-z0-9]/gi, '') || 'festivalier'}@radarfever.cd`;
    const nameFromEmail = email.split('@')[0].replace(/[._-]+/g, ' ').trim();
    const previousAccount = recalledUserRoles(clean);
    const user: UserAccount = {
      id: previousAccount?.id || userIdFromEmail(email),
      name: nameFromEmail.replace(/\b\w/g, (letter) => letter.toUpperCase()) || 'Festivalier RADAR',
      pseudo: `@${email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '') || 'fievre'}`,
      email,
      phone: clean.includes('@') ? '' : clean,
      countryCode: '+243',
      preferredGenres: ['Afro House', 'Ndombolo'],
      showPastEvents: true,
      roles: previousAccount?.roles || ['FESTIVALIER'],
      blockedUserIds: [],
      createdAt: new Date().toISOString()
    };
    setCurrentUser(user);
    rememberUserRoles(user);
    setIsAuthModalOpen(false);
    if (!continuePendingPublish(user.roles)) setActiveTab('ACCOUNT');
    return user;
  };

  const registerUser = async (
    name: string,
    email: string,
    phone: string,
    password: string,
    roles: RadarRole[] = ['FESTIVALIER']
  ): Promise<UserAccount> => {
    try {
      const response = await apiRequest<{ token: string; user: Partial<UserAccount> }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, phone, password, roles })
      });
      saveApiToken(response.token);
      const apiUser = userFromApi(response.user);
      setCurrentUser(apiUser);
      rememberUserRoles(apiUser);
      setIsAuthModalOpen(false);
      if (!continuePendingPublish(apiUser.roles)) setActiveTab('ACCOUNT');
      return apiUser;
    } catch (error) {
      if (!canUseLocalPreviewFallback(error)) throw error;
    }

    const newUser: UserAccount = {
      id: userIdFromEmail(email),
      name: name.trim(),
      pseudo: `@${name.trim().toLowerCase().replace(/[^a-z0-9]/g, '') || 'fievre'}`,
      email: email.trim(),
      phone: phone.trim(),
      countryCode: '+243',
      preferredGenres: ['Afro House', 'Ndombolo'],
      showPastEvents: true,
      roles,
      blockedUserIds: [],
      createdAt: new Date().toISOString()
    };
    setCurrentUser(newUser);
    rememberUserRoles(newUser);
    setIsAuthModalOpen(false);
    if (!continuePendingPublish(newUser.roles)) setActiveTab('ACCOUNT');
    return newUser;
  };

  const logoutUser = () => {
    if (!IS_PRESENTATION_MODE) saveApiToken(null);
    setCurrentUser(null);
    setActiveTab('RADAR');
  };

  const updateUserProfile = (data: Partial<UserAccount>) => {
    if (!currentUser) return;
    const updatedUser = { ...currentUser, ...data };
    setCurrentUser(updatedUser);
    rememberUserRoles(updatedUser);
  };

  const toggleUserRole = (role: RadarRole) => {
    if (!currentUser) return;
    const has = currentUser.roles.includes(role);
    if (IS_PRESENTATION_MODE && !has && role !== 'ADMIN') seedPresentationRole(currentUser, role);
    const next = has
      ? currentUser.roles.filter((r) => r !== role)
      : [...currentUser.roles, role];
    if (next.length === 0) next.push('FESTIVALIER');
    const updatedUser = { ...currentUser, roles: next };
    setCurrentUser(updatedUser);
    rememberUserRoles(updatedUser);
  };

  const toggleFollowEntity = (entityId: string) => {
    const isFollowing = followedEntityIds.includes(entityId);
    setFollowedEntityIds((prev) =>
      isFollowing ? prev.filter((id) => id !== entityId) : [...prev, entityId]
    );
    setEntities((prev) =>
      prev.map((ent) =>
        ent.id === entityId
          ? { ...ent, followersCount: Math.max(0, ent.followersCount + (isFollowing ? -1 : 1)) }
          : ent
      )
    );
  };

  const buyTickets = async ({
    eventId,
    tierId,
    quantity,
    holderName,
    holderPhone,
    holderEmail
  }: {
    eventId: string;
    tierId: string;
    quantity: number;
    holderName: string;
    holderPhone: string;
    holderEmail: string;
  }): Promise<RadarTicket[]> => {
    const targetEvent = events.find((e) => e.id === eventId);
    const targetTier = targetEvent?.tiers.find((t) => t.id === tierId);
    if (!targetEvent || !targetTier) {
      throw new Error('Événement ou catégorie de billet introuvable');
    }
    const qty = Math.max(1, Math.min(10, quantity));
    if (targetTier.remaining < qty) {
      throw new Error('Quota de billets insuffisant pour cette catégorie');
    }

    const issued: RadarTicket[] = Array.from({ length: qty }, (_, idx) => {
      const qrToken = generateUniqueQRToken('RF');
      return {
        ticketId: `TCK-${qrToken}`,
        eventId: targetEvent.id,
        eventTitle: targetEvent.title,
        eventDateLabel: targetEvent.dateLabel,
        eventCommune: targetEvent.commune,
        venueName: targetEvent.venueName,
        tierId: targetTier.id,
        tierName: targetTier.name,
        holderName: qty > 1 ? `${holderName.trim()} (${idx + 1}/${qty})` : holderName.trim(),
        holderPhone: holderPhone.trim(),
        holderEmail: holderEmail.trim(),
        pricePaidCDF: targetTier.priceCDF,
        pricePaidUSD: targetTier.priceUSD,
        qrToken,
        status: 'VALID',
        purchasedAt: new Date().toISOString()
      };
    });

    setTickets((prev) => [...issued, ...prev]);
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === eventId
          ? {
              ...ev,
              ticketsSold: ev.ticketsSold + qty,
              tiers: ev.tiers.map((t) =>
                t.id === tierId ? { ...t, remaining: Math.max(0, t.remaining - qty) } : t
              )
            }
          : ev
      )
    );
    return issued;
  };

  const transferTicket = (
    ticketId: string,
    recipientName: string,
    recipientPhone: string
  ): { success: boolean; newTicket?: RadarTicket; error?: string } => {
    const orig = tickets.find((t) => t.ticketId === ticketId);
    if (!orig) return { success: false, error: 'Billet introuvable.' };
    if (orig.status !== 'VALID') {
      return { success: false, error: 'Seul un billet valide non scanné peut être transféré.' };
    }
    const newQr = generateUniqueQRToken('RF');
    const newTicket: RadarTicket = {
      ...orig,
      ticketId: `TCK-${newQr}`,
      holderName: recipientName.trim(),
      holderPhone: recipientPhone.trim(),
      qrToken: newQr,
      status: 'VALID',
      purchasedAt: new Date().toISOString()
    };

    // L'ancien QR est immediatement annule (regle Brief page 5)
    setTickets((prev) => [
      newTicket,
      ...prev.map((t) =>
        t.ticketId === ticketId
          ? { ...t, status: 'TRANSFERRED' as const, transferredToName: recipientName.trim() }
          : t
      )
    ]);
    return { success: true, newTicket };
  };

  const scanGateTicket = (qrOrId: string) => {
    const clean = qrOrId.trim().toUpperCase();
    const match = tickets.find(
      (t) => t.ticketId.toUpperCase() === clean || t.qrToken.toUpperCase() === clean
    );
    if (!match) {
      return {
        success: false,
        status: 'NOT_FOUND' as const,
        message: 'QR inconnu. Aucun billet RADAR FEVER trouvé pour ce code.'
      };
    }
    if (match.status === 'TRANSFERRED' || match.status === 'CANCELLED') {
      return {
        success: false,
        status: 'CANCELLED' as const,
        ticket: match,
        message: 'Billet annulé suite à un transfert. Seul le nouveau QR est actif.'
      };
    }
    if (match.status === 'SCANNED_ENTERED') {
      return {
        success: false,
        status: 'ALREADY_USED' as const,
        ticket: match,
        message: `ALERTE ANTI-PASSBACK : Billet déjà scanné à ${match.scannedAt ? new Date(match.scannedAt).toLocaleTimeString('fr-FR') : 'l’entrée'}.`
      };
    }

    const nowISO = new Date().toISOString();
    const updated: RadarTicket = { ...match, status: 'SCANNED_ENTERED', scannedAt: nowISO };
    setTickets((prev) => prev.map((t) => (t.ticketId === match.ticketId ? updated : t)));
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === match.eventId ? { ...ev, entriesScanned: ev.entriesScanned + 1 } : ev
      )
    );
    return {
      success: true,
      status: 'VALID' as const,
      ticket: updated,
      message: `Entrée validée pour ${match.holderName}. Demandes au DJ débloquées !`
    };
  };

  const verifyTicketByCode = (qrOrId: string) => {
    const clean = qrOrId.trim().toUpperCase();
    const match = tickets.find(
      (t) => t.ticketId.toUpperCase() === clean || t.qrToken.toUpperCase() === clean
    );
    if (!match) {
      return {
        status: 'NOT_FOUND' as const,
        details: 'Code introuvable dans le registre officiel RADAR FEVER.'
      };
    }
    if (match.status === 'VALID') {
      return {
        status: 'VALID' as const,
        ticket: match,
        details: `Billet nominatif authentique (${match.tierName}) pour ${match.eventTitle}.`
      };
    }
    if (match.status === 'SCANNED_ENTERED') {
      return {
        status: 'ALREADY_USED' as const,
        ticket: match,
        details: `Billet authentique déjà scanné à l’entrée de ${match.eventTitle}.`
      };
    }
    return {
      status: 'CANCELLED' as const,
      ticket: match,
      details: 'Ancien QR annulé après transfert.'
    };
  };

  const hasScannedTicketForEvent = (eventId: string) => {
    return tickets.some((t) => t.eventId === eventId && t.status === 'SCANNED_ENTERED');
  };

  const getUserActiveRequestsCountInSlot = (slotId: string) => {
    if (!currentUser) return 0;
    return songRequests.filter(
      (r) =>
        r.slotId === slotId &&
        (r.status === 'SENT' || r.status === 'ACCEPTED') &&
        (r.requesterUserId === currentUser.id || r.voterUserIds.includes(currentUser.id))
    ).length;
  };

  const submitOrVoteSongRequest = (slotId: string, title: string, artist: string) => {
    if (!currentUser) {
      setIsAuthModalOpen(true);
      return { success: false, mode: 'BLOCKED' as const, message: 'Connecte-toi pour proposer un son.' };
    }
    const slot = djSlots.find((s) => s.id === slotId);
    if (!slot) return { success: false, mode: 'BLOCKED' as const, message: 'Créneau DJ introuvable.' };
    if (slot.isPaused) {
      return { success: false, mode: 'BLOCKED' as const, message: 'Le DJ a mis les demandes en pause pour le moment.' };
    }
    if (!hasScannedTicketForEvent(slot.eventId)) {
      return {
        success: false,
        mode: 'BLOCKED' as const,
        message: 'Billet scanné à l’entrée requis pour proposer un son pendant la soirée.'
      };
    }

    const normTitle = title.trim().toLowerCase();
    const normArtist = artist.trim().toLowerCase();
    const existing = songRequests.find(
      (r) =>
        r.slotId === slotId &&
        r.status !== 'REFUSED' &&
        r.status !== 'EXPIRED' &&
        r.title.trim().toLowerCase() === normTitle &&
        (!normArtist || r.artist.trim().toLowerCase().includes(normArtist))
    );

    if (existing) {
      if (existing.voterUserIds.includes(currentUser.id)) {
        return { success: false, mode: 'BLOCKED' as const, message: 'Tu as déjà voté pour ce titre.' };
      }
      if (getUserActiveRequestsCountInSlot(slotId) >= 3) {
        return { success: false, mode: 'BLOCKED' as const, message: 'Limite atteinte : 3 demandes actives par créneau.' };
      }
      setSongRequests((prev) =>
        prev.map((r) =>
          r.id === existing.id
            ? { ...r, voterUserIds: [...r.voterUserIds, currentUser.id], votesCount: r.votesCount + 1 }
            : r
        )
      );
      return {
        success: true,
        mode: 'VOTED' as const,
        message: 'Titre déjà demandé : ta demande compte comme un vote !'
      };
    }

    if (getUserActiveRequestsCountInSlot(slotId) >= 3) {
      return { success: false, mode: 'BLOCKED' as const, message: 'Limite atteinte : 3 demandes actives max par créneau.' };
    }

    const created: SongRequest = {
      id: `req-${Date.now()}`,
      slotId,
      eventId: slot.eventId,
      title: title.trim(),
      artist: artist.trim() || 'Artiste libre',
      requesterUserId: currentUser.id,
      requesterName: currentUser.pseudo || currentUser.name,
      voterUserIds: [currentUser.id],
      votesCount: 1,
      status: 'SENT',
      createdAt: new Date().toISOString()
    };
    setSongRequests((prev) => [created, ...prev]);
    return { success: true, mode: 'CREATED' as const, message: 'Son envoyé dans la file du DJ !' };
  };

  const voteSongRequest = (requestId: string) => {
    if (!currentUser) {
      setIsAuthModalOpen(true);
      return { success: false, message: 'Connecte-toi pour voter.' };
    }
    const req = songRequests.find((r) => r.id === requestId);
    if (!req) return { success: false, message: 'Demande introuvable.' };
    if (!hasScannedTicketForEvent(req.eventId)) {
      return { success: false, message: 'Billet scanné requis pour voter pendant l’événement.' };
    }
    if (req.voterUserIds.includes(currentUser.id)) {
      return { success: false, message: 'Vote déjà enregistré sur ce titre.' };
    }
    if (getUserActiveRequestsCountInSlot(req.slotId) >= 3) {
      return { success: false, message: 'Limite de 3 demandes actives par créneau atteinte.' };
    }
    setSongRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? { ...r, voterUserIds: [...r.voterUserIds, currentUser.id], votesCount: r.votesCount + 1 }
          : r
      )
    );
    return { success: true, message: 'Vote ajouté !' };
  };

  const djSetRequestStatus = (requestId: string, status: 'ACCEPTED' | 'PLAYED' | 'REFUSED') => {
    const now = new Date();
    const playedAt = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    setSongRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? { ...r, status, playedAt: status === 'PLAYED' ? playedAt : r.playedAt }
          : r
      )
    );
  };

  const djTogglePauseSlot = (slotId: string) => {
    setDjSlots((prev) => prev.map((s) => (s.id === slotId ? { ...s, isPaused: !s.isPaused } : s)));
  };

  const addAnnouncement = (eventId: string, category: EventAnnouncement['category'], message: string) => {
    if (!message.trim()) return;
    const item: EventAnnouncement = {
      id: `ann-${Date.now()}`,
      eventId,
      authorId: currentUser?.id || 'ent-org-1',
      authorName: currentUser?.name || 'Organisateur',
      authorRoleLabel: 'Organisateur',
      category,
      message: message.trim(),
      createdAt: new Date().toISOString(),
      reactionsCount: 1,
      reactedUserIds: currentUser ? [currentUser.id] : []
    };
    setAnnouncements((prev) => [item, ...prev]);
  };

  const reactAnnouncement = (announcementId: string) => {
    const uid = currentUser?.id || 'anon';
    setAnnouncements((prev) =>
      prev.map((a) => {
        if (a.id !== announcementId) return a;
        const already = a.reactedUserIds.includes(uid);
        return {
          ...a,
          reactionsCount: Math.max(0, a.reactionsCount + (already ? -1 : 1)),
          reactedUserIds: already ? a.reactedUserIds.filter((x) => x !== uid) : [...a.reactedUserIds, uid]
        };
      })
    );
  };

  const removeAnnouncement = (announcementId: string) => {
    setAnnouncements((prev) => prev.filter((a) => a.id !== announcementId));
  };

  const reportContent = (
    targetType: ModerationReport['targetType'],
    targetId: string,
    reason: string,
    eventId?: string
  ) => {
    const rep: ModerationReport = {
      id: `rep-${Date.now()}`,
      targetType,
      targetId,
      eventId,
      reason,
      reporterUserId: currentUser?.id || 'anon',
      createdAt: new Date().toISOString(),
      status: 'OPEN'
    };
    setReports((prev) => [rep, ...prev]);
  };

  const blockUser = (userId: string) => {
    if (!currentUser || userId === currentUser.id) return;
    if (currentUser.blockedUserIds.includes(userId)) return;
    setCurrentUser({
      ...currentUser,
      blockedUserIds: [...currentUser.blockedUserIds, userId]
    });
  };

  const createOrganizerEvent = async (params: {
    activityType?: EventActivityType;
    title: string;
    dateLabel: string;
    commune: RadarEvent['commune'];
    venueName: string;
    genres: RadarEvent['genres'];
    description: string;
    imageUrl: string;
    djRequestsEnabled: boolean;
    djName: string;
    slotLabel: string;
    tiers: Omit<TicketTier, 'id' | 'remaining'>[];
  }): Promise<RadarEvent> => {
    if (!currentUser || events.filter((event) => event.ownerUserId === currentUser.id).length >= 3) {
      throw new Error('Chaque compte organisateur peut publier au maximum trois événements.');
    }
    const eventId = `evt-${Date.now()}`;
    const fullTiers: TicketTier[] = params.tiers.map((t, i) => ({
      ...t,
      id: `tier-${eventId}-${i}`,
      remaining: t.quota
    }));
    const minCDF = Math.min(...fullTiers.map((t) => t.priceCDF));
    const minUSD = Math.min(...fullTiers.map((t) => t.priceUSD));

    const localCreated: RadarEvent = {
      id: eventId,
      activityType: params.activityType || 'Événement',
      title: params.title.trim().toUpperCase(),
      dateLabel: params.dateLabel.trim().toUpperCase(),
      dateBucket: 'WEEKEND',
      commune: params.commune,
      venueId: 'ent-venue-1',
      venueName: params.venueName.trim(),
      organizerId: 'ent-org-1',
      organizerName: currentUser?.name || 'Organisateur RADAR FEVER',
      genres: params.genres.length > 0 ? params.genres : ['Afro House'],
      djIds: ['ent-dj-1'],
      imageUrl: params.imageUrl.trim() || INITIAL_EVENTS[0].imageUrl,
      description: params.description.trim() || 'Événement publié sur RADAR FEVER.',
      sectionTag: 'NEW',
      friendsGoingCount: 0,
      friendsGoingNames: [],
      priceFromCDF: minCDF,
      priceFromUSD: minUSD,
      tiers: fullTiers,
      djRequestsEnabled: params.djRequestsEnabled,
      isLiveNow: params.djRequestsEnabled,
      refundPolicy: DEFAULT_REFUND_POLICY,
      ownerUserId: currentUser?.id,
      isActive: true,
      ticketsSold: 0,
      entriesScanned: 0
    };

    let created = localCreated;
    let remoteDjSlot: Partial<DjSlot> | undefined;
    if (!IS_PRESENTATION_MODE) {
      try {
        const response = await apiRequest<{ event: Partial<RadarEvent>; djSlot?: Partial<DjSlot> }>('/radar/events', {
          method: 'POST',
          body: JSON.stringify({
            activityType: params.activityType || 'Événement',
            title: params.title,
            dateLabel: params.dateLabel,
            commune: params.commune,
            venueName: params.venueName,
            genres: params.genres,
            imageUrl: params.imageUrl,
            description: params.description,
            djRequestsEnabled: params.djRequestsEnabled,
            djName: params.djName,
            slotLabel: params.slotLabel,
            tiers: params.tiers
          })
        });
        created = {
          ...localCreated,
          ...response.event,
          dateBucket: response.event.dateBucket || localCreated.dateBucket,
          venueId: response.event.venueId || localCreated.venueId,
          djIds: response.event.djIds || localCreated.djIds,
          imageUrl: response.event.imageUrl || localCreated.imageUrl,
          description: response.event.description || localCreated.description,
          sectionTag: response.event.sectionTag || localCreated.sectionTag,
          friendsGoingNames: response.event.friendsGoingNames || [],
          tiers: response.event.tiers?.map((tier, index) => ({ ...localCreated.tiers[index], ...tier })) || localCreated.tiers
        };
        remoteDjSlot = response.djSlot;
      } catch (error) {
        if (!canUseLocalPreviewFallback(error)) throw error;
      }
    }

    setEvents((prev) => [created, ...prev.filter((event) => event.id !== created.id)]);
    if (params.djRequestsEnabled) {
      const slot: DjSlot = {
        id: remoteDjSlot?.id || `slot-${Date.now()}`,
        eventId: remoteDjSlot?.eventId || created.id,
        djId: remoteDjSlot?.djId || created.djIds[0] || 'ent-dj-1',
        djUserId: remoteDjSlot?.djUserId,
        djName: remoteDjSlot?.djName || params.djName.trim() || 'DJ Résident',
        slotLabel: remoteDjSlot?.slotLabel || params.slotLabel.trim().toUpperCase() || 'CRÉNEAU 23:00 — 01:00',
        isLive: remoteDjSlot?.isLive ?? true,
        isPaused: remoteDjSlot?.isPaused ?? false
      };
      setDjSlots((prev) => [slot, ...prev.filter((item) => item.id !== slot.id)]);
    }
    return created;
  };

  const addOrganizerDj = (eventId: string, name: string, slotLabel: string, djUserId?: string) => {
    if (!currentUser || !events.some((event) => event.id === eventId && event.ownerUserId === currentUser.id)) return;
    const cleanName = name.trim();
    if (!cleanName) return;
    let djEntity = entities.find((entity) => entity.type === 'ARTIST_DJ' && entity.name.trim().toLowerCase() === cleanName.toLowerCase());
    if (!djEntity) {
      djEntity = {
        id: `ent-dj-${Date.now()}`,
        type: 'ARTIST_DJ',
        ownerUserId: djUserId,
        name: cleanName,
        subtitle: 'Artiste RADAR FEVER',
        genres: [],
        bio: '',
        followersCount: 0,
        verified: false
      };
      setEntities((prev) => [djEntity!, ...prev]);
    }
    const slot: DjSlot = {
      id: `slot-${Date.now()}`,
      eventId,
      djId: djEntity.id,
      djUserId,
      djName: cleanName,
      slotLabel: slotLabel.trim().toUpperCase(),
      isLive: true,
      isPaused: false
    };
    setDjSlots((prev) => [slot, ...prev]);
    setEvents((prev) => prev.map((event) => event.id === eventId && !event.djIds.includes(djEntity!.id)
      ? { ...event, djIds: [...event.djIds, djEntity!.id] }
      : event));
  };

  const toggleEventActive = (eventId: string) => {
    setEvents((prev) => prev.map((e) => (e.id === eventId ? { ...e, isActive: !e.isActive } : e)));
  };

  const deleteOrganizerEvent = (eventId: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== eventId));
  };

  return (
    <AppContext.Provider
      value={{
        activeTab,
        setActiveTab,
        selectedEventForDetail,
        setSelectedEventForDetail,
        selectedEventForCheckout,
        setSelectedEventForCheckout,
        selectedEntityProfile,
        setSelectedEntityProfile,
        currentUser,
        isAuthModalOpen,
        setIsAuthModalOpen,
        closeAuthModal,
        authModalMode,
        setAuthModalMode,
        loginUser,
        registerUser,
        presentationProfiles,
        createPresentationProfile,
        resumePresentationProfile,
        logoutUser,
        updateUserProfile,
        toggleUserRole,
        openPublishFlow,
        events,
        searchQuery,
        setSearchQuery,
        communeFilter,
        setCommuneFilter,
        genreFilter,
        setGenreFilter,
        dateFilter,
        setDateFilter,
        activityTypeFilter,
        setActivityTypeFilter,
        entities,
        followedEntityIds,
        toggleFollowEntity,
        likedEventIds,
        toggleLikeEvent,
        announcements,
        addAnnouncement,
        reactAnnouncement,
        removeAnnouncement,
        reports,
        reportContent,
        blockUser,
        tickets,
        buyTickets,
        transferTicket,
        scanGateTicket,
        verifyTicketByCode,
        hasScannedTicketForEvent,
        djSlots,
        songRequests,
        submitOrVoteSongRequest,
        voteSongRequest,
        djSetRequestStatus,
        djTogglePauseSlot,
        getUserActiveRequestsCountInSlot,
        isPublishModalOpen,
        setIsPublishModalOpen,
        createOrganizerEvent,
        addOrganizerDj,
        toggleEventActive,
        deleteOrganizerEvent
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = (): AppContextType => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp doit être utilisé dans un AppProvider');
  return ctx;
};
