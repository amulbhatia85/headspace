export const ARENA_IDS = ['courtyard', 'beach', 'neon', 'snow', 'stadium'] as const;
// The world tour: one court per country, painted in countries.ts.
export const COUNTRY_IDS = ['india', 'japan', 'brazil', 'usa', 'uk', 'france', 'egypt', 'china', 'italy', 'kenya'] as const;
export const COURT_IDS = [...ARENA_IDS, ...COUNTRY_IDS] as const;
export type CountryId = typeof COUNTRY_IDS[number];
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
  india: {
    id: 'india', name: 'India', text: 'Dawn at the Taj Mahal.', dark: false,
    sky: '#f3cfa8', shadow: '#6e2a1238', label: '#7e3820',
    fans: ['#ff9933', '#ffffff', '#138808', '#e63e6d', '#f6c21a', '#2e6bd6'], skins: SKINS, board: '#138808', boardEdge: '#ff9933',
    netRope: '#7e3820', netShade: '#5e2a18', netMesh: '#e8b48a', netTape: '#fff3e2', sideNet: '#fff3e266', sideNetEdge: '#e8b48a', bounds: '#6e2a1222', dust: '#f0c49a',
    music: { bpm: 100, roots: [50, 50, 48, 50], minor: false, lead: 'sawtooth', drums: 1, arp: [0, 1, 4, 7, 12, 7, 4, 1] },
  },
  japan: {
    id: 'japan', name: 'Japan', text: 'Mount Fuji in cherry season.', dark: false,
    sky: '#f4c3b2', shadow: '#6b4a3a30', label: '#6b4a3a',
    fans: ['#d23d2a', '#ffffff', '#2a1d1d', '#f4b2c6', '#3a5a8a', '#e8b04a'], skins: SKINS, board: '#d23d2a', boardEdge: '#ffffff',
    netRope: '#2a1d1d', netShade: '#d23d2a', netMesh: '#f4b2c6', netTape: '#ffffff', sideNet: '#ffffff66', sideNetEdge: '#e6a7b6', bounds: '#5a3a2a22', dust: '#f7d8c8',
    music: { bpm: 84, roots: [45, 41, 43, 45], minor: true, lead: 'triangle', drums: 0, arp: [0, 1, 5, 7, 8, 12, 8, 5] },
  },
  brazil: {
    id: 'brazil', name: 'Brazil', text: 'Sugarloaf and the bay of Rio.', dark: false,
    sky: '#79c4f0', shadow: '#2a3a2a30', label: '#2a5a3a',
    fans: ['#009c3b', '#ffdf00', '#002776', '#ffffff', '#e8553b', '#3fa4e8'], skins: SKINS, board: '#009c3b', boardEdge: '#ffdf00',
    netRope: '#002776', netShade: '#00174a', netMesh: '#3f8ad8', netTape: '#ffdf00', sideNet: '#ffffff66', sideNetEdge: '#ffdf00', bounds: '#00274d20', dust: '#f8f2e6',
    music: { bpm: 112, roots: [43, 48, 45, 50], minor: false, lead: 'triangle', drums: 2, arp: [0, 4, 7, 9, 12, 9, 7, 4] },
  },
  usa: {
    id: 'usa', name: 'USA', text: 'New York at dusk.', dark: true,
    sky: '#363672', shadow: '#0a0c2060', label: '#f6e3c8',
    fans: ['#b22234', '#ffffff', '#3c3b6e', '#f2a541', '#5fa0d8', '#e8e8e8'], skins: SKINS, board: '#3c3b6e', boardEdge: '#b22234',
    netRope: '#e9e7f0', netShade: '#a9a8c4', netMesh: '#5c5b8e', netTape: '#b22234', sideNet: '#d7d6ff38', sideNetEdge: '#a9a8e0', bounds: '#05061a4d', dust: '#e8c69a',
    music: { bpm: 98, roots: [41, 46, 43, 48], minor: false, lead: 'square', drums: 2, arp: [0, 4, 7, 10, 12, 10, 7, 4] },
  },
  uk: {
    id: 'uk', name: 'United Kingdom', text: 'Westminster, with a light drizzle.', dark: false,
    sky: '#c3ccd4', shadow: '#2a3a2a30', label: '#2c4a3a',
    fans: ['#012169', '#c8102e', '#ffffff', '#5a6a7a', '#2a7a4a', '#e8d8b8'], skins: SKINS, board: '#012169', boardEdge: '#ffffff',
    netRope: '#ffffff', netShade: '#c9ccd6', netMesh: '#9aa3b4', netTape: '#c8102e', sideNet: '#ffffff70', sideNetEdge: '#cfd8e0', bounds: '#1a2a3a22', dust: '#e8f0e0',
    music: { bpm: 120, roots: [43, 48, 50, 43], minor: false, lead: 'sawtooth', drums: 1, arp: [0, 7, 12, 7, 4, 7, 12, 16] },
  },
  france: {
    id: 'france', name: 'France', text: 'Paris, under the tower lights.', dark: true,
    sky: '#2e3378', shadow: '#1a0a0a55', label: '#fff0e0',
    fans: ['#0055a4', '#ffffff', '#ef4135', '#2a2a3a', '#e8c06a', '#8a6ab0'], skins: SKINS, board: '#0055a4', boardEdge: '#ef4135',
    netRope: '#3a2a5a', netShade: '#241a40', netMesh: '#8a76c4', netTape: '#ffffff', sideNet: '#ffd9b038', sideNetEdge: '#e8b47a', bounds: '#1a0a1a40', dust: '#e8a07a',
    music: { bpm: 92, roots: [45, 50, 52, 45], minor: true, lead: 'square', drums: 0, arp: [0, 3, 7, 12, 7, 3, 7, 15] },
  },
  egypt: {
    id: 'egypt', name: 'Egypt', text: 'The pyramids of Giza at noon.', dark: false,
    sky: '#f6cc88', shadow: '#7a4a2a30', label: '#7a4a22',
    fans: ['#ce1126', '#ffffff', '#1a1a1a', '#e8b04a', '#2a8a8a', '#c9a06a'], skins: SKINS, board: '#1a1a1a', boardEdge: '#e8b04a',
    netRope: '#9a6830', netShade: '#7a4a22', netMesh: '#e8c48a', netTape: '#ce1126', sideNet: '#fff6e266', sideNetEdge: '#e8c48a', bounds: '#7a4a2222', dust: '#f2d6a8',
    music: { bpm: 104, roots: [50, 50, 48, 50], minor: true, lead: 'sawtooth', drums: 1, arp: [0, 1, 4, 5, 7, 8, 7, 4] },
  },
  china: {
    id: 'china', name: 'China', text: 'The Great Wall in the morning mist.', dark: false,
    sky: '#dfe6dc', shadow: '#3a2a2a30', label: '#6a1812',
    fans: ['#de2910', '#ffde00', '#8a1a12', '#2f5a4c', '#e8d8b8', '#c9302a'], skins: SKINS, board: '#de2910', boardEdge: '#ffde00',
    netRope: '#6a1812', netShade: '#4a100c', netMesh: '#e8a070', netTape: '#ffde00', sideNet: '#fff6e266', sideNetEdge: '#e8c46a', bounds: '#3a0a0a20', dust: '#f0d8c0',
    music: { bpm: 90, roots: [48, 45, 43, 48], minor: false, lead: 'triangle', drums: 0, arp: [0, 2, 4, 7, 9, 12, 9, 7] },
  },
  italy: {
    id: 'italy', name: 'Italy', text: 'Late afternoon at the Colosseum.', dark: false,
    sky: '#cfd9de', shadow: '#5a3a2a30', label: '#5a3020',
    fans: ['#009246', '#ffffff', '#ce2b37', '#2a5ab0', '#e8b04a', '#5a3a2a'], skins: SKINS, board: '#009246', boardEdge: '#ffffff',
    netRope: '#ce2b37', netShade: '#8a1a22', netMesh: '#e8a0a0', netTape: '#ffffff', sideNet: '#ffffff66', sideNetEdge: '#e8c8a8', bounds: '#5a2a1a20', dust: '#f6dcc0',
    music: { bpm: 100, roots: [45, 40, 45, 52], minor: true, lead: 'triangle', drums: 1, arp: [0, 3, 7, 12, 15, 12, 7, 3] },
  },
  kenya: {
    id: 'kenya', name: 'Kenya', text: 'Savanna sunset below Kilimanjaro.', dark: false,
    sky: '#f6b35c', shadow: '#5a2a1430', label: '#6a2c14',
    fans: ['#006600', '#bb0000', '#000000', '#ffffff', '#f2a541', '#c9802a'], skins: SKINS, board: '#000000', boardEdge: '#bb0000',
    netRope: '#3b2a1c', netShade: '#1f140c', netMesh: '#a07a50', netTape: '#ffffff', sideNet: '#fff2e066', sideNetEdge: '#e8b07a', bounds: '#5a2a1422', dust: '#f2c89a',
    music: { bpm: 110, roots: [48, 53, 55, 48], minor: false, lead: 'sine', drums: 2, arp: [0, 4, 7, 12, 14, 12, 7, 4] },
  },
};

export const isCountry = (id: CourtId): id is CountryId => (COUNTRY_IDS as readonly string[]).includes(id);
export const isCourtId = (value: unknown): value is CourtId => COURT_IDS.includes(value as CourtId);
