import { useState } from 'react';
import { POWER_IDS, POWERS, type PowerId } from '../game/powers';
import { Icon } from './Icons';

interface Props {
  on: boolean;
  picks: [PowerId, PowerId];
  onToggle?: (on: boolean) => void;
  onPick: (side: 0 | 1, power: PowerId) => void;
  twoPlayers?: boolean;
}

export function PowerPicker({ on, picks, onToggle, onPick, twoPlayers = false }: Props) {
  const [side, setSide] = useState<0 | 1>(0);
  const info = POWERS[picks[side]];
  return <section className="power-picker" aria-label="Powers">
    <header>
      {twoPlayers && on
        ? <div className="picker-tabs" role="group" aria-label="Choose a power for">
          <button aria-pressed={side === 0} onClick={() => setSide(0)}>Your power</button>
          <button aria-pressed={side === 1} onClick={() => setSide(1)}>Player 2&apos;s power</button>
        </div>
        : <strong>{on ? 'Your power' : 'Classic, no powers'}</strong>}
      {onToggle && <label className="power-switch"><input type="checkbox" role="switch" checked={on} onChange={(event) => onToggle(event.target.checked)} /><i aria-hidden="true" /><span>Powers</span></label>}
    </header>
    {on && <>
      <div className="power-grid">{POWER_IDS.map((id) => <button key={id} aria-pressed={picks[side] === id} onClick={() => onPick(side, id)} style={{ '--power': POWERS[id].color } as React.CSSProperties}><Icon name={id} size={22} /><span>{POWERS[id].name}</span></button>)}</div>
      <p aria-live="polite"><strong>{info.text}</strong><br />Counter: {info.counter}</p>
    </>}
  </section>;
}
