// Types officiels RADAR FEVER (Brief Developpeurs v1.0)

// Roles cumulatifs sur un meme compte utilisateur
export type RadarRole = 'FESTIVALIER' | 'ORGANIZER' | 'DJ' | 'STANDIER' | 'ADMIN';

// Navigation principale (Barre du bas : Radar, Rechercher, Billets, Compte + vues dediees)
export type AppTab =
  | 'RADAR'
  | 'SEARCH'
  | 'TICKETS'
  | 'ACCOUNT'
  | 'ORGANIZER'
  | 'DJ_BOOTH'
  | 'ABOUT';

// Communes de Kinshasa pour les filtres du Radar
export type KinshasaCommune =
  | 'Toutes les communes'
  | 'Gombe'
  | 'Ngaliema'
  | 'Bandalungwa'
  | 'Kalamu'
  | 'Limete'
  | 'Kintambo'
  | 'Lingwala';

// Genres musicaux pour les filtres & profils
export type MusicGenre =
  | 'Tous les genres'
  | 'Afro House'
  | 'Ndombolo'
  | 'Amapiano'
  | 'Afro Trap'
  | 'Rumba'
  | 'Hip-Hop'
  | 'Électro'
  | 'Live / Acoustic';

export type DateFilter = 'ALL' | 'TODAY' | 'WEEKEND' | 'THIS_WEEK';

export type EventActivityType =
  | 'Événement'
  | 'Soirée'
  | 'Donation'
  | 'Concert'
  | 'Festival'
  | 'Conférence'
  | 'É-vote';

export type ActivityTypeFilter = 'Tous' | EventActivityType;

export interface UserAccount {
  id: string;
  name: string;
  pseudo: string;
  email: string;
  phone: string;
  countryCode: string;
  avatarUrl?: string;
  preferredGenres: MusicGenre[];
  showPastEvents: boolean;
  roles: RadarRole[];
  blockedUserIds: string[];
  createdAt: string;
}

export interface FollowableEntity {
  id: string;
  type: 'ARTIST_DJ' | 'ORGANIZER' | 'VENUE' | 'FESTIVAL';
  ownerUserId?: string;
  name: string;
  subtitle: string;
  commune?: string;
  genres: string[];
  avatarUrl?: string;
  coverUrl?: string;
  bio: string;
  followersCount: number;
  verified: boolean;
  instagram?: string;
}

export interface TicketTier {
  id: string;
  name: string;
  description: string;
  priceCDF: number;
  priceUSD: number;
  quota: number;
  remaining: number;
  endsAtLabel: string;
  dayLabel?: string;
}

export interface RadarEvent {
  id: string;
  activityType?: EventActivityType;
  title: string;
  dateLabel: string; // Ex: SAM. 20 DÉC. · 22:00
  dateBucket: 'TODAY' | 'WEEKEND' | 'THIS_WEEK';
  commune: Exclude<KinshasaCommune, 'Toutes les communes'>;
  venueId: string;
  venueName: string;
  organizerId: string;
  organizerName: string;
  genres: Exclude<MusicGenre, 'Tous les genres'>[];
  djIds: string[];
  imageUrl: string;
  description: string;
  sectionTag: 'WEEKEND' | 'POPULAR' | 'NEW' | 'FESTIVAL';
  isAlmostSoldOut?: boolean;
  friendsGoingCount: number;
  friendsGoingNames: string[];
  priceFromCDF: number;
  priceFromUSD: number;
  tiers: TicketTier[];
  djRequestsEnabled: boolean;
  isLiveNow?: boolean;
  refundPolicy: string;
  ownerUserId?: string;
  isActive: boolean;
  ticketsSold: number;
  entriesScanned: number;
}

export interface RadarTicket {
  ticketId: string;
  eventId: string;
  eventTitle: string;
  eventDateLabel: string;
  eventCommune: string;
  venueName: string;
  tierId: string;
  tierName: string;
  holderName: string;
  holderPhone: string;
  holderEmail: string;
  pricePaidCDF: number;
  pricePaidUSD: number;
  qrToken: string;
  status: 'VALID' | 'SCANNED_ENTERED' | 'TRANSFERRED' | 'CANCELLED';
  purchasedAt: string;
  scannedAt?: string;
  transferredToName?: string;
}

// Demandes de chansons au DJ (Partie 03)
export type SongRequestStatus = 'SENT' | 'ACCEPTED' | 'PLAYED' | 'REFUSED' | 'EXPIRED';

export interface DjSlot {
  id: string;
  eventId: string;
  djId: string;
  djUserId?: string;
  djName: string;
  slotLabel: string; // Ex: CRÉNEAU 23:00 — 01:00
  isLive: boolean;
  isPaused: boolean;
}

export interface SongRequest {
  id: string;
  slotId: string;
  eventId: string;
  title: string;
  artist: string;
  requesterUserId: string;
  requesterName: string;
  voterUserIds: string[];
  votesCount: number;
  status: SongRequestStatus;
  createdAt: string;
  playedAt?: string;
}

// Espace communaute par evenement (Partie 04)
export interface EventAnnouncement {
  id: string;
  eventId: string;
  authorId: string;
  authorName: string;
  authorRoleLabel: string;
  category: 'HORAIRES' | 'LINE-UP' | 'INFO' | 'PHOTO';
  message: string;
  createdAt: string;
  reactionsCount: number;
  reactedUserIds: string[];
}

export interface ModerationReport {
  id: string;
  targetType: 'ANNOUNCEMENT' | 'SONG_REQUEST' | 'USER';
  targetId: string;
  eventId?: string;
  reason: string;
  reporterUserId: string;
  createdAt: string;
  status: 'OPEN' | 'RESOLVED';
}
