import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ExternalLink } from 'lucide-react';
import { RadarFeverLogo } from './RadarFeverLogo';
import { LegalModal, LegalTab } from '../legal/LegalModal';

export const Footer: React.FC = () => {
  const { currentUser, setActiveTab, setIsAuthModalOpen, setAuthModalMode } = useApp();
  const [isLegalModalOpen, setIsLegalModalOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<LegalTab>('PRIVACY');

  const openLegal = (tab: LegalTab) => {
    setLegalTab(tab);
    setIsLegalModalOpen(true);
  };

  const openDashboard = (tab: 'ACCOUNT' | 'ORGANIZER') => {
    if (!currentUser) {
      setAuthModalMode('LOGIN');
      setIsAuthModalOpen(true);
      return;
    }
    setActiveTab(tab);
  };

  return (
    <footer className="border-t border-[#2B2B2B] bg-[#0A0A0A] text-[#A3A3A3] py-12 px-4 sm:px-6 lg:px-8 pb-24 md:pb-12 mt-16">
      <div className="max-w-7xl mx-auto space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => {
                setActiveTab('RADAR');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-left focus:outline-none"
              aria-label="Retour au Radar"
            >
              <RadarFeverLogo variant="white" size="md" />
            </button>
            <p className="text-sm text-[#A3A3A3] leading-relaxed">
              Savoir ce qui se passe à Kinshasa, y entrer avec ton QR unique, et vivre la soirée en direct.
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="font-heading text-xs font-semibold uppercase tracking-[0.06em] text-white">
              Expérience RADAR FEVER
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => setActiveTab('RADAR')}
                  className="hover:text-white transition-colors"
                >
                  Radar des événements · Kinshasa
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openDashboard('ORGANIZER')}
                  className="hover:text-white transition-colors"
                >
                  Espace Organisateur &amp; gestion d’événements
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="font-heading text-xs font-semibold uppercase tracking-[0.06em] text-white">
              Plateforme &amp; Règles
            </h4>
            <ul className="space-y-2 text-sm text-[#A3A3A3]">
              <li>Distributeurs officiels uniquement (QR nominatifs)</li>
              <li>Remboursement uniquement en cas d’annulation ou report</li>
              <li>Contrôle d’accès anti-passback en temps réel</li>
              <li>Conformité Loi RDC n° 20/017 &amp; RGPD</li>
            </ul>
          </div>
        </div>

        <div className="pt-6 border-t border-[#2B2B2B] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4">
            <button
              type="button"
              onClick={() => {
                setActiveTab('ABOUT');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-white hover:text-[#FF2E4D] font-medium transition-colors"
            >
              À propos
            </button>
            <button
              type="button"
              onClick={() => openLegal('PRIVACY')}
              className="hover:text-white transition-colors"
            >
              Confidentialité
            </button>
            <button
              type="button"
              onClick={() => openLegal('TERMS')}
              className="hover:text-white transition-colors"
            >
              CGU / CGV
            </button>
            <button
              type="button"
              onClick={() => openLegal('LEGAL_NOTICE')}
              className="hover:text-white transition-colors"
            >
              Mentions légales
            </button>
          </div>

          <a
            href="https://mokili.io"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-white hover:text-[#FF2E4D] font-medium transition-colors"
          >
            <span>Propulsé par MOKILI</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      <LegalModal
        isOpen={isLegalModalOpen}
        initialTab={legalTab}
        onClose={() => setIsLegalModalOpen(false)}
      />
    </footer>
  );
};
