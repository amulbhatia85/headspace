import { POWERS, type PowerId } from '../game/powers';
import type { Side } from '../game/engine';
import { Icon } from './Icons';

interface Props { powers: [PowerId, PowerId]; meters: [number, number]; local: boolean; ownSide: Side; practice: boolean }

export function PowerBars({ powers, meters, local, ownSide, practice }: Props) {
  const bar = (side: Side) => {
    const info = POWERS[powers[side]];
    const ready = meters[side] >= 100;
    const key = local ? (side === 0 ? 'E' : '/') : side === ownSide ? 'E' : '';
    return <div key={side} className={`power-bar ${side === 1 ? 'is-right' : ''} ${ready ? 'is-ready' : ''}`} style={{ '--power': info.color } as React.CSSProperties}
      role="meter" aria-label={`${info.name} charge`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={meters[side]}>
      <Icon name={info.id} size={15} />
      <span className="power-track"><i style={{ width: `${meters[side]}%` }} /><b>{ready ? 'READY' : info.name}</b></span>
      {ready && key && <kbd>{key}</kbd>}
    </div>;
  };
  return <div className={`power-bars ${practice ? 'is-practice' : ''}`}>{practice ? bar(0) : ([0, 1] as const).map(bar)}</div>;
}
