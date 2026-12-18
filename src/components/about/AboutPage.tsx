import React from 'react';
import { useApp } from '../../context/AppContext';
import { Radio, QrCode, UserRound, Users, ArrowRight } from 'lucide-react';

export const AboutPage: React.FC = () => {
  const { setActiveTab } = useApp();

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div className="bg-[#1A1A1A] border border-[#2B2B2B] rounded-3xl p-6 sm:p-10 space-y-4">
        <div className="w-12 h-1 bg-[#FF2E4D]" />
        <h1 className="rf-display text-white">
          Savoir ce qui se passe, y entrer, et le vivre ensemble.
        </h1>
        <p className="text-[#A3A3A3] text-base max-w-2xl leading-relaxed">
          RADAR FEVER rassemble le radar des soirées et festivals de Kinshasa, une billetterie QR nominative fiable et des espaces adaptés à chaque profil.
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={() => setActiveTab('RADAR')}
            className="btn-rf-primary"
          >
            <span>Explorer le Radar</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {[
          {
            icon: Radio,
            title: '1. Découvrir sur le Radar',
            desc: 'Filtre les événements par commune ou par date. Suis tes DJs, collectifs et lieux préférés.'
          },
          {
            icon: QrCode,
            title: '2. Entrer avec un QR unique',
            desc: 'Chope ton billet nominatif en quelques secondes. Zéro duplicata nécessaire : ton billet reste dans ton compte.'
          },
          {
            icon: UserRound,
            title: '3. Ton espace connecté',
            desc: 'Retrouve tes billets et les outils disponibles selon ton profil : festivalier, organisateur, DJ ou standier.'
          },
          {
            icon: Users,
            title: '4. Communauté autour de chaque soirée',
            desc: 'Vois quels amis y vont, reçois les annonces horaires et line-up de l’organisateur et retrouve tes soirées.'
          }
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.title} className="bg-[#1A1A1A] border border-[#2B2B2B] rounded-2xl p-6 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-[#FF2E4D] flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="font-heading text-lg font-semibold text-white">{card.title}</h2>
              <p className="text-sm text-[#A3A3A3] leading-relaxed">{card.desc}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
};
