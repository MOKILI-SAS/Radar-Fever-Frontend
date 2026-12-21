import React from 'react';
import { User } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { RadarFeverLogo } from './RadarFeverLogo';
import { IS_PRESENTATION_MODE } from '../../utils/appMode';

export const Header: React.FC = () => {
  const { activeTab, setActiveTab, currentUser, setIsAuthModalOpen, setAuthModalMode, setSelectedEventForDetail } = useApp();

  const handleAccountClick = () => {
    if (currentUser) {
      setSelectedEventForDetail(null);
      setActiveTab((activeTab === 'RADAR' || activeTab === 'SEARCH') ? 'ACCOUNT' : 'RADAR');
      return;
    }
    setAuthModalMode('LOGIN');
    setIsAuthModalOpen(true);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0A0A0A] border-b border-[#2B2B2B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            setSelectedEventForDetail(null);
            setActiveTab('RADAR');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex items-center focus:outline-none hover:opacity-90 transition-opacity"
          aria-label="RADAR FEVER Accueil"
        >
          <RadarFeverLogo variant="white" size="md" />
        </button>

        <button
          type="button"
          onClick={handleAccountClick}
          className="inline-flex items-center gap-2 h-9 px-3.5 rounded-full bg-[#1A1A1A] hover:bg-[#2B2B2B] border border-[#2B2B2B] text-white text-xs font-heading font-semibold uppercase tracking-[0.04em] transition-colors"
        >
          {currentUser ? (
            <>
              <span className="w-5 h-5 rounded-full bg-[#FF2E4D] text-[#0A0A0A] flex items-center justify-center font-bold text-[11px]">
                {currentUser.name.charAt(0).toUpperCase()}
              </span>
              <span>{activeTab === 'RADAR' || activeTab === 'SEARCH' ? 'Mon profil' : 'Retour au Radar'}</span>
            </>
          ) : (
            <>
              <User className="w-3.5 h-3.5 text-[#FF2E4D]" />
              <span>{IS_PRESENTATION_MODE ? 'Profil démo' : 'Connexion'}</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
};
