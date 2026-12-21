import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowLeftRight, Camera, Check, CircleAlert, Disc3, Download, QrCode, Send, ShieldCheck, Ticket, WalletCards } from 'lucide-react';
import { ActivityTypeFilter, MusicGenre, RadarEvent, UserAccount } from '../../types';
import { DJ_TRACK_CATALOG } from '../../data/mockData';
import { useApp } from '../../context/AppContext';
import { cashlessAvailable } from '../../utils/productFeatures';
import { TicketVerificationModal } from '../ticketing/TicketVerificationModal';
import {
  BusinessDashboardStore,
  createLocalId,
  downloadCsv,
  findLocalAccount,
  formatCDF,
  readBusinessStore,
  WalletMovement,
  writeBusinessStore
} from '../../utils/dashboardStore';

type FestivalierTab = 'WALLET' | 'SCAN' | 'TRANSFER' | 'SONGS' | 'FEEDBACK' | 'VERIFY' | 'HISTORY';

const balanceFor = (store: BusinessDashboardStore, userId: string) => store.walletMovements
  .filter((movement) => movement.userId === userId && movement.status === 'CONFIRMÉ')
  .reduce((balance, movement) => balance + (movement.direction === 'CRÉDIT' ? movement.amountCDF : -movement.amountCDF), 0);

const availableBalanceFor = (store: BusinessDashboardStore, userId: string) => balanceFor(store, userId) - store.walletMovements
  .filter((movement) => movement.userId === userId && movement.kind === 'RETRAIT' && movement.status === 'EN ATTENTE')
  .reduce((total, movement) => total + movement.amountCDF, 0);

const newMovement = (userId: string, kind: WalletMovement['kind'], label: string, amountCDF: number, direction: WalletMovement['direction'], counterparty?: string): WalletMovement => ({
  id: createLocalId('wallet'), userId, kind, label, amountCDF, direction, counterparty, status: 'CONFIRMÉ', createdAt: new Date().toISOString()
});

