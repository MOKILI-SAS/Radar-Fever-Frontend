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
import { PublishActivityModal } from './components/organizer/PublishActivityModal';
import { AboutPage } from './components/about/AboutPage';

const MainContent: React.FC = () => {
  const { activeTab, selectedEventForCheckout, setSelectedEventForCheckout } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-[#0A0A0A] text-white selection:bg-[#FF2E4D] selection:text-[#0A0A0A]">
      <Header />

      <main className="flex-1 pb-20 md:pb-8">
        {(activeTab === 'RADAR' || activeTab === 'SEARCH') && <RadarFeedView />}
        {(activeTab === 'ACCOUNT' || activeTab === 'TICKETS' || activeTab === 'ORGANIZER' || activeTab === 'DJ_BOOTH') && <AccountView />}
        {activeTab === 'ABOUT' && <AboutPage />}
      </main>

      <Footer />
      <BottomNav />

      <AuthModal />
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
