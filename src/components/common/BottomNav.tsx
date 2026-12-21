import React from 'react';
import { Radio, Search, Ticket, UserRound } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const BottomNav: React.FC = () => {
  const { activeTab, setActiveTab, currentUser, setIsAuthModalOpen, setAuthModalMode,
    selectedEventForDetail, setSelectedEventForDetail } = useApp();
  const items = [
    { tab: 'RADAR' as const, label: 'Radar', icon: Radio },
    { tab: 'SEARCH' as const, label: 'Rechercher', icon: Search },
    { tab: 'TICKETS' as const, label: 'Billets', icon: Ticket },
    { tab: 'ACCOUNT' as const, label: 'Compte', icon: UserRound }
  ];
  const navigate = (tab: typeof items[number]['tab']) => {
    setSelectedEventForDetail(null);
    if ((tab === 'TICKETS' || tab === 'ACCOUNT') && !currentUser) {
      setAuthModalMode('LOGIN');
      setIsAuthModalOpen(true);
      return;
    }
    setActiveTab(tab);
    window.scrollTo(0, 0);
  };
  return <nav aria-label="Navigation principale" className="fixed bottom-0 inset-x-0 z-40 bg-[#0A0A0A] border-t border-[#2B2B2B]">
    <div className="grid grid-cols-4 h-16 max-w-2xl mx-auto">
      {items.map(({ tab, label, icon: Icon }) => {
        const selected = !selectedEventForDetail && (activeTab === tab || (tab === 'ACCOUNT' && ['ORGANIZER', 'DJ_BOOTH'].includes(activeTab)));
        return <button key={tab} type="button" aria-current={selected ? 'page' : undefined} onClick={() => navigate(tab)}
          className={`flex flex-col items-center justify-center gap-1 ${selected ? 'text-[#FF2E4D]' : 'text-[#A3A3A3] hover:text-white'}`}>
          <Icon className="w-5 h-5" /><span className="text-[11px] font-heading font-semibold uppercase tracking-[0.04em]">{label}</span>
        </button>;
      })}
    </div>
  </nav>;
};
