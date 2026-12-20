export const POWER_IDS = ['fire', 'freeze', 'giant', 'curve', 'shield', 'gravity'] as const;
export type PowerId = typeof POWER_IDS[number];

export interface PowerInfo { id: PowerId; name: string; text: string; counter: string; color: string }

export const POWERS: Record<PowerId, PowerInfo> = {
  fire: { id: 'fire', name: 'Fire Smash', text: 'Your next hit is a blazing smash, even from the ground.', counter: 'Smash, set or dash into it. A plain header gets knocked back.', color: '#d9512c' },
  freeze: { id: 'freeze', name: 'Freeze', text: 'An ice wave runs along the floor. A frozen rival is slow and can only bump the ball up.', counter: 'Jump over the wave. If caught, tap fast to break free.', color: '#3f97c4' },
  giant: { id: 'giant', name: 'Giant Head', text: 'Your head grows for 7 seconds. You run a little slower.', counter: 'Aim wide, or pop it with a perfect smash.', color: '#b8821b' },
  curve: { id: 'curve', name: 'Curve Ball', text: 'Your next hit bends and drops short. Run forward to send it deep.', counter: 'A purple trail means it will bend. Wait, then dash.', color: '#8656bd' },
  shield: { id: 'shield', name: 'Shield', text: 'Bounces the ball off your floor for 12 seconds. Each save costs 5.', counter: 'A perfect smash or Fire Smash breaks through.', color: '#23857f' },
  gravity: { id: 'gravity', name: 'Low Gravity', text: 'Your half floats for 7 seconds. You move faster, jump higher and blaze every hit in the air.', counter: 'Get back early, then set or dash into their smashes.', color: '#5666c4' },
};

export const isPowerId = (value: unknown): value is PowerId => POWER_IDS.includes(value as PowerId);

// Charge earned by each kind of hit. A full meter is 100.
export const CHARGE = { head: 9, set: 7, smash: 13, perfect: 22, save: 20, conceded: 12 } as const;

export const POWER_RULES = {
  armedTime: 6,
  fireSpeed: 900,
  waveSpeed: 1050,
  frozenTime: 3.2,
  thaw: 0.13,
  giantTime: 7,
  giantScale: 1.6,
  giantSpeed: 0.95,
  fireDive: 1400,
  curveSpeed: 860,
  curveForce: 8000,
  curveDrop: 1600,
  curveLift: 760,
  shieldTime: 12,
  shieldCost: 5,
  gravityTime: 7,
  gravitySpeed: 1.3,
  gravityScale: 0.45,
  refund: 60,
} as const;