export const FestivalierSpace: React.FC<{
  currentUser: UserAccount;
  events: RadarEvent[];
  onTickets: () => void;
}> = ({ currentUser, events, onTickets }) => {
  const { tickets, djSlots, songRequests, hasScannedTicketForEvent, submitOrVoteSongRequest, voteSongRequest } = useApp();
  const [store, setStore] = useState(readBusinessStore);
  const [tab, setTab] = useState<FestivalierTab>(cashlessAvailable() ? 'WALLET' : 'FEEDBACK');
  const [amount, setAmount] = useState('25000');
  const [recipient, setRecipient] = useState('');
  const [feedbackEventId, setFeedbackEventId] = useState('');
  const [feedback, setFeedback] = useState('');
  const [status, setStatus] = useState('');
  const [productCode, setProductCode] = useState('');
  const [songEventId, setSongEventId] = useState('');
  const [songTitle, setSongTitle] = useState('');
  const [songArtist, setSongArtist] = useState('');
  const [songGenre, setSongGenre] = useState<MusicGenre>('Tous les genres');
  const [isScanning, setIsScanning] = useState(false);
  const scanningRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const balance = useMemo(() => availableBalanceFor(store, currentUser.id), [store, currentUser.id]);
  const myMovements = store.walletMovements.filter((movement) => movement.userId === currentUser.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const myTicketEvents = new Set(tickets.filter((ticket) => ticket.holderEmail.toLowerCase() === currentUser.email.toLowerCase() || (currentUser.phone && ticket.holderPhone.replace(/\s/g, '') === currentUser.phone.replace(/\s/g, ''))).map((ticket) => ticket.eventId));
  const eligibleEvents = events.filter((event) => event.djRequestsEnabled && myTicketEvents.has(event.id) && hasScannedTicketForEvent(event.id));
  const selectedSongEvent = events.find((event) => event.id === songEventId) || eligibleEvents[0];
  const selectedSongSlot = djSlots.find((slot) => slot.eventId === selectedSongEvent?.id && slot.isLive) || djSlots.find((slot) => slot.eventId === selectedSongEvent?.id);
  const songSuggestions = DJ_TRACK_CATALOG.filter((song) => songGenre === 'Tous les genres' || song.genre === songGenre);

  const persist = (next: BusinessDashboardStore) => {
    setStore(next);
    writeBusinessStore(next);
  };

  const startCamera = async () => {
    scanningRef.current = true;
    setIsScanning(true);
    setStatus('');
    const Detector = (window as unknown as { BarcodeDetector?: new (options: { formats: string[] }) => { detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue: string }>> } }).BarcodeDetector;
    if (!Detector || !navigator.mediaDevices?.getUserMedia) {
      setStatus('Le scan caméra n’est pas pris en charge ici. Saisis le code affiché sous le QR.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (!videoRef.current) return;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      const detector = new Detector({ formats: ['qr_code'] });
      const scan = async () => {
        if (!videoRef.current || !scanningRef.current) return;
        const found = await detector.detect(videoRef.current);
        if (found[0]?.rawValue) {
          setProductCode(found[0].rawValue);
          setStatus('QR lu. Vérifie le montant avant de confirmer le paiement.');
          scanningRef.current = false;
          setIsScanning(false);
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        window.setTimeout(scan, 250);
      };
      void scan();
    } catch {
      scanningRef.current = false;
      setStatus('Accès caméra refusé ou indisponible. Tu peux saisir le code du produit.');
      setIsScanning(false);
    }
  };

  useEffect(() => () => {
    scanningRef.current = false;
    const stream = videoRef.current?.srcObject as MediaStream | null;
    stream?.getTracks().forEach((track) => track.stop());
  }, []);

  const simulateTopUp = () => {
    const value = Math.floor(Number(amount));
    if (!Number.isFinite(value) || value < 1000) {
      setStatus('Entre un montant d’au moins 1 000 FC.');
      return;
    }
    const next = readBusinessStore();
    next.walletMovements.push(newMovement(currentUser.id, 'RECHARGE', 'Recharge de démonstration', value, 'CRÉDIT'));
    persist(next);
    setStatus('Solde de démonstration ajouté. Aucun paiement réel n’a été effectué.');
  };

  const requestWithdrawal = () => {
    const value = Math.floor(Number(amount));
    if (!Number.isFinite(value) || value < 1000 || value > balance) {
      setStatus('Montant de retrait invalide ou supérieur au solde disponible.');
      return;
    }
    const next = readBusinessStore();
    next.walletMovements.unshift({ id: createLocalId('withdrawal'), userId: currentUser.id, kind: 'RETRAIT', label: 'Demande de retrait du portefeuille', amountCDF: value, direction: 'DÉBIT', status: 'EN ATTENTE', createdAt: new Date().toISOString() });
    persist(next);
    setStatus('Demande de retrait enregistrée en attente de traitement.');
  };

  const transfer = (event: React.FormEvent) => {
    event.preventDefault();
    const target = findLocalAccount(recipient);
    const value = Math.floor(Number(amount));
    if (!target || !target.roles.includes('FESTIVALIER') || target.id === currentUser.id) {
      setStatus('Compte festivalier destinataire introuvable. Vérifie son e-mail ou son numéro.');
      return;
    }
    if (!Number.isFinite(value) || value < 1000 || value > balance) {
      setStatus('Montant invalide ou supérieur au solde disponible.');
      return;
    }
    const next = readBusinessStore();
    next.walletMovements.push(
      newMovement(currentUser.id, 'TRANSFERT', 'Envoi à un festivalier', value, 'DÉBIT', recipient),
      newMovement(target.id, 'TRANSFERT', 'Reçu d’un festivalier', value, 'CRÉDIT', currentUser.email)
    );
    persist(next);
    setRecipient('');
    setStatus('Transfert enregistré dans l’aperçu local.');
  };

  const payProduct = (event: React.FormEvent) => {
    event.preventDefault();
    const id = productCode.trim().replace(/^radarfever:\/\/product\//i, '').replace(/^RFPRODUCT:/i, '');
    const next = readBusinessStore();
    const product = next.products.find((item) => item.id === id && item.active && item.stock > 0);
    const relation = product && next.standRequests.find((item) => item.eventId === product.eventId && item.standierUserId === product.ownerUserId && item.status === 'ACCEPTÉ');
    if (!product || !relation || !next.standOpen[`${product.ownerUserId}:${product.eventId}`]) {
      setStatus('QR produit inconnu, stand fermé ou stand non rattaché à cet événement.');
      return;
    }
    const available = availableBalanceFor(next, currentUser.id);
    if (available < product.priceCDF) {
      setStatus('Solde insuffisant. Recharge ton portefeuille pour payer au stand.');
      return;
    }
    const fee = Math.round(product.priceCDF * relation.commissionRate / 100);
    const net = product.priceCDF - fee;
    next.walletMovements.push(
      newMovement(currentUser.id, 'PRODUIT', `Achat · ${product.name}`, product.priceCDF, 'DÉBIT', product.name),
      newMovement(product.ownerUserId, 'PRODUIT', `Vente · ${product.name}`, net, 'CRÉDIT', currentUser.name)
    );
    next.products = next.products.map((item) => item.id === product.id
      ? { ...item, stock: item.stock - 1, grossCDF: item.grossCDF + product.priceCDF, soldCount: item.soldCount + 1 }
      : item);
    persist(next);
    setProductCode('');
    setStatus(`Paiement enregistré : ${formatCDF(product.priceCDF)} pour ${product.name}.`);
  };

  const sendFeedback = (event: React.FormEvent) => {
    event.preventDefault();
    const selected = events.find((item) => item.id === feedbackEventId);
    if (!selected || feedback.trim().length < 8) {
      setStatus('Choisis un événement et écris un message de 8 caractères minimum.');
      return;
    }
    const next = readBusinessStore();
    next.messages.unshift({
      id: createLocalId('feedback'), eventId: selected.id, senderUserId: currentUser.id, senderName: currentUser.name,
      recipientUserId: selected.ownerUserId, recipientRole: 'ORGANIZER', kind: 'FEEDBACK',
      subject: `Retour festivalier · ${selected.title}`, body: feedback.trim(), createdAt: new Date().toISOString()
    });
    persist(next);
    setFeedback('');
    setStatus('Ton retour a été transmis à l’espace organisateur.');
  };

  const requestSong = (title: string, artist: string) => {
    if (!selectedSongSlot) { setStatus('Aucun créneau DJ lié à cet événement.'); return; }
    const result = submitOrVoteSongRequest(selectedSongSlot.id, title, artist);
    setStatus(result.message);
    if (result.success) { setSongTitle(''); setSongArtist(''); }
  };

  const submitSong = (event: React.FormEvent) => {
    event.preventDefault();
    if (!songTitle.trim()) return;
    requestSong(songTitle.trim(), songArtist.trim());
  };

  const tabs: Array<{ id: FestivalierTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'WALLET', label: 'Portefeuille', icon: WalletCards },
    { id: 'SCAN', label: 'Scanner pour payer', icon: Camera },
    { id: 'TRANSFER', label: 'Envoyer', icon: ArrowLeftRight },
    { id: 'SONGS', label: 'Demander un son', icon: Disc3 },
    { id: 'FEEDBACK', label: 'Écrire à un organisateur', icon: Send },
    { id: 'VERIFY', label: 'Vérifier un billet', icon: ShieldCheck },
    { id: 'HISTORY', label: 'Historique des reçus', icon: ArrowDownToLine }
  ].filter((item) => cashlessAvailable() || ['SONGS', 'FEEDBACK'].includes(item.id)) as Array<{ id: FestivalierTab; label: string; icon: React.ComponentType<{ className?: string }> }>;

  return (
    <div className="space-y-4">
      <section className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#A3A3A3]">Espace personnel &amp; festivalier</p>
            <h1 className="rf-h1 mt-1 text-white">{cashlessAvailable() ? 'Portefeuille & billets' : 'Demandes & feedbacks'}</h1>
            {cashlessAvailable() && <p className="mt-1 text-xs text-[#A3A3A3]">Solde disponible <span className="ml-1 font-semibold text-white tnum">{formatCDF(balance)}</span></p>}
          </div>
          <button type="button" onClick={onTickets} className="btn-rf-primary text-xs"><Ticket className="h-4 w-4" /> Mes billets</button>
        </div>
        <nav className="mt-5 flex gap-2 overflow-x-auto no-scrollbar" aria-label="Outils festivalier">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" onClick={() => { setTab(id); setStatus(''); }} aria-pressed={tab === id}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold ${tab === id ? 'border-[#FF2E4D] bg-[#FF2E4D] text-[#0A0A0A]' : 'border-[#2B2B2B] bg-[#0A0A0A] text-[#A3A3A3]'}`}>
              <Icon className="h-3.5 w-3.5" />{label}
            </button>
          ))}
        </nav>
      </section>

      {status && <div role="status" className="flex items-start gap-2 rounded-2xl border border-[#2B2B2B] bg-[#111111] p-3 text-xs text-white"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#FFB020]" />{status}</div>}

      {tab === 'WALLET' && (
        <section className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.8fr)]">
          <div className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6">
            <div className="flex items-center gap-3"><WalletCards className="h-5 w-5 text-[#FF2E4D]" /><div><p className="text-[10px] uppercase tracking-wide text-[#A3A3A3]">Solde portefeuille</p><h2 className="rf-h1 text-white tnum">{formatCDF(balance)}</h2></div></div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <label className="text-xs text-[#A3A3A3]">Montant à créditer en aperçu
                <input type="number" min="1000" step="500" value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1 w-full rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3 py-2.5 text-sm text-white" />
              </label>
              <div className="flex flex-wrap items-end gap-2"><button type="button" onClick={simulateTopUp} className="btn-rf-secondary self-end text-xs"><ArrowDownToLine className="h-4 w-4 text-[#FF2E4D]" /> Recharger en aperçu</button><button type="button" onClick={requestWithdrawal} className="btn-rf-secondary self-end text-xs"><ArrowDownToLine className="h-4 w-4 text-[#A3A3A3]" /> Demander un retrait</button></div>
            </div>
            <p className="mt-3 text-[11px] text-[#A3A3A3]">Crédit de démonstration local uniquement. Les paiements Mobile Money réels nécessitent un fournisseur relié.</p>
          </div>
          <div className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6">
            <h2 className="rf-h2 text-white">Payer dans l’événement</h2>
            <p className="mt-2 text-xs text-[#A3A3A3]">Scanne le QR d’un produit lié à un événement Radar et règle avec ton solde.</p>
            <button type="button" onClick={() => setTab('SCAN')} className="mt-4 btn-rf-primary text-xs"><QrCode className="h-4 w-4" /> Scanner pour payer</button>
          </div>
        </section>
      )}

      {tab === 'SCAN' && (
        <section className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6 space-y-4">
          <div><h2 className="rf-h2 text-white">Scanner pour payer</h2><p className="mt-1 text-xs text-[#A3A3A3]">Le QR doit correspondre à un produit d’un stand accepté et ouvert.</p></div>
          {isScanning && <video ref={videoRef} className="max-h-72 w-full rounded-2xl bg-[#0A0A0A] object-cover" playsInline muted />}
          <button type="button" onClick={() => void startCamera()} className="btn-rf-secondary text-xs"><Camera className="h-4 w-4 text-[#FF2E4D]" /> Ouvrir la caméra</button>
          <form onSubmit={payProduct} className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
            <input value={productCode} onChange={(e) => setProductCode(e.target.value)} placeholder="Code QR du produit" className="w-full rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3.5 py-3 text-sm text-white placeholder:text-[#A3A3A3]" />
            <button type="submit" className="btn-rf-primary text-xs"><Check className="h-4 w-4" /> Confirmer le paiement</button>
          </form>
        </section>
      )}

      {tab === 'TRANSFER' && (
        <form onSubmit={transfer} className="max-w-2xl rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6 space-y-4">
          <div><h2 className="rf-h2 text-white">Envoyer à un festivalier</h2><p className="mt-1 text-xs text-[#A3A3A3]">Solde disponible : {formatCDF(balance)}. Le compte doit déjà être inscrit sur cet aperçu.</p></div>
          <label className="block text-xs text-[#A3A3A3]">E-mail ou téléphone du destinataire<input required value={recipient} onChange={(e) => setRecipient(e.target.value)} className="mt-1 w-full rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3.5 py-3 text-sm text-white" /></label>
          <label className="block text-xs text-[#A3A3A3]">Montant (FC)<input required type="number" min="1000" step="500" value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1 w-full rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3.5 py-3 text-sm text-white" /></label>
          <button type="submit" className="btn-rf-primary text-xs"><Send className="h-4 w-4" /> Envoyer l’argent</button>
        </form>
      )}

      {tab === 'SONGS' && (
        <section className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6 space-y-4">
          <div><h2 className="rf-h2 text-white">Demandes de chansons</h2><p className="mt-1 text-xs text-[#A3A3A3]">Choisis une soirée où ton billet a été validé à l’entrée. Ces demandes restent dans ton espace connecté.</p></div>
          {eligibleEvents.length === 0 ? <p className="rounded-2xl border border-[#2B2B2B] bg-[#0A0A0A] p-5 text-center text-xs text-[#A3A3A3]">Aucune demande disponible : un billet du compte doit être scanné à l’entrée d’un événement avec DJ.</p> : <>
            {eligibleEvents.length > 1 && <select value={songEventId || eligibleEvents[0].id} onChange={(event) => setSongEventId(event.target.value)} className="w-full rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3 py-2.5 text-sm text-white">{eligibleEvents.map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}</select>}
            <form onSubmit={submitSong} className="grid gap-2 sm:grid-cols-2"><input required value={songTitle} onChange={(event) => setSongTitle(event.target.value)} placeholder="Titre du morceau" className="rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3 py-2.5 text-sm text-white placeholder:text-[#A3A3A3]" /><input value={songArtist} onChange={(event) => setSongArtist(event.target.value)} placeholder="Artiste" className="rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3 py-2.5 text-sm text-white placeholder:text-[#A3A3A3]" /><select value={songGenre} onChange={(event) => setSongGenre(event.target.value as MusicGenre)} className="rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3 py-2.5 text-sm text-white"><option value="Tous les genres">Tous les genres</option>{DJ_TRACK_CATALOG.map((song) => song.genre).filter((genre, index, genres) => genres.indexOf(genre) === index).map((genre) => <option key={genre} value={genre}>{genre}</option>)}</select><button type="submit" className="btn-rf-primary text-xs"><Disc3 className="h-4 w-4" /> Demander le son</button></form>
            <div className="flex flex-wrap gap-2">{songSuggestions.map((song) => <button key={song.title} type="button" onClick={() => requestSong(song.title, song.artist)} className="rounded-full border border-[#2B2B2B] bg-[#0A0A0A] px-3 py-1.5 text-[11px] text-[#A3A3A3] hover:text-white">{song.title} · {song.artist}</button>)}</div>
            <div className="space-y-2">{songRequests.filter((request) => request.slotId === selectedSongSlot?.id && request.status !== 'REFUSED' && request.status !== 'EXPIRED').map((request) => <div key={request.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] p-3"><div><p className="text-xs font-semibold text-white">{request.title}</p><p className="text-[11px] text-[#A3A3A3]">{request.artist} · {request.votesCount} votes · {request.status}</p></div>{request.status === 'SENT' && <button type="button" onClick={() => setStatus(voteSongRequest(request.id).message)} className="rounded-full border border-[#2B2B2B] px-3 py-1 text-xs text-white">Voter</button>}</div>)}</div>
          </>}
        </section>
      )}

      {tab === 'FEEDBACK' && (
        <form onSubmit={sendFeedback} className="max-w-3xl rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6 space-y-4">
          <div><h2 className="rf-h2 text-white">Écrire à un organisateur</h2><p className="mt-1 text-xs text-[#A3A3A3]">Ton retour sera visible dans la messagerie de l’organisateur de l’événement.</p></div>
          <select required value={feedbackEventId} onChange={(e) => setFeedbackEventId(e.target.value)} className="w-full rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3.5 py-3 text-sm text-white">
            <option value="">Choisir un événement</option>{events.filter((event) => event.isActive).map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}
          </select>
          <textarea required minLength={8} value={feedback} onChange={(e) => setFeedback(e.target.value)} rows={5} placeholder="Ton retour ou ta question" className="w-full resize-y rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3.5 py-3 text-sm text-white placeholder:text-[#A3A3A3]" />
          <button type="submit" className="btn-rf-primary text-xs"><Send className="h-4 w-4" /> Envoyer mon retour</button>
        </form>
      )}

      {tab === 'VERIFY' && <TicketVerificationModal isOpen onClose={() => setTab('WALLET')} />}

      {tab === 'HISTORY' && (
        <section className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="rf-h2 text-white">Historique des reçus</h2><p className="mt-1 text-xs text-[#A3A3A3]">Recharges, paiements, transferts et retraits du portefeuille.</p></div><button type="button" onClick={() => downloadCsv('radar-portefeuille.csv', [['Date', 'Opération', 'Montant FC', 'Statut'], ...myMovements.map((m) => [new Date(m.createdAt).toLocaleString('fr-FR'), m.label, `${m.direction === 'DÉBIT' ? '-' : '+'}${m.amountCDF}`, m.status])])} className="btn-rf-secondary text-xs"><Download className="h-4 w-4 text-[#FF2E4D]" /> Exporter CSV</button></div>
          {myMovements.length === 0 ? <p className="rounded-2xl border border-[#2B2B2B] bg-[#0A0A0A] p-6 text-center text-xs text-[#A3A3A3]">Aucune opération pour le moment.</p> : <div className="divide-y divide-[#2B2B2B]">{myMovements.map((movement) => <div key={movement.id} className="flex items-center justify-between gap-4 py-3"><div><p className="text-sm text-white">{movement.label}</p><p className="text-[11px] text-[#A3A3A3]">{new Date(movement.createdAt).toLocaleString('fr-FR')} · {movement.status}</p></div><span className={`text-sm font-semibold tnum ${movement.direction === 'CRÉDIT' ? 'text-[#22C55E]' : 'text-white'}`}>{movement.direction === 'DÉBIT' ? '−' : '+'}{formatCDF(movement.amountCDF)}</span></div>)}</div>}
        </section>
      )}
    </div>
  );
};
