import React, { useEffect, useState } from 'react';
import {
  CalendarDays,
  Check,
  Disc3,
  Eye,
  EyeOff,
  House,
  LayoutDashboard,
  LogOut,
  Shield,
  SlidersHorizontal,
  Store,
  Ticket,
  UserRound,
  WalletCards,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MusicGenre, RadarRole } from '../../types';
import { TicketsView } from '../ticketing/TicketsView';
import { OrganizerView } from '../organizer/OrganizerView';
import { DjBoothView } from '../dj/DjBoothView';
import { FestivalierSpace } from './FestivalierSpace';
import { StandierView } from './StandierView';
import { formatCDF, getWalletBalance, readBusinessStore } from '../../utils/dashboardStore';
import { cashlessAvailable } from '../../utils/productFeatures';

type DashboardSection = 'OVERVIEW' | 'FESTIVALIER' | 'TICKETS' | 'ORGANIZER' | 'DJ' | 'STANDIER' | 'PROFILE';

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

const ROLE_LABELS: Record<RadarRole, string> = {
  FESTIVALIER: 'Festivalier',
  ORGANIZER: 'Organisateur',
  DJ: 'DJ / Artiste',
  STANDIER: 'Standier',
  ADMIN: 'Administration'
};

export const AccountView: React.FC = () => {
  const {
    activeTab,
    currentUser,
    setActiveTab,
    setIsAuthModalOpen,
    setAuthModalMode,
    logoutUser,
    events,
    tickets,
    djSlots,
    entities
  } = useApp();
  const [section, setSection] = useState<DashboardSection>('OVERVIEW');

  useEffect(() => {
    if (activeTab === 'TICKETS') setSection('TICKETS');
    else if (activeTab === 'ORGANIZER') setSection('ORGANIZER');
    else if (activeTab === 'DJ_BOOTH') setSection('DJ');
    else if (activeTab === 'ACCOUNT') setSection('OVERVIEW');
  }, [activeTab]);

  useEffect(() => {
    if (section === 'ORGANIZER' && !currentUser?.roles.includes('ORGANIZER')) setSection('OVERVIEW');
    if (section === 'DJ' && !currentUser?.roles.includes('DJ')) setSection('OVERVIEW');
    if (section === 'STANDIER' && !currentUser?.roles.includes('STANDIER')) setSection('OVERVIEW');
    if (section === 'FESTIVALIER' && !currentUser?.roles.includes('FESTIVALIER')) setSection('OVERVIEW');
  }, [section, currentUser?.roles]);

  if (!currentUser) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center space-y-4">
        <div className="bg-[#1A1A1A] border border-[#2B2B2B] rounded-3xl p-8 space-y-4">
          <h1 className="rf-h1 text-white">Connecte-toi à RADAR FEVER</h1>
          <p className="text-sm text-[#A3A3A3]">
            Retrouve tes billets QR, tes abonnements et les espaces liés à ton profil.
          </p>
          <button
            type="button"
            onClick={() => {
              setAuthModalMode('LOGIN');
              setIsAuthModalOpen(true);
            }}
            className="btn-rf-primary w-full"
          >
            Connexion / Créer un compte
          </button>
        </div>
      </div>
    );
  }

  const hasRole = (role: RadarRole) => currentUser.roles.includes(role);
  const localBusinessStore = readBusinessStore();
  const walletBalance = getWalletBalance(localBusinessStore, currentUser.id);
  const myTickets = tickets.filter((ticket) =>
    ticket.holderEmail.toLowerCase() === currentUser.email.toLowerCase() ||
    (currentUser.phone && ticket.holderPhone.replace(/\s/g, '') === currentUser.phone.replace(/\s/g, ''))
  );
  const myEvents = events.filter((event) => event.ownerUserId === currentUser.id);
  const myDjEntityIds = entities
    .filter((entity) => entity.type === 'ARTIST_DJ' && entity.ownerUserId === currentUser.id)
    .map((entity) => entity.id);
  const myDjSlots = djSlots.filter((slot) =>
    slot.djUserId === currentUser.id || myDjEntityIds.includes(slot.djId) ||
    slot.djName.trim().toLowerCase() === currentUser.name.trim().toLowerCase()
  );
  const activeTicketsCount = myTickets.filter(
    (ticket) => ticket.status === 'VALID' || ticket.status === 'SCANNED_ENTERED'
  ).length;
  const roleText = currentUser.roles.map((role) => ROLE_LABELS[role]).join(' · ');

  const sections: Array<{ id: DashboardSection; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { id: 'OVERVIEW', label: 'Vue d’ensemble', icon: LayoutDashboard },
    ...(hasRole('FESTIVALIER') ? [{ id: 'FESTIVALIER' as const, label: cashlessAvailable() ? 'Portefeuille & échanges' : 'Demandes & feedbacks', icon: WalletCards }] : []),
    { id: 'TICKETS', label: 'Mes Billets & Pass', icon: Ticket, badge: activeTicketsCount },
    ...(hasRole('ORGANIZER') ? [{ id: 'ORGANIZER' as const, label: 'Espace Organisateur', icon: CalendarDays }] : []),
    ...(hasRole('DJ') ? [{ id: 'DJ' as const, label: 'Écran DJ', icon: Disc3 }] : []),
    ...(hasRole('STANDIER') && cashlessAvailable() ? [{ id: 'STANDIER' as const, label: 'Espace Standier', icon: Store }] : []),
    { id: 'PROFILE', label: 'Paramètres du Profil', icon: SlidersHorizontal }
  ];

  const goToSection = (next: DashboardSection) => {
    if (next === 'DJ') { setActiveTab('DJ_BOOTH'); return; }
    setSection(next);
    if (activeTab !== 'ACCOUNT' && activeTab !== 'TICKETS' && activeTab !== 'ORGANIZER' && activeTab !== 'DJ_BOOTH') {
      setActiveTab('ACCOUNT');
    }
  };

  const renderSidebarNavigation = (mobile = false) => (
    <nav
      aria-label={mobile ? 'Navigation du tableau de bord mobile' : 'Navigation du tableau de bord'}
      className={mobile ? 'flex gap-2 overflow-x-auto no-scrollbar' : 'space-y-1'}
    >
      {sections.map((item, index) => {
        const Icon = item.icon;
        const selected = section === item.id;
        return (
          <React.Fragment key={item.id}>
            {!mobile && index === 2 && sections.length > 3 && (
              <div className="px-3 pt-5 pb-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#A3A3A3]">Espaces Professionnels</div>
            )}
            {!mobile && item.id === 'PROFILE' && (
              <div className="px-3 pt-5 pb-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#A3A3A3]">Compte &amp; Sécurité</div>
            )}
            <button
              type="button"
              aria-current={selected ? 'page' : undefined}
              onClick={() => goToSection(item.id)}
              className={`flex shrink-0 items-center gap-2.5 rounded-xl text-left text-xs font-semibold transition-colors ${
                mobile ? 'px-3.5 py-2.5' : 'w-full px-3.5 py-3'
              } ${
                selected
                  ? 'bg-[#FF2E4D] text-[#0A0A0A]'
                  : 'text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="whitespace-nowrap">{item.label}</span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className={`ml-auto rounded-full px-2 py-0.5 text-[10px] tnum ${selected ? 'bg-[#0A0A0A] text-white' : 'bg-[#2B2B2B] text-white'}`}>
                  {item.badge}
                </span>
              )}
            </button>
          </React.Fragment>
        );
      })}
    </nav>
  );

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-8 py-5 sm:py-7">
      <div className="grid grid-cols-1 lg:grid-cols-[255px_minmax(0,1fr)] gap-5 lg:gap-7">
        <aside className="hidden lg:flex flex-col min-h-[calc(100vh-7rem)] rounded-3xl border border-[#2B2B2B] bg-[#111111] p-4">
          <button
            type="button"
            onClick={() => setActiveTab('RADAR')}
            className="text-left px-3 py-2 text-xs text-[#A3A3A3] hover:text-white"
          >
            ← Retour au Radar
          </button>

          <div className="mt-3 mb-6 rounded-2xl border border-[#2B2B2B] bg-[#0A0A0A] p-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full bg-[#FF2E4D] text-[#0A0A0A] font-heading font-bold text-lg flex items-center justify-center">
                {currentUser.avatarUrl ? (
                  <img src={currentUser.avatarUrl} alt={currentUser.name} className="w-full h-full object-cover" />
                ) : currentUser.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white truncate">{currentUser.name}</div>
                <div className="text-[11px] text-[#A3A3A3] truncate">{currentUser.pseudo}</div>
              </div>
            </div>
            <div className="mt-4 border-t border-[#2B2B2B] pt-3">
              <div className="text-[10px] uppercase tracking-wide text-[#A3A3A3]">Profil actif</div>
              <div className="mt-1 text-xs text-white">{roleText}</div>
            </div>
          </div>

          <div className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#A3A3A3]">
            Espace Personnel
          </div>
          {renderSidebarNavigation()}

          <button
            type="button"
            onClick={logoutUser}
            className="mt-auto inline-flex items-center gap-2 rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-4 py-3 text-xs font-semibold text-[#A3A3A3] hover:border-[#FF2E4D] hover:text-white"
          >
            <LogOut className="h-4 w-4 text-[#FF2E4D]" />
            Déconnexion
          </button>
        </aside>

        <div className="min-w-0 space-y-4">
          <div className="lg:hidden rounded-2xl border border-[#2B2B2B] bg-[#111111] p-3">
            <div className="mb-3 flex items-center justify-between gap-3 px-1">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full bg-[#FF2E4D] text-[#0A0A0A] font-heading font-bold flex items-center justify-center">
                  {currentUser.avatarUrl ? (
                    <img src={currentUser.avatarUrl} alt={currentUser.name} className="w-full h-full object-cover" />
                  ) : currentUser.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">{currentUser.name}</div>
                  <div className="text-[10px] text-[#A3A3A3] truncate">{roleText}</div>
                </div>
              </div>
              <button type="button" onClick={logoutUser} aria-label="Déconnexion" className="p-2 text-[#A3A3A3] hover:text-white">
                <LogOut className="h-4 w-4" />
              </button>
            </div>
            {renderSidebarNavigation(true)}
          </div>

          {section === 'OVERVIEW' && (
            <DashboardOverview
              userName={currentUser.name}
              roleText={roleText}
              ticketCount={activeTicketsCount}
              eventCount={myEvents.length}
              eventSales={myEvents.reduce((sum, event) => sum + event.ticketsSold, 0)}
              djSlotCount={myDjSlots.length}
              hasOrganizer={hasRole('ORGANIZER')}
              hasDj={hasRole('DJ')}
              hasFestivalier={hasRole('FESTIVALIER')}
              hasStandier={hasRole('STANDIER')}
              walletBalance={walletBalance}
              standSales={localBusinessStore.products.filter((product) => product.ownerUserId === currentUser.id).reduce((sum, product) => sum + product.grossCDF, 0)}
              onFestivalier={() => goToSection('FESTIVALIER')}
              onStandier={() => goToSection('STANDIER')}
              onTickets={() => goToSection('TICKETS')}
              onOrganizer={() => goToSection('ORGANIZER')}
              onDj={() => goToSection('DJ')}
              onProfile={() => goToSection('PROFILE')}
              onPublicSite={() => setActiveTab('RADAR')}
            />
          )}
          {section === 'TICKETS' && <TicketsView />}
          {section === 'FESTIVALIER' && hasRole('FESTIVALIER') && <FestivalierSpace currentUser={currentUser} events={events} onTickets={() => goToSection('TICKETS')} />}
          {section === 'ORGANIZER' && hasRole('ORGANIZER') && <OrganizerView />}
          {section === 'DJ' && hasRole('DJ') && <DjBoothView />}
          {section === 'STANDIER' && hasRole('STANDIER') && <StandierView currentUser={currentUser} events={events} />}
          {section === 'PROFILE' && <ProfileSettings />}
        </div>
      </div>
    </div>
  );
};

const DashboardOverview: React.FC<{
  userName: string;
  roleText: string;
  ticketCount: number;
  eventCount: number;
  eventSales: number;
  djSlotCount: number;
  hasOrganizer: boolean;
  hasDj: boolean;
  hasFestivalier: boolean;
  hasStandier: boolean;
  walletBalance: number;
  standSales: number;
  onFestivalier: () => void;
  onStandier: () => void;
  onTickets: () => void;
  onOrganizer: () => void;
  onDj: () => void;
  onProfile: () => void;
  onPublicSite: () => void;
}> = ({
  userName,
  roleText,
  ticketCount,
  eventCount,
  eventSales,
  djSlotCount,
  hasOrganizer,
  hasDj,
  hasFestivalier,
  hasStandier,
  walletBalance,
  standSales,
  onFestivalier,
  onStandier,
  onTickets,
  onOrganizer,
  onDj,
  onProfile,
  onPublicSite
}) => {
  const { openPublishFlow } = useApp();
  const stats = [
    { label: 'Mes billets & places', value: ticketCount, detail: 'Billets valides ou déjà scannés', icon: Ticket },
      ...(hasFestivalier && cashlessAvailable() ? [{ label: 'Solde portefeuille', value: formatCDF(walletBalance), detail: 'Disponible dans le portefeuille Radar', icon: WalletCards }] : []),
    ...(hasOrganizer ? [{ label: 'Événements gérés', value: eventCount, detail: `${eventSales} billets vendus`, icon: CalendarDays }] : []),
    ...(hasDj ? [{ label: 'Créneaux DJ liés', value: djSlotCount, detail: 'Créneaux rattachés à ton profil', icon: Disc3 }] : []),
      ...(hasStandier && cashlessAvailable() ? [{ label: 'CA brut stand', value: formatCDF(standSales), detail: 'Ventes des produits associés', icon: Store }] : [])
  ];

  return (
    <div className="space-y-5">
      <section className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-7">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          <div className="min-w-0">
            <p className="text-[11px] font-heading font-semibold uppercase tracking-[0.08em] text-[#FF2E4D]">Tableau de bord RADAR FEVER</p>
            <h1 className="rf-h1 mt-1 text-white">Bienvenue, {userName}.</h1>
            <p className="mt-1 text-sm text-[#A3A3A3]">Retrouve tes billets et les outils liés à ton profil.</p>
            <p className="mt-3 text-xs text-white">{roleText}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={onPublicSite} className="btn-rf-secondary text-xs">
              <House className="h-4 w-4 text-[#FF2E4D]" />
              <span>Site public</span>
            </button>
            {hasOrganizer && (
              <button type="button" onClick={openPublishFlow} className="btn-rf-primary text-xs">
                <CalendarDays className="h-4 w-4" />
                <span>Publier une activité</span>
              </button>
            )}
          </div>
        </div>
      </section>

      <section className={`grid grid-cols-1 sm:grid-cols-2 ${stats.length > 2 ? 'xl:grid-cols-3' : 'xl:grid-cols-2'} gap-3`}>
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="rounded-2xl border border-[#2B2B2B] bg-[#1A1A1A] p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="text-[10px] font-semibold uppercase tracking-[0.07em] text-[#A3A3A3]">{stat.label}</div>
                <Icon className="h-4 w-4 shrink-0 text-[#FF2E4D]" />
              </div>
              <div className="mt-2 rf-h1 text-white tnum">{stat.value}</div>
              <div className="mt-1 text-[11px] text-[#A3A3A3]">{stat.detail}</div>
            </div>
          );
        })}
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.07em] text-[#A3A3A3]">Espace personnel &amp; festivalier</p>
              <h2 className="rf-h2 mt-1 text-white">Mes billets et mes sorties</h2>
              <p className="mt-2 text-xs text-[#A3A3A3]">Retrouve tes billets nominatifs, leurs QR et leurs transferts.</p>
            </div>
            <Ticket className="h-5 w-5 shrink-0 text-[#FF2E4D]" />
          </div>
          <button type="button" onClick={onTickets} className="mt-5 btn-rf-secondary text-xs">
            Mes Billets &amp; Pass
          </button>
        </div>

        {hasOrganizer ? (
          <div className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.07em] text-[#A3A3A3]">Espace organisateur</p>
                <h2 className="rf-h2 mt-1 text-white">Billetterie, stands &amp; échanges</h2>
                <p className="mt-2 text-xs text-[#A3A3A3]">Gère les ventes, les partenaires, les retours et les échanges liés à tes événements.</p>
              </div>
              <CalendarDays className="h-5 w-5 shrink-0 text-[#FF2E4D]" />
            </div>
            <button type="button" onClick={onOrganizer} className="mt-5 btn-rf-secondary text-xs">
              Gérer mes événements
            </button>
          </div>
        ) : hasDj ? (
          <div className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.07em] text-[#A3A3A3]">Espace DJ</p>
                <h2 className="rf-h2 mt-1 text-white">Demandes de chansons en direct</h2>
                <p className="mt-2 text-xs text-[#A3A3A3]">Retrouve la file, les votes et le contrôle du créneau lié à ton profil.</p>
              </div>
              <Disc3 className="h-5 w-5 shrink-0 text-[#FF2E4D]" />
            </div>
            <button type="button" onClick={onDj} className="mt-5 btn-rf-secondary text-xs">
              Ouvrir l’écran DJ
            </button>
          </div>
        ) : (
          <div className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.07em] text-[#A3A3A3]">Communauté RADAR</p>
                <h2 className="rf-h2 mt-1 text-white">DJs, organisateurs &amp; lieux</h2>
                <p className="mt-2 text-xs text-[#A3A3A3]">Découvre les profils suivis depuis le site public et tes préférences.</p>
              </div>
              <UserRound className="h-5 w-5 shrink-0 text-[#FF2E4D]" />
            </div>
            <button type="button" onClick={onProfile} className="mt-5 btn-rf-secondary text-xs">
              Gérer mon profil
            </button>
          </div>
        )}
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {hasFestivalier && !cashlessAvailable() && <div className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5"><h2 className="rf-h2 text-white">Demandes &amp; feedbacks</h2><button type="button" onClick={onFestivalier} className="mt-4 btn-rf-secondary text-xs">Ouvrir mes échanges</button></div>}
        {hasFestivalier && cashlessAvailable() && <div className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6"><p className="text-[10px] uppercase tracking-wide text-[#A3A3A3]">Solde portefeuille</p><h2 className="mt-1 rf-h2 text-white tnum">{formatCDF(walletBalance)}</h2><button type="button" onClick={onFestivalier} className="mt-4 btn-rf-secondary text-xs"><WalletCards className="h-4 w-4 text-[#FF2E4D]" /> Portefeuille &amp; paiement</button></div>}
        {hasStandier && cashlessAvailable() && <div className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6"><p className="text-[10px] uppercase tracking-wide text-[#A3A3A3]">Espace standier</p><h2 className="mt-1 rf-h2 text-white tnum">{formatCDF(standSales)} brut</h2><button type="button" onClick={onStandier} className="mt-4 btn-rf-secondary text-xs"><Store className="h-4 w-4 text-[#FF2E4D]" /> Gérer mon stand</button></div>}
      </section>

      {hasDj && hasOrganizer && (
        <section className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.07em] text-[#A3A3A3]">Espace DJ</p>
            <h2 className="rf-h2 mt-1 text-white">Demandes de chansons en direct</h2>
            <p className="mt-2 text-xs text-[#A3A3A3]">Ouvre les créneaux DJ rattachés à ton profil.</p>
          </div>
          <button type="button" onClick={onDj} className="btn-rf-secondary text-xs self-start sm:self-auto">
            Ouvrir l’écran DJ
          </button>
        </section>
      )}

    </div>
  );
};

const ProfileSettings: React.FC = () => {
  const {
    currentUser,
    setActiveTab,
    logoutUser,
    updateUserProfile,
    toggleUserRole,
    entities,
    followedEntityIds,
    toggleFollowEntity,
    tickets
  } = useApp();
  const [pseudo, setPseudo] = useState(currentUser?.pseudo || '');
  const [name, setName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [avatarUrl, setAvatarUrl] = useState(currentUser?.avatarUrl || '');
  const [avatarError, setAvatarError] = useState('');
  const [saved, setSaved] = useState(false);

  if (!currentUser) return null;

  const togglePreferredGenre = (genre: Exclude<MusicGenre, 'Tous les genres'>) => {
    const exists = currentUser.preferredGenres.includes(genre);
    const next = exists
      ? currentUser.preferredGenres.filter((item) => item !== genre)
      : [...currentUser.preferredGenres, genre];
    updateUserProfile({ preferredGenres: next });
  };

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    updateUserProfile({ name: name.trim(), pseudo: pseudo.trim(), phone: phone.trim(), email: email.trim(), avatarUrl: avatarUrl.trim() || undefined });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  };

  const handleAvatarUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setAvatarError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      setAvatarUrl(reader.result);
      updateUserProfile({ avatarUrl: reader.result });
    };
    reader.onerror = () => setAvatarError('Impossible de lire cette image. Choisis un autre fichier.');
    reader.readAsDataURL(file);
  };

  const followedEntities = entities.filter((entity) => followedEntityIds.includes(entity.id));
  const personalTicketCount = tickets.filter((ticket) =>
    ticket.holderEmail.toLowerCase() === currentUser.email.toLowerCase() ||
    Boolean(currentUser.phone && ticket.holderPhone.replace(/\s/g, '') === currentUser.phone.replace(/\s/g, ''))
  ).length;
  const roleOptions: Array<{ id: RadarRole; label: string }> = [
    { id: 'FESTIVALIER', label: 'Festivalier' },
    { id: 'ORGANIZER', label: 'Organisateur' },
    { id: 'DJ', label: 'DJ / Artiste' },
    { id: 'STANDIER', label: 'Standier' }
  ];

  return (
    <div className="space-y-5">
      <section className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-14 h-14 rounded-2xl bg-[#FF2E4D] text-[#0A0A0A] font-heading font-bold text-xl flex items-center justify-center overflow-hidden shrink-0">
            {currentUser.avatarUrl ? <img src={currentUser.avatarUrl} alt={currentUser.name} className="w-full h-full object-cover" /> : currentUser.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h1 className="rf-h1 text-white truncate">{currentUser.name}</h1>
            <p className="text-xs text-[#A3A3A3] truncate">{currentUser.pseudo} · {currentUser.email}</p>
            <label className="mt-2 inline-block cursor-pointer text-[11px] font-semibold text-[#FF2E4D] hover:underline">
              Changer la photo de profil
              <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
            </label>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setActiveTab('RADAR')} className="btn-rf-secondary text-xs">
            <House className="h-3.5 w-3.5 text-[#FF2E4D]" /> Site public
          </button>
          <button type="button" onClick={logoutUser} className="btn-rf-secondary text-xs">
            <LogOut className="h-3.5 w-3.5 text-[#FF2E4D]" /> Déconnexion
          </button>
        </div>
      </section>

      <section className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="rf-h2 text-white">Profil d’inscription</h2>
          <p className="mt-1 text-xs text-[#A3A3A3]">Les espaces professionnels s’affichent selon les rôles actifs.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {roleOptions.map((role) => {
            const active = currentUser.roles.includes(role.id);
            return (
              <button
                key={role.id}
                type="button"
                onClick={() => toggleUserRole(role.id)}
                aria-pressed={active}
                className={`px-4 py-2 rounded-full text-xs font-semibold border transition-colors ${
                  active ? 'bg-white text-[#0A0A0A] border-white' : 'bg-[#0A0A0A] text-[#A3A3A3] border-[#2B2B2B]'
                }`}
              >
                {active ? 'Actif · ' : ''}{role.label}
              </button>
            );
          })}
        </div>
      </section>

      <form onSubmit={handleSave} className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="rf-h2 text-white">Paramètres du compte</h2>
          <p className="mt-1 text-xs text-[#A3A3A3]">Modifie tes coordonnées, ta photo de profil et tes préférences.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <label className="text-xs text-[#A3A3A3]">Nom
            <input type="text" value={name} onChange={(event) => setName(event.target.value)} className="mt-1 w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white" />
          </label>
          <label className="text-xs text-[#A3A3A3]">Pseudo
            <input type="text" value={pseudo} onChange={(event) => setPseudo(event.target.value)} className="mt-1 w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white" />
          </label>
          <label className="text-xs text-[#A3A3A3]">WhatsApp
            <input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className="mt-1 w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white" />
          </label>
          <label className="text-xs text-[#A3A3A3]">Adresse e-mail
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white" />
          </label>
        </div>

        <label className="block text-xs text-[#A3A3A3]">Photo de profil
          <input type="file" accept="image/*" onChange={handleAvatarUpload}
            className="mt-1 w-full cursor-pointer rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3.5 py-2.5 text-sm text-white file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-[#2B2B2B] file:px-3 file:py-1 file:text-white" />
        </label>
        {avatarError && <p role="alert" className="text-xs text-[#FF2E4D]">{avatarError}</p>}

        <div>
          <span className="block text-xs text-[#A3A3A3] mb-2">Genres musicaux préférés</span>
          <div className="flex flex-wrap gap-2">
            {GENRES.map((genre) => {
              const selected = currentUser.preferredGenres.includes(genre);
              return (
                <button key={genre} type="button" onClick={() => togglePreferredGenre(genre)} className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${selected ? 'bg-[#FF2E4D] text-[#0A0A0A] border-[#FF2E4D] font-semibold' : 'bg-[#0A0A0A] text-[#A3A3A3] border-[#2B2B2B]'}`}>
                  {genre}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-[#2B2B2B]">
          <div className="flex items-center gap-2 text-xs text-[#A3A3A3]">
            {currentUser.showPastEvents ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            <span>Afficher mes événements passés sur mon profil ({personalTicketCount})</span>
          </div>
          <button type="button" onClick={() => updateUserProfile({ showPastEvents: !currentUser.showPastEvents })} className="self-start px-3 py-1.5 rounded-full bg-[#0A0A0A] border border-[#2B2B2B] text-xs text-white">
            {currentUser.showPastEvents ? 'Visible' : 'Masqué'}
          </button>
        </div>

        <div className="flex items-center gap-3">
          <button type="submit" className="btn-rf-primary text-xs py-2.5">Enregistrer le profil</button>
          {saved && <span className="text-xs text-[#22C55E] inline-flex items-center gap-1"><Check className="h-4 w-4" />Enregistré</span>}
        </div>
      </form>

      <section className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6 space-y-3">
        <h2 className="rf-h2 text-white">Tes abonnements ({followedEntities.length})</h2>
        {followedEntities.length === 0 ? (
          <p className="text-xs text-[#A3A3A3]">Tu ne suis encore aucun DJ, lieu ou organisateur.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {followedEntities.map((entity) => (
              <div key={entity.id} className="p-3 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">{entity.name}</div>
                  <div className="text-[11px] text-[#A3A3A3] truncate">{entity.subtitle}</div>
                </div>
                <button type="button" onClick={() => toggleFollowEntity(entity.id)} className="px-2.5 py-1 rounded-full bg-[#1A1A1A] border border-[#2B2B2B] text-[11px] text-[#A3A3A3] hover:text-white">Se désabonner</button>
              </div>
            ))}
          </div>
        )}
      </section>

      {currentUser.blockedUserIds.length > 0 && (
        <section className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-white"><Shield className="h-4 w-4 text-[#FF2E4D]" />Comptes bloqués ({currentUser.blockedUserIds.length})</div>
          <button type="button" onClick={() => updateUserProfile({ blockedUserIds: [] })} className="text-xs text-[#FF2E4D] hover:underline">Réinitialiser les blocages</button>
        </section>
      )}
    </div>
  );
};
