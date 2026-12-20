export const HELMET_IDS = ['oni', 'skull', 'titan', 'drake', 'gladiator', 'warlord', 'nitro', 'magma', 'sentinel', 'shark', 'knight'] as const;
export type HelmetId = typeof HELMET_IDS[number];
export type HelmetChoice = HelmetId | 'none';

// Helmets replace the face. Like characters, they never change the physics.
export interface HelmetInfo { id: HelmetId; name: string; style: string; text: string; main: string; dark: string; accent: string }

export const HELMETS: Record<HelmetId, HelmetInfo> = {
  oni: { id: 'oni', name: 'Demon Ronin', style: 'Aggressive', text: 'Lacquered armour behind a fanged red war mask.', main: '#8f141b', dark: '#150607', accent: '#ffb020' },
  skull: { id: 'skull', name: 'Bonebreaker', style: 'Dangerous', text: 'A cracked skull, an iron jaw and far too many spikes.', main: '#4d6152', dark: '#101713', accent: '#5dff8a' },
  titan: { id: 'titan', name: 'Titan Mech', style: 'Robotic', text: 'Battle plating with a burning visor. Keep clear of the fins.', main: '#59636f', dark: '#14181d', accent: '#ff9a2a' },
  drake: { id: 'drake', name: 'Night Drake', style: 'Beast', text: 'Black scales, swept horns and teeth on both sides.', main: '#7a1620', dark: '#120709', accent: '#ffb52a' },
  gladiator: { id: 'gladiator', name: 'Gladiator', style: 'Ancient', text: 'Polished bronze and a blood-red crest for the arena.', main: '#a5672a', dark: '#2c1607', accent: '#ffd98a' },
  warlord: { id: 'warlord', name: 'Horned Warlord', style: 'Aggressive', text: 'Iron, gold and great curved horns. Mind the doorway.', main: '#4f6b86', dark: '#10181f', accent: '#8fe0ff' },
  nitro: { id: 'nitro', name: 'Nitro', style: 'Street racer', text: 'Mirror visor, light strips and no speed limit.', main: '#a81f6c', dark: '#16081a', accent: '#ff6cc0' },
  magma: { id: 'magma', name: 'Magma Core', style: 'Dangerous', text: 'Volcanic rock, still melting. Do not touch.', main: '#b93a10', dark: '#1d0b06', accent: '#ffc23a' },
  sentinel: { id: 'sentinel', name: 'Sentinel', style: 'Robotic', text: 'One red eye that never loses sight of the ball.', main: '#8e9aa6', dark: '#1a2027', accent: '#ff5a4a' },
  shark: { id: 'shark', name: 'Great White', style: 'Beast', text: 'Two rows of teeth, and it can smell match point.', main: '#2f6f96', dark: '#0b2333', accent: '#9fe0ff' },
  knight: { id: 'knight', name: 'Dark Knight', style: 'Armoured', text: 'Black steel, gold wings and violet eyes behind the visor.', main: '#4a3a7a', dark: '#100c20', accent: '#b98bff' },
};

export const isHelmetChoice = (value: unknown): value is HelmetChoice => value === 'none' || HELMET_IDS.includes(value as HelmetId);
