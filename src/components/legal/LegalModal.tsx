import React, { useState, useEffect } from 'react';
import { X, ShieldCheck, FileText, Scale } from 'lucide-react';

export type LegalTab = 'PRIVACY' | 'TERMS' | 'LEGAL_NOTICE';

interface LegalModalProps {
  isOpen: boolean;
  initialTab?: LegalTab;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({
  isOpen,
  initialTab = 'PRIVACY',
  onClose
}) => {
  const [activeTab, setActiveTab] = useState<LegalTab>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'auto';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-[#1A1A1A] rounded-3xl border border-[#2B2B2B] max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 sm:p-6 border-b border-[#2B2B2B] flex items-center justify-between bg-[#0A0A0A]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#2B2B2B] text-[#FF2E4D] flex items-center justify-center">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h2 id="legal-modal-title" className="text-lg font-heading font-semibold">
                Informations Légales &amp; Conformité
              </h2>
              <p className="text-xs text-[#A3A3A3]">
                RADAR FEVER · Plateforme opérée par MOKILI SAS
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#1A1A1A] hover:bg-[#2B2B2B] border border-[#2B2B2B] text-white flex items-center justify-center"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex border-b border-[#2B2B2B] px-5 bg-[#1A1A1A] gap-4 overflow-x-auto text-xs font-semibold">
          {[
            { id: 'PRIVACY' as const, label: 'Politique de Confidentialité', icon: ShieldCheck },
            { id: 'TERMS' as const, label: 'CGU / CGV', icon: FileText },
            { id: 'LEGAL_NOTICE' as const, label: 'Mentions Légales', icon: Scale }
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-3.5 border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-[#FF2E4D] text-[#FF2E4D]'
                    : 'border-transparent text-[#A3A3A3] hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-6 overflow-y-auto space-y-4 text-sm text-[#A3A3A3] leading-relaxed">
          {activeTab === 'PRIVACY' && (
            <>
              <h3 className="text-base font-heading font-semibold text-white">
                Protection des Données (Loi RDC n° 20/017 &amp; RGPD)
              </h3>
              <p>
                RADAR FEVER collecte uniquement les données nécessaires à l’émission des billets nominatifs QR (nom, e-mail, téléphone WhatsApp), au contrôle d’accès anti-passback, et aux préférences musicales communautaires.
              </p>
              <p>
                Aucun duplicata papier n’est requis : tes billets vivent en sécurité dans ton compte et restent accessibles en te reconnectant sur un autre téléphone.
              </p>
            </>
          )}

          {activeTab === 'TERMS' && (
            <>
              <h3 className="text-base font-heading font-semibold text-white">
                Conditions Générales de Billetterie
              </h3>
              <p>
                Les billets RADAR FEVER sont émis uniquement via nos canaux officiels avec un QR code unique nominatif.
              </p>
              <p>
                <strong className="text-white">Politique de remboursement :</strong> Remboursement uniquement en cas d’annulation ou de report officiel de l’événement par l’organisateur.
              </p>
              <p>
                <strong className="text-white">Transfert &amp; revente encadrée :</strong> Tout transfert effectué dans l’application annule immédiatement l’ancien QR code et génère un nouveau QR code nominatif pour le destinataire.
              </p>
            </>
          )}

          {activeTab === 'LEGAL_NOTICE' && (
            <>
              <h3 className="text-base font-heading font-semibold text-white">
                Éditeur de la Plateforme
              </h3>
              <p>
                <strong className="text-white">RADAR FEVER</strong> est édité et opéré par <strong className="text-white">MOKILI SAS</strong>, Kinshasa, République Démocratique du Congo.
              </p>
              <p>
                Contact : <span className="text-white">contact@mokili.io</span> · Site : <span className="text-white">https://mokili.io</span>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
