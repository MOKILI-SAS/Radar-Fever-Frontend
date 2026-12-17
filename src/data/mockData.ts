import {
  RadarEvent,
  FollowableEntity,
  DjSlot,
  SongRequest,
  EventAnnouncement,
  RadarTicket,
  UserAccount
} from '../types';

export const DEFAULT_REFUND_POLICY =
  "Remboursement uniquement en cas d'annulation ou de report de l'événement.";

export const DEMO_USER: UserAccount = {
  id: 'usr-kinois-1',
  name: 'Monyanyo Mabwa',
  pseudo: '@monyanyo.kin',
  email: 'monyanyo@radarfever.cd',
  phone: '+243 821 821 865',
  countryCode: '+243',
  preferredGenres: ['Afro House', 'Amapiano', 'Ndombolo'],
  showPastEvents: true,
  roles: ['FESTIVALIER', 'ORGANIZER', 'DJ'],
  blockedUserIds: [],
  createdAt: '2026-10-01T18:00:00.000Z'
};

export const INITIAL_ENTITIES: FollowableEntity[] = [
  {
    id: 'ent-org-1',
    type: 'ORGANIZER',
    name: 'Kinshasa After Dark Collective',
    subtitle: 'Collectif & Nuits Électro · Gombe',
    commune: 'Gombe',
    genres: ['Afro House', 'Amapiano', 'Électro'],
    bio: 'Producteurs de soirées afro-électroniques et rooftops à Kinshasa depuis 2023. Scénographie brute, line-ups locaux et internationaux.',
    followersCount: 1840,
    verified: true
  },
  {
    id: 'ent-org-2',
    type: 'ORGANIZER',
    name: 'Fondation Congolicious',
    subtitle: 'Festivals & Culture Urbaine · Kinshasa',
    commune: 'Gombe',
    genres: ['Ndombolo', 'Rumba', 'Afro Trap'],
    bio: 'Organisateur de festivals majeurs à Kinshasa célébrant la musique, la culture urbaine et les talents congolais.',
    followersCount: 4210,
    verified: true
  },
  {
    id: 'ent-dj-1',
    type: 'ARTIST_DJ',
    name: 'DJ Kongo Pulse',
    subtitle: 'DJ Résident · Afro House / Amapiano',
    commune: 'Gombe',
    genres: ['Afro House', 'Amapiano'],
    bio: 'Sets percussifs entre Afro House de Kinshasa, Deep House et Amapiano. Actif sur les créneaux nocturnes.',
    followersCount: 950,
    verified: true
  },
  {
    id: 'ent-dj-2',
    type: 'ARTIST_DJ',
    name: 'Maman Beya',
    subtitle: 'Selecta & DJ · Ndombolo / Rumba / Afro Trap',
    commune: 'Bandalungwa',
    genres: ['Ndombolo', 'Rumba', 'Afro Trap'],
    bio: 'Transitions rapides entre classiques Ndombolo, Rumba et nouveaux sons urbains de Kin.',
    followersCount: 1290,
    verified: true
  },
  {
    id: 'ent-venue-1',
    type: 'VENUE',
    name: 'La Terrasse du Fleuve',
    subtitle: 'Lieu · Boulevard du 30 Juin, Gombe',
    commune: 'Gombe',
    genres: ['Afro House', 'Amapiano', 'Live / Acoustic'],
    bio: 'Espace open-air face au fleuve Congo équipé d’un sound system club et billetterie QR rapide.',
    followersCount: 2340,
    verified: true
  },
  {
    id: 'ent-fest-1',
    type: 'FESTIVAL',
    name: 'Congo Fever Festival',
    subtitle: 'Festival 3 Jours · Athénée de la Gombe',
    commune: 'Gombe',
    genres: ['Afro House', 'Ndombolo', 'Hip-Hop'],
    bio: 'Trois scènes, 18 artistes et DJs, billetterie officielle et demandes de sons en direct.',
    followersCount: 5120,
    verified: true
  }
];

