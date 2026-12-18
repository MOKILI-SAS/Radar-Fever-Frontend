import React, { useState } from 'react';
import { X, Mail, Phone, Lock, User } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { RadarFeverLogo } from '../common/RadarFeverLogo';
import { RadarRole } from '../../types';

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    closeAuthModal,
    authModalMode,
    setAuthModalMode,
    loginUser,
    registerUser
  } = useApp();

  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [phone, setPhone] = useState('+243 ');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState<RadarRole>('FESTIVALIER');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  if (!isAuthModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (authModalMode === 'REGISTER') {
      if (!name.trim() || !identifier.trim()) {
        setError('Entre ton nom et ton adresse e-mail.');
        return;
      }
      if (password.length < 6) {
        setError('Le mot de passe doit contenir au moins 6 caractères.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Les deux mots de passe ne correspondent pas.');
        return;
      }
      setIsLoading(true);
      try {
        await registerUser(name, identifier, phone, password, [selectedRole]);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Création du compte impossible.');
      } finally {
        setIsLoading(false);
      }
    } else {
      if (!identifier.trim()) {
        setError('Entre ton e-mail ou numéro de téléphone.');
        return;
      }
      setIsLoading(true);
      try {
        await loginUser(identifier, password);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Connexion impossible.');
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
      onClick={closeAuthModal}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-md bg-[#1A1A1A] border border-[#2B2B2B] rounded-3xl p-6 text-white space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <RadarFeverLogo variant="white" size="sm" />
          <button
            type="button"
            onClick={closeAuthModal}
            className="w-9 h-9 rounded-full bg-[#2B2B2B] text-white flex items-center justify-center hover:bg-[#3A3A3A]"
            aria-label="Fermer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 p-1 rounded-full bg-[#0A0A0A] border border-[#2B2B2B]">
          <button
            type="button"
            onClick={() => {
              setAuthModalMode('LOGIN');
              setError(null);
            }}
            className={`py-2 rounded-full font-heading text-xs font-semibold uppercase tracking-[0.04em] transition-colors ${
              authModalMode === 'LOGIN' ? 'bg-[#FF2E4D] text-[#0A0A0A]' : 'text-[#A3A3A3]'
            }`}
          >
            Connexion
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthModalMode('REGISTER');
              setError(null);
            }}
            className={`py-2 rounded-full font-heading text-xs font-semibold uppercase tracking-[0.04em] transition-colors ${
              authModalMode === 'REGISTER' ? 'bg-[#FF2E4D] text-[#0A0A0A]' : 'text-[#A3A3A3]'
            }`}
          >
            Créer un compte
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-[#FF2E4D]/15 border border-[#FF2E4D] text-xs text-white flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#FF2E4D] shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {authModalMode === 'REGISTER' && (
            <>
              <div>
                <label className="block text-xs font-medium text-[#A3A3A3] mb-1">
                  Nom complet ou pseudo
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#A3A3A3] absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Joel Kabongo"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white focus:outline-none focus:border-[#FF2E4D]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A3A3A3] mb-1">
                  Téléphone WhatsApp
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#A3A3A3] absolute left-3.5 top-3" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+243 821 000 000"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white focus:outline-none focus:border-[#FF2E4D]"
                    required
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-[#A3A3A3] mb-1">
              {authModalMode === 'LOGIN' ? 'E-mail ou téléphone' : 'Adresse e-mail'}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#A3A3A3] absolute left-3.5 top-3" />
              <input
                type={authModalMode === 'REGISTER' ? 'email' : 'text'}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="ton.email@exemple.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white focus:outline-none focus:border-[#FF2E4D]"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A3A3A3] mb-1">
              Mot de passe
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#A3A3A3] absolute left-3.5 top-3" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white focus:outline-none focus:border-[#FF2E4D]"
                required
              />
            </div>
          </div>

          {authModalMode === 'REGISTER' && (
            <>
              <div>
                <label className="block text-xs font-medium text-[#A3A3A3] mb-1">
                  Confirme ton mot de passe
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#A3A3A3] absolute left-3.5 top-3" />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#2B2B2B] text-sm text-white focus:outline-none focus:border-[#FF2E4D]"
                    required
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
                  Choisis ton profil RADAR FEVER
                </span>
                <div role="radiogroup" aria-label="Profil RADAR FEVER" className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'FESTIVALIER' as const, label: 'Festivalier' },
                    { id: 'ORGANIZER' as const, label: 'Organisateur' },
                    { id: 'DJ' as const, label: 'DJ / Artiste' },
                    { id: 'STANDIER' as const, label: 'Standier' }
                  ].map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      role="radio"
                      aria-checked={selectedRole === r.id}
                      onClick={() => setSelectedRole(r.id)}
                      className={`px-3 py-2.5 rounded-xl text-xs font-medium border transition-colors ${
                        selectedRole === r.id
                          ? 'bg-white text-[#0A0A0A] border-white font-semibold'
                          : 'bg-[#0A0A0A] text-[#A3A3A3] border-[#2B2B2B]'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 rounded-full bg-[#FF2E4D] text-[#0A0A0A] font-heading text-sm font-semibold uppercase tracking-[0.04em] hover:brightness-95 transition-all disabled:opacity-50"
          >
            {authModalMode === 'LOGIN' ? 'Me connecter' : 'Créer mon compte'}
          </button>
        </form>
      </div>
    </div>
  );
};
