import React, { useEffect, useRef } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/common/Header';
import { Footer } from './components/common/Footer';
import { RadarFeedView } from './components/radar/RadarFeedView';
import { EventDetailModal } from './components/radar/EventDetailModal';
import { EntityProfileModal } from './components/radar/EntityProfileModal';
import { CheckoutModal } from './components/ticketing/CheckoutModal';
import { AccountView } from './components/account/AccountView';
import { AuthModal } from './components/auth/AuthModal';
import { PresentationProfileModal } from './components/auth/PresentationProfileModal';
import { IS_PRESENTATION_MODE } from './utils/appMode';
import { PublishActivityModal } from './components/organizer/PublishActivityModal';
import { AboutPage } from './components/about/AboutPage';
import { DjBoothView } from './components/dj/DjBoothView';

const MainContent: React.FC = () => {
  const {
    activeTab, currentUser, logoutUser, setIsAuthModalOpen,
    selectedEventForCheckout, setSelectedEventForCheckout,
    selectedEventForDetail, setSelectedEventForDetail, events, setActiveTab
  } = useApp();
  const initialized = useRef(false);
  const initialEventPending = useRef(false);
  const previousEventId = useRef<string | null>(null);

  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      const id = new URL(window.location.href).searchParams.get('event');
      const event = events.find((item) => item.id === id && item.isActive);
      if (event) {
        initialEventPending.current = true;
        previousEventId.current = event.id;
        setActiveTab('RADAR');
        setSelectedEventForDetail(event);
        return;
      }
    }
    if (initialEventPending.current && !selectedEventForDetail) return;
    initialEventPending.current = false;
    const id = selectedEventForDetail?.id || null;
    if (id === previousEventId.current) return;
    const url = new URL(window.location.href);
    if (id) url.searchParams.set('event', id);
    else url.searchParams.delete('event');
    if (id) window.history.pushState(null, '', url);
    else window.history.replaceState(null, '', url);
    previousEventId.current = id;
  }, [selectedEventForDetail, events, setActiveTab, setSelectedEventForDetail]);

  useEffect(() => {
    const onHistoryChange = () => {
      const id = new URL(window.location.href).searchParams.get('event');
      previousEventId.current = id;
      setSelectedEventForDetail(events.find((item) => item.id === id && item.isActive) || null);
      if (id) setActiveTab('RADAR');
    };
    window.addEventListener('popstate', onHistoryChange);
    return () => window.removeEventListener('popstate', onHistoryChange);
  }, [events, setActiveTab, setSelectedEventForDetail]);

  useEffect(() => { window.scrollTo(0, 0); }, [activeTab, selectedEventForDetail?.id]);

  return (
    <div className="min-h-screen flex flex-col bg-[#0A0A0A] text-white selection:bg-[#FF2E4D] selection:text-[#0A0A0A]">
      {activeTab !== 'DJ_BOOTH' && <Header />}

      {IS_PRESENTATION_MODE && activeTab !== 'DJ_BOOTH' && (
        <aside className="border-b border-[#2B2B2B] bg-[#1A1A1A]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6 lg:px-8">
            <p className="text-[#A3A3A3]">
              <span className="font-semibold text-white">Mode présentation</span>
              {' · '}Profils temporaires et données simulées dans cet onglet
            </p>
            {currentUser && (
              <button
                type="button"
                onClick={() => {
                  logoutUser();
                  setIsAuthModalOpen(true);
                }}
                className="font-semibold text-white underline underline-offset-2 hover:text-[#FF2E4D]"
              >
                Changer de profil
              </button>
            )}
          </div>
        </aside>
      )}

      <main className="flex-1">
        {selectedEventForDetail ? <EventDetailModal key={selectedEventForDetail.id} /> : <>
        {(activeTab === 'RADAR' || activeTab === 'SEARCH') && <RadarFeedView />}
        {(activeTab === 'ACCOUNT' || activeTab === 'TICKETS' || activeTab === 'ORGANIZER') && <AccountView />}
        {activeTab === 'DJ_BOOTH' && <div className="min-h-screen">
          <div className="mx-auto max-w-5xl px-4 pt-5"><button type="button" className="btn-rf-secondary text-xs" onClick={() => setActiveTab('ACCOUNT')}>Retour à mon profil</button></div>
          <DjBoothView />
        </div>}
        {activeTab === 'ABOUT' && <AboutPage />}
        </>}
      </main>

      {activeTab !== 'DJ_BOOTH' && <Footer />}

      {IS_PRESENTATION_MODE ? <PresentationProfileModal /> : <AuthModal />}
      <PublishActivityModal />
      <EntityProfileModal />
      {selectedEventForCheckout && <CheckoutModal
        key={selectedEventForCheckout.id}
        event={selectedEventForCheckout}
        onClose={() => setSelectedEventForCheckout(null)}
      />}
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <MainContent />
    </AppProvider>
  );
}

export default App;
