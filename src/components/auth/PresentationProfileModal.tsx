import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PresentationRole } from '../../utils/appMode';

const ROLES: { id: PresentationRole; label: string }[] = [
  { id: 'FESTIVALIER', label: 'Festivalier' },
  { id: 'ORGANIZER', label: 'Organisateur' },
  { id: 'DJ', label: 'DJ / Artiste' },
  { id: 'STANDIER', label: 'Standier' }
];

export const PresentationProfileModal: React.FC = () => {
  const {
    isAuthModalOpen,
    closeAuthModal,
    presentationProfiles,
    createPresentationProfile,
    resumePresentationProfile
  } = useApp();
  const [name, setName] = useState('');
  const [role, setRole] = useState<PresentationRole>('FESTIVALIER');

  useEffect(() => {
    if (!isAuthModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeAuthModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAuthModalOpen, closeAuthModal]);

  if (!isAuthModalOpen) return null;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) return;
    createPresentationProfile(name, role);
    setName('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={closeAuthModal}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="presentation-profile-title"
        onClick={(event) => event.stopPropagation()}
        className="max-h-[90dvh] w-full max-w-md space-y-5 overflow-y-auto rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 text-white sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-2">
            <h2 id="presentation-profile-title" className="font-heading text-xl font-semibold">
              Créer un profil de démonstration
            </h2>
            <p className="text-sm text-[#A3A3A3]">
              Choisis un espace pour l’explorer dans cet onglet. Les données et paiements sont simulés.
            </p>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Fermer"
            className="rounded-full border border-[#2B2B2B] bg-[#0A0A0A] p-2 text-[#A3A3A3] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="presentation-name" className="text-sm font-medium text-[#A3A3A3]">
              Nom ou pseudo de démonstration
            </label>
            <input
              id="presentation-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={60}
              required
              autoFocus
              placeholder="Ex. Alex"
              className="w-full rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-4 py-3 text-sm text-white focus:border-[#FF2E4D] focus:outline-none"
            />
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-[#A3A3A3]">Espace à explorer</legend>
            <div className="grid grid-cols-2 gap-2">
              {ROLES.map((item) => (
                <label key={item.id} className="cursor-pointer">
                  <input
                    type="radio"
                    name="presentation-role"
                    value={item.id}
                    checked={role === item.id}
                    onChange={() => setRole(item.id)}
                    className="peer sr-only"
                  />
                  <span className={`block rounded-xl border px-3 py-2.5 text-center text-xs font-medium peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-[#FF2E4D] ${
                    role === item.id
                      ? 'border-white bg-white text-[#0A0A0A]'
                      : 'border-[#2B2B2B] bg-[#0A0A0A] text-[#A3A3A3]'
                  }`}>
                    {item.label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <button
            type="submit"
            className="w-full rounded-full bg-[#FF2E4D] px-4 py-3 font-heading text-sm font-semibold uppercase tracking-[0.04em] text-[#0A0A0A] hover:brightness-95"
          >
            Ouvrir mon espace
          </button>
        </form>

        {presentationProfiles.length > 0 && (
          <div className="space-y-2 border-t border-[#2B2B2B] pt-4">
            <h3 className="text-sm font-semibold">Reprendre un profil de cet onglet</h3>
            {presentationProfiles.map((profile) => (
              <button
                key={profile.id}
                type="button"
                onClick={() => resumePresentationProfile(profile.id)}
                className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3 py-2.5 text-left text-sm hover:border-[#A3A3A3]"
              >
                <span className="min-w-0 truncate">{profile.name}</span>
                <span className="shrink-0 text-xs text-[#A3A3A3]">
                  {profile.roles.map((id) => ROLES.find((item) => item.id === id)?.label).filter(Boolean).join(' · ')}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
