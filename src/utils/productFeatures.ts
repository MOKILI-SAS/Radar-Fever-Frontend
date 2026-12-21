// Les fonctions de portefeuille restent disponibles dans le parcours de démonstration.
export const CASHLESS_ENABLED = true;
export const CASHLESS_EVENT_IDS: readonly string[] = [];
export const cashlessAvailable = () => CASHLESS_ENABLED || CASHLESS_EVENT_IDS.length > 0;
export const cashlessForEvent = (id: string) => CASHLESS_ENABLED || CASHLESS_EVENT_IDS.includes(id);

export const FEATURED_EVENT_IDS = ['evt-afro-house', 'evt-congo-fever-fest', 'evt-ndombolo-bandal'];
