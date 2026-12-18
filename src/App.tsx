import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/common/Header';
import { BottomNav } from './components/common/BottomNav';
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

const MainContent: React.FC = () => {
  const {
    activeTab, currentUser, logoutUser, setIsAuthModalOpen,
    selectedEventForCheckout, setSelectedEventForCheckout
  } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-[#0A0A0A] text-white selection:bg-[#FF2E4D] selection:text-[#0A0A0A]">
      <Header />

      {IS_PRESENTATION_MODE && (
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

      <main className="flex-1 pb-20 md:pb-8">
        {(activeTab === 'RADAR' || activeTab === 'SEARCH') && <RadarFeedView />}
        {(activeTab === 'ACCOUNT' || activeTab === 'TICKETS' || activeTab === 'ORGANIZER' || activeTab === 'DJ_BOOTH') && <AccountView />}
        {activeTab === 'ABOUT' && <AboutPage />}
      </main>

      <Footer />
      <BottomNav />

      {IS_PRESENTATION_MODE ? <PresentationProfileModal /> : <AuthModal />}
      <PublishActivityModal />
      <EventDetailModal />
      <EntityProfileModal />
      <CheckoutModal
        event={selectedEventForCheckout}
        onClose={() => setSelectedEventForCheckout(null)}
      />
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
