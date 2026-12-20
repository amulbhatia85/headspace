export const COURT_IDS = ['courtyard', 'beach', 'neon', 'snow', 'stadium'] as const;
export type CourtId = typeof COURT_IDS[number];

export interface Music { bpm: number; roots: number[]; minor: boolean; lead: OscillatorType; drums: 0 | 1 | 2; arp: number[] }

export interface CourtInfo {
  id: CourtId;
  name: string;
  text: string;
  // Dark courts switch the on-court text to light.
  dark: boolean;
  sky: string;
  shadow: string;
  label: string;
  fans: string[];
  skins: string[];
  board: string;
  boardEdge: string;
  netRope: string;
  netShade: string;
  netMesh: string;
  netTape: string;
  sideNet: string;
  sideNetEdge: string;
  bounds: string;
  dust: string;
  music: Music;
}

const SKINS = ['#efd0ad', '#dcb48f', '#b98560', '#8d5d3f'];

export const COURTS: Record<CourtId, CourtInfo> = {
  courtyard: {
    id: 'courtyard', name: 'The Courtyard', text: 'Good weather. Great rallies.', dark: false,
    sky: '#f1f2e5', shadow: '#6f5e4130', label: '#7e664d',
    fans: ['#8fa47c', '#c9a27d', '#a9b98f', '#d3b48d', '#7f977a', '#c48f73'], skins: SKINS, board: '#4f6f55', boardEdge: '#dbe6ad',
    netRope: '#5d7b5c', netShade: '#456749', netMesh: '#a6bb8e', netTape: '#e7e4be', sideNet: '#e9f3e6a6', sideNetEdge: '#7f9c83', bounds: '#3c584526', dust: '#f7e8cc',
    music: { bpm: 96, roots: [48, 45, 41, 43], minor: false, lead: 'triangle', drums: 1, arp: [0, 7, 12, 16, 12, 7, 4, 7] },
  },
  beach: {
    id: 'beach', name: 'Sunset Beach', text: 'Golden hour. Sand in your shoes.', dark: true,
    sky: '#54407f', shadow: '#7a4a3a45', label: '#7c4f3a',
    fans: ['#e9705a', '#f3b24f', '#5fb0a8', '#f0e3c0', '#b85c8e', '#6a7fc4'], skins: SKINS, board: '#2f7f86', boardEdge: '#ffe2a6',
    netRope: '#d98b4a', netShade: '#a9602f', netMesh: '#f6cf94', netTape: '#fff0cf', sideNet: '#ffe9d066', sideNetEdge: '#ffd9ad', bounds: '#3a204a38', dust: '#f6dcae',
    music: { bpm: 104, roots: [45, 41, 48, 43], minor: false, lead: 'sine', drums: 1, arp: [0, 4, 7, 12, 16, 12, 7, 4] },
  },
  neon: {
    id: 'neon', name: 'Neon City', text: 'Rooftop court. The rain makes it shine.', dark: true,
    sky: '#120f2c', shadow: '#05040f70', label: '#b7b4ea',
    fans: ['#4b3f8f', '#7a3f8c', '#2f6f95', '#5a4fb0', '#8c3f70', '#3d5aa0'], skins: ['#a98fb5', '#8d74a3', '#c0a2b8', '#6d5688'], board: '#1b1740', boardEdge: '#38e0e8',
    netRope: '#3b2f78', netShade: '#271e57', netMesh: '#7a66e0', netTape: '#ff5fc1', sideNet: '#58d8ff2e', sideNetEdge: '#4fe3ef', bounds: '#04031055', dust: '#8fe9f5',
    music: { bpm: 118, roots: [45, 41, 36, 43], minor: true, lead: 'sawtooth', drums: 2, arp: [0, 12, 7, 12, 3, 12, 7, 15] },
  },
  snow: {
    id: 'snow', name: 'Frost Peak', text: 'Thin air. Warm gloves.', dark: false,
    sky: '#8fbfe2', shadow: '#3c648a3a', label: '#4b7290',
    fans: ['#c8504a', '#3f7fae', '#e2b04a', '#4f8d74', '#8a5fa5', '#e9e4da'], skins: SKINS, board: '#2f5f86', boardEdge: '#ffffff',
    netRope: '#4f7fa6', netShade: '#37618a', netMesh: '#a9cfe8', netTape: '#ffffff', sideNet: '#ffffff80', sideNetEdge: '#7fb0d0', bounds: '#2a56782b', dust: '#ffffff',
    music: { bpm: 88, roots: [43, 48, 45, 50], minor: false, lead: 'sine', drums: 0, arp: [0, 7, 14, 12, 16, 12, 7, 14] },
  },
  stadium: {
    id: 'stadium', name: 'Grand Arena', text: 'Full house. Big lights.', dark: true,
    sky: '#0e1a30', shadow: '#0a1c3660', label: '#e6eefc',
    fans: ['#d9513f', '#e8a33c', '#3f8fc9', '#e9ecf2', '#4da676', '#8a67c9'], skins: SKINS, board: '#c4432f', boardEdge: '#ffd98a',
    netRope: '#e3e8f0', netShade: '#aab6c9', netMesh: '#7d8ca6', netTape: '#f0a63a', sideNet: '#d7ecff38', sideNetEdge: '#a9cdf0', bounds: '#060d1c4d', dust: '#cfe2ff',
    music: { bpm: 126, roots: [40, 43, 48, 47], minor: true, lead: 'square', drums: 2, arp: [0, 7, 12, 7, 3, 7, 12, 10] },
  },
};

export const isCourtId = (value: unknown): value is CourtId => COURT_IDS.includes(value as CourtId);
