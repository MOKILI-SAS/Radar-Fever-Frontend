import { APP_STATE_KEY, getAppStorage, IS_PRESENTATION_MODE } from './appMode';

export type WalletMovementKind = 'RECHARGE' | 'TICKET' | 'PRODUIT' | 'TRANSFERT' | 'RETRAIT';
export type WalletMovementStatus = 'CONFIRMÉ' | 'EN ATTENTE';

export interface WalletMovement {
  id: string;
  userId: string;
  kind: WalletMovementKind;
  label: string;
  amountCDF: number;
  status: WalletMovementStatus;
  direction: 'CRÉDIT' | 'DÉBIT';
  createdAt: string;
  counterparty?: string;
}

export interface StandProduct {
  id: string;
  ownerUserId: string;
  eventId: string;
  name: string;
  category: string;
  priceCDF: number;
  stock: number;
  active: boolean;
  grossCDF: number;
  soldCount: number;
}

export interface StandRequest {
  id: string;
  eventId: string;
  organizerUserId: string;
  standierUserId: string;
  standName: string;
  contact: string;
  status: 'EN_ATTENTE' | 'ACCEPTÉ' | 'REFUSÉ' | 'RETIRÉ';
  commissionRate: number;
  createdAt: string;
}

export interface DashboardMessage {
  id: string;
  eventId: string;
  senderUserId: string;
  senderName: string;
  recipientUserId?: string;
  recipientRole: 'FESTIVALIER' | 'ORGANIZER' | 'DJ' | 'STANDIER';
  kind: 'FEEDBACK' | 'MESSAGE' | 'DEMANDE_STAND';
  subject: string;
  body: string;
  createdAt: string;
}

export interface BusinessDashboardStore {
  walletMovements: WalletMovement[];
  products: StandProduct[];
  standRequests: StandRequest[];
  messages: DashboardMessage[];
  eventFollowers: Record<string, string[]>;
  standOpen: Record<string, boolean>;
}

const STORE_KEY = IS_PRESENTATION_MODE ? 'radar_fever_presentation_business_v1' : 'radar_fever_business_v1';

export const createLocalId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function readBusinessStore(): BusinessDashboardStore {
  try {
    const raw = getAppStorage().getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<BusinessDashboardStore>;
      return {
        walletMovements: parsed.walletMovements || [],
        products: parsed.products || [],
        standRequests: parsed.standRequests || [],
        messages: parsed.messages || [],
        eventFollowers: parsed.eventFollowers || {},
        standOpen: parsed.standOpen || {}
      };
    }
  } catch {
    // Dashboard preview remains usable when browser storage is unavailable.
  }
  return { walletMovements: [], products: [], standRequests: [], messages: [], eventFollowers: {}, standOpen: {} };
}

export function findLocalAccount(identifier: string): { id: string; roles: string[] } | null {
  try {
    const normalized = identifier.trim();
    const key = normalized.includes('@')
      ? `email:${normalized.toLowerCase()}`
      : `phone:${normalized.replace(/\D/g, '')}`;
    const raw = getAppStorage().getItem(`${APP_STATE_KEY}_role_index`);
    const index = raw ? JSON.parse(raw) as Record<string, { id: string; roles: string[] }> : {};
    return index[key] || null;
  } catch {
    return null;
  }
}

export function getWalletBalance(store: BusinessDashboardStore, userId: string): number {
  return store.walletMovements
    .filter((movement) => movement.userId === userId && movement.status === 'CONFIRMÉ')
    .reduce((balance, movement) => balance + (movement.direction === 'CRÉDIT' ? movement.amountCDF : -movement.amountCDF), 0);
}

export function writeBusinessStore(store: BusinessDashboardStore): void {
  try {
    getAppStorage().setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    // Avoid breaking the interface when storage is unavailable.
  }
}

export function formatCDF(amount: number): string {
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(Math.max(0, amount)) + ' FC';
}

export function downloadCsv(filename: string, rows: Array<Array<string | number>>): void {
  const content = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(';')).join('\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8' }));
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}
