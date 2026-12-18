export const IS_PRESENTATION_MODE = import.meta.env.VITE_PRESENTATION_MODE === 'true';

export const APP_STATE_KEY = IS_PRESENTATION_MODE
  ? 'radar_fever_presentation_v1'
  : 'radar_fever_state_v1';

export const getAppStorage = () => IS_PRESENTATION_MODE ? window.sessionStorage : window.localStorage;

export const PRESENTATION_ROLES = ['FESTIVALIER', 'ORGANIZER', 'DJ', 'STANDIER'] as const;
export type PresentationRole = typeof PRESENTATION_ROLES[number];