export const INITIAL_EVENTS: RadarEvent[] = [
  {
    id: 'evt-afro-house',
    activityType: 'Concert',
    title: 'AFRO HOUSE NIGHT',
    dateLabel: 'SAM. 20 DÉC. · 22:00',
    dateBucket: 'TODAY',
    commune: 'Gombe',
    venueId: 'ent-venue-1',
    venueName: 'La Terrasse du Fleuve',
    organizerId: 'ent-org-1',
    organizerName: 'Kinshasa After Dark Collective',
    genres: ['Afro House', 'Amapiano'],
    djIds: ['ent-dj-1', 'ent-dj-2'],
    imageUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1000&q=80',
    description: 'Billets disponibles jusqu’à 22:00. Présente ton QR à l’entrée, puis propose tes sons au DJ pendant la soirée.',
    sectionTag: 'WEEKEND',
    isAlmostSoldOut: true,
    friendsGoingCount: 3,
    friendsGoingNames: ['Joel K.', 'Sarah M.', 'Tresor B.'],
    priceFromCDF: 15000,
    priceFromUSD: 5,
    djRequestsEnabled: true,
    isLiveNow: true,
    refundPolicy: DEFAULT_REFUND_POLICY,
    ownerUserId: 'usr-kinois-1',
    isActive: true,
    ticketsSold: 382,
    entriesScanned: 194,
    tiers: [
      {
        id: 'tier-ah-early',
        name: 'Early bird',
        description: 'Entrée avant 23:00. Accès piste principale.',
        priceCDF: 15000,
        priceUSD: 5,
        quota: 150,
        remaining: 12,
        endsAtLabel: 'Jusqu’à 22:00'
      },
      {
        id: 'tier-ah-std',
        name: 'Standard',
        description: 'Entrée toute la nuit. QR nominatif.',
        priceCDF: 25000,
        priceUSD: 9,
        quota: 250,
        remaining: 84,
        endsAtLabel: 'Jusqu’à 02:00'
      },
      {
        id: 'tier-ah-vip',
        name: 'VIP',
        description: 'Accès mezzanine cabine DJ & coupe-file.',
        priceCDF: 80000,
        priceUSD: 28,
        quota: 60,
        remaining: 15,
        endsAtLabel: 'Quantité limitée'
      }
    ]
  },
  {
    id: 'evt-ndombolo-bandal',
    activityType: 'Concert',
    title: 'BANDAL BOUGE · LIVE & DJ SET',
    dateLabel: 'VEN. 19 DÉC. · 20:30',
    dateBucket: 'WEEKEND',
    commune: 'Bandalungwa',
    venueId: 'ent-venue-1',
    venueName: 'Espace Inga Open Air',
    organizerId: 'ent-org-2',
    organizerName: 'Fondation Congolicious',
    genres: ['Ndombolo', 'Rumba', 'Afro Trap'],
    djIds: ['ent-dj-2'],
    imageUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1000&q=80',
    description: 'Soirée 100% ambiance kinoise à Bandal. Live band à 21:00 puis DJ set avec demandes en direct.',
    sectionTag: 'POPULAR',
    isAlmostSoldOut: false,
    friendsGoingCount: 5,
    friendsGoingNames: ['Christelle L.', 'Patrick N.', 'Grace K.', 'Junior T.', 'Cedric M.'],
    priceFromCDF: 10000,
    priceFromUSD: 4,
    djRequestsEnabled: true,
    isLiveNow: true,
    refundPolicy: DEFAULT_REFUND_POLICY,
    isActive: true,
    ticketsSold: 410,
    entriesScanned: 120,
    tiers: [
      {
        id: 'tier-bd-std',
        name: 'Standard',
        description: 'Accès fosse & piste Bandal.',
        priceCDF: 10000,
        priceUSD: 4,
        quota: 500,
        remaining: 140,
        endsAtLabel: 'Jusqu’au 19 déc. 22:00'
      },
      {
        id: 'tier-bd-vip',
        name: 'VIP Carré Or',
        description: 'Table haute proche scène.',
        priceCDF: 45000,
        priceUSD: 16,
        quota: 80,
        remaining: 22,
        endsAtLabel: 'Jusqu’au 19 déc. 22:00'
      }
    ]
  },
  {
    id: 'evt-kin-after-dark',
    activityType: 'Événement',
    title: 'KINSHASA AFTER DARK',
    dateLabel: 'DIM. 21 DÉC. · 18:00',
    dateBucket: 'WEEKEND',
    commune: 'Ngaliema',
    venueId: 'ent-venue-1',
    venueName: 'Rooftop Mont-Fleury',
    organizerId: 'ent-org-1',
    organizerName: 'Kinshasa After Dark Collective',
    genres: ['Électro', 'Afro House', 'Hip-Hop'],
    djIds: ['ent-dj-1'],
    imageUrl: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1000&q=80',
    description: 'Sunset session sur les hauteurs de Ngaliema. Vue panoramique, sonorités électroniques et line-up secret.',
    sectionTag: 'NEW',
    isAlmostSoldOut: true,
    friendsGoingCount: 2,
    friendsGoingNames: ['Doudou M.', 'Aline K.'],
    priceFromCDF: 20000,
    priceFromUSD: 7,
    djRequestsEnabled: true,
    isLiveNow: false,
    refundPolicy: DEFAULT_REFUND_POLICY,
    ownerUserId: 'usr-kinois-1',
    isActive: true,
    ticketsSold: 195,
    entriesScanned: 0,
    tiers: [
      {
        id: 'tier-kd-early',
        name: 'Early bird',
        description: 'Entrée sunset avant 19:30.',
        priceCDF: 20000,
        priceUSD: 7,
        quota: 100,
        remaining: 6,
        endsAtLabel: 'Jusqu’à 19:30'
      },
      {
        id: 'tier-kd-std',
        name: 'Standard',
        description: 'Entrée soirée complète.',
        priceCDF: 35000,
        priceUSD: 12,
        quota: 150,
        remaining: 48,
        endsAtLabel: 'Jusqu’au 21 déc.'
      }
    ]
  },
  {
    id: 'evt-congo-fever-fest',
    activityType: 'Festival',
    title: 'CONGO FEVER FESTIVAL · ÉDITION 6',
    dateLabel: '26 — 28 DÉC. · 14:00',
    dateBucket: 'THIS_WEEK',
    commune: 'Gombe',
    venueId: 'ent-fest-1',
    venueName: 'Athénée de la Gombe',
    organizerId: 'ent-org-2',
    organizerName: 'Fondation Congolicious',
    genres: ['Ndombolo', 'Afro House', 'Hip-Hop', 'Live / Acoustic'],
    djIds: ['ent-dj-1', 'ent-dj-2'],
    imageUrl: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1000&q=80',
    description: '3 jours de concerts, DJ sets et culture urbaine au cœur de Gombe. Pass 3 jours ou billet jour unique.',
    sectionTag: 'FESTIVAL',
    isAlmostSoldOut: false,
    friendsGoingCount: 8,
    friendsGoingNames: ['Joel K.', 'Sarah M.', 'Tresor B.', 'Aline K.', 'Marc N.'],
    priceFromCDF: 25000,
    priceFromUSD: 9,
    djRequestsEnabled: true,
    isLiveNow: false,
    refundPolicy: DEFAULT_REFUND_POLICY,
    isActive: true,
    ticketsSold: 1240,
    entriesScanned: 0,
    tiers: [
      {
        id: 'tier-fest-j1',
        name: 'Pass Jour 1',
        description: 'Accès complet journée d’ouverture.',
        priceCDF: 25000,
        priceUSD: 9,
        quota: 800,
        remaining: 290,
        endsAtLabel: '26 déc. 23:00',
        dayLabel: 'Jour 1 · Ven 26 déc.'
      },
      {
        id: 'tier-fest-3j',
        name: 'Pass 3 Jours Intégral',
        description: 'Toutes les scènes pendant 3 jours.',
        priceCDF: 65000,
        priceUSD: 23,
        quota: 1000,
        remaining: 310,
        endsAtLabel: 'Jusqu’au 26 déc.',
        dayLabel: '3 Jours complets'
      },
      {
        id: 'tier-fest-vip',
        name: 'Pass VIP Backstage',
        description: 'Zone artistes & lounge panoramique.',
        priceCDF: 140000,
        priceUSD: 49,
        quota: 150,
        remaining: 34,
        endsAtLabel: 'Quantité limitée',
        dayLabel: '3 Jours VIP'
      }
    ]
  },
  {
    id: 'evt-kalamu-session',
    activityType: 'Concert',
    title: 'ACOUSTIC & RUMBA SOUS LES ÉTOILES',
    dateLabel: 'JEU. 25 DÉC. · 19:00',
    dateBucket: 'THIS_WEEK',
    commune: 'Kalamu',
    venueId: 'ent-venue-1',
    venueName: 'Cour Matonge Culture',
    organizerId: 'ent-org-2',
    organizerName: 'Fondation Congolicious',
    genres: ['Rumba', 'Live / Acoustic'],
    djIds: ['ent-dj-2'],
    imageUrl: 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1000&q=80',
    description: 'Guitare sèche, voix soul et sélection vinyle Rumba dans l’âme historique de Kalamu.',
    sectionTag: 'NEW',
    isAlmostSoldOut: false,
    friendsGoingCount: 1,
    friendsGoingNames: ['Grace K.'],
    priceFromCDF: 12000,
    priceFromUSD: 4,
    djRequestsEnabled: false,
    isLiveNow: false,
    refundPolicy: DEFAULT_REFUND_POLICY,
    isActive: true,
    ticketsSold: 92,
    entriesScanned: 0,
    tiers: [
      {
        id: 'tier-kl-std',
        name: 'Standard',
        description: 'Placement libre assis / debout.',
        priceCDF: 12000,
        priceUSD: 4,
        quota: 200,
        remaining: 108,
        endsAtLabel: 'Jusqu’au 25 déc.'
      }
    ]
  }
];

