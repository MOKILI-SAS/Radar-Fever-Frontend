// Utilitaires de formatage RADAR FEVER (FC / USD & Dates Kinshasa)

const configuredRate = Number(import.meta.env.VITE_CDF_PER_USD || 2850);
export const EXCHANGE_RATE_CDF = Number.isFinite(configuredRate) && configuredRate > 0 ? configuredRate : 2850;

export function formatCDF(amountCDF: number): string {
  return `${Math.round(amountCDF).toLocaleString('fr-FR').replace(/\u202f/g, ' ')} FC`;
}

export function formatUSD(amountUSD: number): string {
  return `$${Number(amountUSD).toFixed(amountUSD % 1 === 0 ? 0 : 2)}`;
}

export function convertUSDToCDF(amountUSD: number): number {
  return Math.round(amountUSD * EXCHANGE_RATE_CDF);
}

export function convertCDFToUSD(amountCDF: number): number {
  return Math.round(amountCDF / EXCHANGE_RATE_CDF * 100) / 100;
}

export function formatTimeHHMM(isoDate?: string): string {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

export function generateUniqueQRToken(prefix = 'RF'): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let part1 = '';
  let part2 = '';
  for (let i = 0; i < 4; i++) {
    part1 += chars[Math.floor(Math.random() * chars.length)];
    part2 += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${part1}-${part2}`;
}
