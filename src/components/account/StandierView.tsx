import React, { useEffect, useMemo, useState } from 'react';
import { Download, MessageSquare, PackagePlus, Pencil, Plus, QrCode, Store, Trash2, WalletCards } from 'lucide-react';
import QRCode from 'qrcode';
import { RadarEvent, UserAccount } from '../../types';
import { BusinessDashboardStore, createLocalId, downloadCsv, formatCDF, readBusinessStore, StandProduct, writeBusinessStore } from '../../utils/dashboardStore';

type ProductDraft = { name: string; category: string; priceCDF: string; stock: string };
const EMPTY_PRODUCT: ProductDraft = { name: '', category: 'FOOD', priceCDF: '', stock: '0' };

export const StandierView: React.FC<{ currentUser: UserAccount; events: RadarEvent[] }> = ({ currentUser, events }) => {
  const [store, setStore] = useState<BusinessDashboardStore>(readBusinessStore);
  const [standName, setStandName] = useState('');
  const [eventForRequest, setEventForRequest] = useState('');
  const [activeEventId, setActiveEventId] = useState('');
  const [draft, setDraft] = useState<ProductDraft>(EMPTY_PRODUCT);
  const [editingId, setEditingId] = useState('');
  const [qrProduct, setQrProduct] = useState<StandProduct | null>(null);
  const [qrImage, setQrImage] = useState('');
  const [messageText, setMessageText] = useState('');
  const [notice, setNotice] = useState('');

  const myRequests = store.standRequests.filter((request) => request.standierUserId === currentUser.id);
  const acceptedLinks = myRequests.filter((request) => request.status === 'ACCEPTÉ');
  const activeLink = acceptedLinks.find((request) => request.eventId === activeEventId) || acceptedLinks[0];
  const linkedEvent = events.find((event) => event.id === activeLink?.eventId);
  const myProducts = store.products.filter((product) => product.ownerUserId === currentUser.id && (!activeLink || product.eventId === activeLink.eventId));
  const gross = myProducts.reduce((sum, product) => sum + product.grossCDF, 0);
  const commission = Math.round(gross * (activeLink?.commissionRate || 0) / 100);
  const heldWithdrawals = store.walletMovements.filter((movement) => movement.userId === currentUser.id && movement.kind === 'RETRAIT' && movement.status === 'EN ATTENTE').reduce((sum, movement) => sum + movement.amountCDF, 0);
  const net = Math.max(0, gross - commission - heldWithdrawals);
  const sold = myProducts.reduce((sum, product) => sum + product.soldCount, 0);
  const standOpen = activeLink ? store.standOpen[`${currentUser.id}:${activeLink.eventId}`] || false : false;

  const persist = (next: BusinessDashboardStore) => { setStore(next); writeBusinessStore(next); };

  useEffect(() => {
    if (qrProduct) {
      void QRCode.toDataURL(`radarfever://product/${qrProduct.id}`, { margin: 1, width: 240, color: { dark: '#0A0A0A', light: '#FFFFFF' } }).then(setQrImage);
    } else setQrImage('');
  }, [qrProduct]);

  const submitRequest = (event: React.FormEvent) => {
    event.preventDefault();
    const target = events.find((item) => item.id === eventForRequest);
    if (!target || !standName.trim()) return;
    if (myRequests.some((request) => request.eventId === target.id && ['EN_ATTENTE', 'ACCEPTÉ'].includes(request.status))) {
      setNotice('Tu as déjà une demande active pour cet événement.');
      return;
    }
    const next = readBusinessStore();
    const requestId = createLocalId('stand-request');
    next.standRequests.unshift({ id: requestId, eventId: target.id, organizerUserId: target.ownerUserId || '', standierUserId: currentUser.id, standName: standName.trim(), contact: currentUser.phone, status: 'EN_ATTENTE', commissionRate: 10, createdAt: new Date().toISOString() });
    next.messages.unshift({ id: createLocalId('message'), eventId: target.id, senderUserId: currentUser.id, senderName: currentUser.name, recipientUserId: target.ownerUserId, recipientRole: 'ORGANIZER', kind: 'DEMANDE_STAND', subject: `Demande de rattachement · ${standName.trim()}`, body: `${currentUser.name} souhaite rattacher le stand « ${standName.trim()} » à ${target.title}.`, createdAt: new Date().toISOString() });
    persist(next);
    setNotice('Demande transmise à l’organisateur.');
    setStandName('');
  };

  const saveProduct = (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeLink || !draft.name.trim()) return;
    const price = Math.floor(Number(draft.priceCDF));
    const stock = Math.floor(Number(draft.stock));
    if (!Number.isFinite(price) || price < 100 || !Number.isFinite(stock) || stock < 0) {
      setNotice('Vérifie le prix et le stock du produit.');
      return;
    }
    const next = readBusinessStore();
    if (editingId) {
      next.products = next.products.map((product) => product.id === editingId ? { ...product, name: draft.name.trim(), category: draft.category, priceCDF: price, stock } : product);
    } else {
      next.products.unshift({ id: createLocalId('product'), ownerUserId: currentUser.id, eventId: activeLink.eventId, name: draft.name.trim(), category: draft.category.trim() || 'AUTRE', priceCDF: price, stock, active: true, grossCDF: 0, soldCount: 0 });
    }
    persist(next);
    setDraft(EMPTY_PRODUCT);
    setEditingId('');
    setNotice(editingId ? 'Produit modifié.' : 'Produit ajouté au catalogue.');
  };

  const editProduct = (product: StandProduct) => {
    setEditingId(product.id);
    setDraft({ name: product.name, category: product.category, priceCDF: String(product.priceCDF), stock: String(product.stock) });
  };

  const deleteProduct = (productId: string) => {
    const next = readBusinessStore();
    next.products = next.products.filter((product) => product.id !== productId);
    persist(next);
    setNotice('Produit supprimé du catalogue.');
  };

  const toggleOpen = () => {
    if (!activeLink) return;
    const next = readBusinessStore();
    const key = `${currentUser.id}:${activeLink.eventId}`;
    next.standOpen[key] = !next.standOpen[key];
    persist(next);
  };

  const requestWithdrawal = () => {
    if (net <= 0) { setNotice('Aucun montant net disponible à retirer.'); return; }
    const next = readBusinessStore();
    next.walletMovements.unshift({ id: createLocalId('withdrawal'), userId: currentUser.id, kind: 'RETRAIT', label: `Demande de retrait · ${linkedEvent?.title || 'Stand'}`, amountCDF: net, direction: 'DÉBIT', status: 'EN ATTENTE', createdAt: new Date().toISOString() });
    persist(next);
    setNotice('Demande de retrait enregistrée en attente de traitement.');
  };

  const sendMessage = (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeLink || !messageText.trim()) return;
    const next = readBusinessStore();
    next.messages.unshift({ id: createLocalId('message'), eventId: activeLink.eventId, senderUserId: currentUser.id, senderName: currentUser.name, recipientUserId: activeLink.organizerUserId, recipientRole: 'ORGANIZER', kind: 'MESSAGE', subject: `Message du stand · ${activeLink.standName}`, body: messageText.trim(), createdAt: new Date().toISOString() });
    persist(next);
    setMessageText('');
    setNotice('Message envoyé à l’organisateur.');
  };

  const eventOptions = events.filter((event) => event.isActive);
  const myMessages = store.messages.filter((message) => message.recipientUserId === currentUser.id || (message.senderUserId === currentUser.id && message.recipientRole === 'ORGANIZER'));

  return (
    <div className="space-y-4">
      <section className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div><p className="text-[10px] uppercase tracking-[0.08em] text-[#A3A3A3]">Espace marchand officiel</p><h1 className="rf-h1 mt-1 text-white">{activeLink?.standName || 'Mon stand'}</h1><p className="mt-1 text-xs text-[#A3A3A3]">{currentUser.name} · Catalogue, ventes et rattachements Radar</p></div>
          <button type="button" onClick={toggleOpen} disabled={!activeLink} aria-pressed={standOpen} className={`rounded-full px-4 py-2 text-xs font-semibold ${standOpen ? 'bg-[#22C55E] text-[#0A0A0A]' : 'border border-[#2B2B2B] bg-[#0A0A0A] text-white'} disabled:opacity-40`}>{standOpen ? 'Stand ouvert · Fermer' : 'Stand fermé · Ouvrir'}</button>
        </div>
        {acceptedLinks.length > 1 && <label className="mt-4 block max-w-xl text-xs text-[#A3A3A3]">Événement rattaché<select value={activeLink?.eventId || ''} onChange={(event) => setActiveEventId(event.target.value)} className="mt-1 w-full rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3 py-2.5 text-sm text-white">{acceptedLinks.map((link) => <option key={link.id} value={link.eventId}>{events.find((event) => event.id === link.eventId)?.title || link.standName}</option>)}</select></label>}
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[['CA brut encaissé', formatCDF(gross)], ['Commission', `${formatCDF(commission)} · ${activeLink?.commissionRate ?? 0}%`], ['Net marchand', formatCDF(gross - commission)], ['Ventes réalisées', String(sold)]].map(([label, value]) => <div key={label} className="rounded-2xl border border-[#2B2B2B] bg-[#0A0A0A] p-4"><p className="text-[10px] uppercase tracking-wide text-[#A3A3A3]">{label}</p><p className="mt-2 text-lg font-semibold text-white tnum">{value}</p></div>)}
        </div>
        <div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={() => downloadCsv('radar-standier.csv', [['Produit', 'Catégorie', 'Prix FC', 'Stock', 'Ventes', 'CA brut FC'], ...myProducts.map((product) => [product.name, product.category, product.priceCDF, product.stock, product.soldCount, product.grossCDF])])} className="btn-rf-secondary text-xs"><Download className="h-4 w-4 text-[#FF2E4D]" /> Exporter mes données</button><button type="button" onClick={requestWithdrawal} disabled={!activeLink || net <= 0} className="btn-rf-primary text-xs"><WalletCards className="h-4 w-4" /> Retirer {formatCDF(net)}</button></div>
      </section>

      {!activeLink && (
        <section className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6 space-y-4">
          <div><h2 className="rf-h2 text-white">Demander un rattachement</h2><p className="mt-1 text-xs text-[#A3A3A3]">Choisis un événement publié dans RADAR FEVER pour envoyer ta demande à son organisateur.</p></div>
          <form onSubmit={submitRequest} className="grid gap-3 md:grid-cols-3">
            <input required value={standName} onChange={(event) => setStandName(event.target.value)} placeholder="Nom du stand" className="rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3 py-3 text-sm text-white placeholder:text-[#A3A3A3]" />
            <select required value={eventForRequest} onChange={(event) => setEventForRequest(event.target.value)} className="rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3 py-3 text-sm text-white"><option value="">Choisir un événement</option>{eventOptions.map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}</select>
            <button type="submit" className="btn-rf-primary text-xs"><Plus className="h-4 w-4" /> Envoyer la demande</button>
          </form>
          {myRequests.length > 0 && <div className="space-y-2">{myRequests.map((request) => <div key={request.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] p-3 text-xs"><span className="text-white">{request.standName} · {events.find((event) => event.id === request.eventId)?.title || 'Événement'}</span><span className={request.status === 'ACCEPTÉ' ? 'text-[#22C55E]' : 'text-[#FFB020]'}>{request.status}</span></div>)}</div>}
        </section>
      )}

      {activeLink && (
        <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(300px,0.75fr)]">
          <div className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="rf-h2 text-white">Catalogue des produits</h2><p className="mt-1 text-xs text-[#A3A3A3]">Chaque produit reçoit un QR partageable.</p></div><span className="text-xs text-[#A3A3A3]">{myProducts.length} produits</span></div>
            <form onSubmit={saveProduct} className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              <input required value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="Nom du produit" className="rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3 py-2.5 text-xs text-white placeholder:text-[#A3A3A3]" />
              <input value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })} placeholder="Catégorie" className="rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3 py-2.5 text-xs text-white placeholder:text-[#A3A3A3]" />
              <input required type="number" min="100" value={draft.priceCDF} onChange={(event) => setDraft({ ...draft, priceCDF: event.target.value })} placeholder="Prix FC" className="rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3 py-2.5 text-xs text-white placeholder:text-[#A3A3A3]" />
              <input required type="number" min="0" value={draft.stock} onChange={(event) => setDraft({ ...draft, stock: event.target.value })} placeholder="Stock" className="rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] px-3 py-2.5 text-xs text-white placeholder:text-[#A3A3A3]" />
              <button type="submit" className="btn-rf-primary text-xs sm:col-span-2 xl:col-span-4"><PackagePlus className="h-4 w-4" />{editingId ? 'Enregistrer le produit' : 'Ajouter un produit'}</button>
            </form>
            {myProducts.length === 0 ? <p className="rounded-2xl border border-[#2B2B2B] bg-[#0A0A0A] p-6 text-center text-xs text-[#A3A3A3]">Le catalogue de ce stand est vide.</p> : <div className="grid gap-3 md:grid-cols-2">{myProducts.map((product) => <article key={product.id} className="rounded-2xl border border-[#2B2B2B] bg-[#0A0A0A] p-4"><div className="flex justify-between gap-3"><div><h3 className="text-sm font-semibold text-white">{product.name}</h3><p className="mt-1 text-[11px] text-[#A3A3A3]">Stock : {product.stock} · {product.category}</p></div><strong className="text-sm text-white tnum">{formatCDF(product.priceCDF)}</strong></div><div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={() => setQrProduct(product)} className="btn-rf-secondary text-[11px]"><QrCode className="h-3.5 w-3.5 text-[#FF2E4D]" /> Code QR</button><button type="button" onClick={() => editProduct(product)} className="btn-rf-secondary text-[11px]"><Pencil className="h-3.5 w-3.5" /> Modifier</button><button type="button" onClick={() => deleteProduct(product.id)} className="btn-rf-secondary text-[11px]"><Trash2 className="h-3.5 w-3.5 text-[#FF2E4D]" /> Supprimer</button></div></article>)}</div>}
          </div>
          <div className="space-y-4">
            <form onSubmit={sendMessage} className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 space-y-3"><h2 className="rf-h2 text-white">Écrire à l’organisateur</h2><p className="text-xs text-[#A3A3A3]">Événement : {linkedEvent?.title}</p><textarea required rows={4} value={messageText} onChange={(event) => setMessageText(event.target.value)} placeholder="Message concernant le stand" className="w-full rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] p-3 text-sm text-white placeholder:text-[#A3A3A3]" /><button type="submit" className="btn-rf-secondary text-xs"><MessageSquare className="h-4 w-4 text-[#FF2E4D]" /> Envoyer un message</button></form>
            <section className="rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 space-y-3"><h2 className="rf-h2 text-white">Messages &amp; demandes</h2>{myMessages.length === 0 ? <p className="text-xs text-[#A3A3A3]">Aucun message reçu.</p> : myMessages.slice(0, 8).map((message) => <div key={message.id} className="rounded-xl border border-[#2B2B2B] bg-[#0A0A0A] p-3"><p className="text-xs font-semibold text-white">{message.subject}</p><p className="mt-1 text-[11px] text-[#A3A3A3]">{message.body}</p></div>)}</section>
          </div>
        </section>
      )}

      {notice && <div role="status" className="rounded-xl border border-[#2B2B2B] bg-[#111111] p-3 text-xs text-white">{notice}</div>}
      {qrProduct && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" role="dialog" aria-modal="true" aria-label="Code QR produit"><div className="w-full max-w-sm rounded-3xl border border-[#2B2B2B] bg-[#1A1A1A] p-5 text-center"><h2 className="rf-h2 text-white">{qrProduct.name}</h2><p className="mt-1 text-xs text-[#A3A3A3]">{formatCDF(qrProduct.priceCDF)}</p>{qrImage && <img src={qrImage} alt={`QR produit ${qrProduct.name}`} className="mx-auto mt-4 h-56 w-56 rounded-xl bg-white p-2" />}<p className="mt-2 break-all text-[10px] text-[#A3A3A3]">radarfever://product/{qrProduct.id}</p><div className="mt-4 flex justify-center gap-2"><button type="button" onClick={async () => { await navigator.clipboard?.writeText(`radarfever://product/${qrProduct.id}`); setNotice('Code produit copié.'); }} className="btn-rf-secondary text-xs">Copier le code</button><button type="button" onClick={() => setQrProduct(null)} className="btn-rf-primary text-xs">Fermer</button></div></div></div>}
    </div>
  );
};