export const INITIAL_DJ_SLOTS: DjSlot[] = [
  {
    id: 'slot-afro-1',
    eventId: 'evt-afro-house',
    djId: 'ent-dj-1',
    djName: 'DJ Kongo Pulse',
    slotLabel: 'CRÉNEAU 23:00 — 01:00',
    isLive: true,
    isPaused: false
  },
  {
    id: 'slot-bandal-1',
    eventId: 'evt-ndombolo-bandal',
    djId: 'ent-dj-2',
    djName: 'Maman Beya',
    slotLabel: 'CRÉNEAU 22:00 — 00:30',
    isLive: true,
    isPaused: false
  }
];

export const INITIAL_SONG_REQUESTS: SongRequest[] = [
  {
    id: 'req-1',
    slotId: 'slot-afro-1',
    eventId: 'evt-afro-house',
    title: 'Kinshasa Bounce (Afro Mix)',
    artist: 'Innoss’B & DJ Kongo Pulse',
    requesterUserId: 'usr-demo-a',
    requesterName: 'Joel K.',
    voterUserIds: Array.from({ length: 42 }, (_, i) => `u-${i}`),
    votesCount: 42,
    status: 'PLAYED',
    createdAt: '2026-12-16T22:55:00.000Z',
    playedAt: '23:14'
  },
  {
    id: 'req-2',
    slotId: 'slot-afro-1',
    eventId: 'evt-afro-house',
    title: 'Gombe Nights',
    artist: 'gaz mawete · Remix',
    requesterUserId: 'usr-demo-b',
    requesterName: 'Sarah M.',
    voterUserIds: Array.from({ length: 31 }, (_, i) => `v-${i}`),
    votesCount: 31,
    status: 'ACCEPTED',
    createdAt: '2026-12-16T23:04:00.000Z'
  },
  {
    id: 'req-3',
    slotId: 'slot-afro-1',
    eventId: 'evt-afro-house',
    title: 'Amapiano Moto',
    artist: 'Kabza De Small & Fally Ipupa',
    requesterUserId: 'usr-demo-c',
    requesterName: 'Tresor B.',
    voterUserIds: Array.from({ length: 12 }, (_, i) => `w-${i}`),
    votesCount: 12,
    status: 'SENT',
    createdAt: '2026-12-16T23:18:00.000Z'
  }
];

