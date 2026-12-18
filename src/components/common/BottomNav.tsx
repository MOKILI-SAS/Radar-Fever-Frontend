import React from 'react';
import { Radio, User } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { IS_PRESENTATION_MODE } from '../../utils/appMode';

export const BottomNav: React.FC = () => {
  const { activeTab, setActiveTab, currentUser, setIsAuthModalOpen, setAuthModalMode } = useApp();
  const isDashboardTab = ['ACCOUNT', 'TICKETS', 'ORGANIZER', 'DJ_BOOTH'].includes(activeTab);

  const openAccount = () => {
    if (currentUser) {
      setActiveTab('ACCOUNT');
      return;
    }
    setAuthModalMode('LOGIN');
    setIsAuthModalOpen(true);
  };

  return (
    <nav
      aria-label="Navigation mobile"
      className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-[#0A0A0A] border-t border-[#2B2B2B]"
    >
      <div className="grid grid-cols-2 h-16 max-w-md mx-auto">
        <button
          type="button"
          onClick={() => {
            setActiveTab('RADAR');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`flex flex-col items-center justify-center gap-1 transition-colors ${
            activeTab === 'RADAR' || activeTab === 'SEARCH' ? 'text-[#FF2E4D]' : 'text-[#A3A3A3] hover:text-white'
          }`}
        >
          <Radio className="w-5 h-5" />
          <span className="text-[11px] font-heading font-semibold uppercase tracking-[0.04em]">Radar</span>
        </button>
        <button
          type="button"
          onClick={openAccount}
          className={`flex flex-col items-center justify-center gap-1 transition-colors ${isDashboardTab ? 'text-[#FF2E4D]' : 'text-[#A3A3A3] hover:text-white'}`}
        >
          <User className="w-5 h-5" />
          <span className="text-[11px] font-heading font-semibold uppercase tracking-[0.04em]">
            {currentUser ? 'Mon profil' : IS_PRESENTATION_MODE ? 'Profil démo' : 'Connexion'}
          </span>
        </button>
      </div>
    </nav>
  );
};