export const INITIAL_ANNOUNCEMENTS: EventAnnouncement[] = [
  {
    id: 'ann-1',
    eventId: 'evt-afro-house',
    authorId: 'ent-org-1',
    authorName: 'Kinshasa After Dark Collective',
    authorRoleLabel: 'Organisateur',
    category: 'HORAIRES',
    message: 'Ouverture des portes à 21:30. DJ Kongo Pulse prend la cabine à 23:00. Prépare ton QR à l’entrée pour débloquer les demandes au DJ.',
    createdAt: '2026-12-16T19:00:00.000Z',
    reactionsCount: 28,
    reactedUserIds: []
  },
  {
    id: 'ann-2',
    eventId: 'evt-afro-house',
    authorId: 'ent-org-1',
    authorName: 'Kinshasa After Dark Collective',
    authorRoleLabel: 'Organisateur',
    category: 'LINE-UP',
    message: 'Derniers billets Early Bird bientôt épuisés. Le carré VIP inclut un accès direct à la terrasse fleuve.',
    createdAt: '2026-12-16T20:15:00.000Z',
    reactionsCount: 14,
    reactedUserIds: []
  }
];

export const INITIAL_TICKETS: RadarTicket[] = [
  {
    ticketId: 'TCK-RF-8421',
    eventId: 'evt-afro-house',
    eventTitle: 'AFRO HOUSE NIGHT',
    eventDateLabel: 'SAM. 20 DÉC. · 22:00',
    eventCommune: 'Gombe',
    venueName: 'La Terrasse du Fleuve',
    tierId: 'tier-ah-early',
    tierName: 'Early bird',
    holderName: 'Monyanyo Mabwa',
    holderPhone: '+243 821 821 865',
    holderEmail: 'monyanyo@radarfever.cd',
    pricePaidCDF: 15000,
    pricePaidUSD: 5,
    qrToken: 'RF-AFRO-8421',
    status: 'SCANNED_ENTERED',
    purchasedAt: '2026-12-15T14:20:00.000Z',
    scannedAt: '2026-12-16T22:10:00.000Z'
  }
];

// Catalogue musical de suggestion rapide pour le module Demandes au DJ
export const DJ_TRACK_CATALOG: { title: string; artist: string; genre: string }[] = [
  { title: 'Kinshasa Bounce (Afro Mix)', artist: 'Innoss’B & DJ Kongo Pulse', genre: 'Afro House' },
  { title: 'Gombe Nights', artist: 'Gaz Mawete · Remix', genre: 'Afro Trap' },
  { title: 'Amapiano Moto', artist: 'Kabza De Small & Fally Ipupa', genre: 'Amapiano' },
  { title: 'Mayi Ya Sika', artist: 'Fally Ipupa', genre: 'Rumba' },
  { title: 'Tshwala Bam', artist: 'TitoM & Yuppe', genre: 'Amapiano' },
  { title: 'Mabina Ya Bandal', artist: 'Maman Beya', genre: 'Ndombolo' },
  { title: 'Congo Pulse 243', artist: 'DJ Kongo Pulse', genre: 'Électro' },
  { title: 'Mboka Elengi', artist: 'Ferré Gola', genre: 'Rumba' }
];
