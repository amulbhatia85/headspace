import type { Controls, Side } from '../game/engine';
import { POWERS, type PowerId } from '../game/powers';
import { Icon } from './Icons';

interface Props {
  local: boolean;
  online?: boolean;
  onlineSide?: Side;
  active: boolean;
  pressed: [Controls, Controls];
  onControl: (side: Side, control: keyof Controls, pressed: boolean) => void;
  onAction: (side: Side) => void;
  onPower: (side: Side) => void;
  powers: [PowerId, PowerId] | null;
  meters: [number, number];
}

export function TouchControls({ local, online = false, onlineSide = 0, active, pressed, onControl, onAction, onPower, powers, meters }: Props) {
  // Touch pads are indexed by controller; online, pad 0 drives your own side.
  const power = (pad: Side) => {
    if (!powers) return null;
    const side = online ? onlineSide : pad;
    const info = POWERS[powers[side]];
    const ready = meters[side] >= 100;
    return <button key="power"
      className={`touch-button power-button ${ready ? 'is-ready' : ''}`}
      style={{ '--power': info.color, '--charge': `${meters[side]}%` } as React.CSSProperties}
      aria-label={`${local ? `Player ${pad + 1} ` : ''}${info.name}, ${ready ? 'ready' : `${meters[side]}% charged`}`}
      disabled={!active || !ready}
      onPointerDown={(event) => { event.preventDefault(); onPower(pad); }}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => { if ((event.code === 'Space' || event.code === 'Enter') && !event.repeat) { event.preventDefault(); event.stopPropagation(); onPower(pad); } }}
    ><Icon name={info.id} size={19} /><span>Power</span></button>;
  };
  const action = (side: Side) => <button key="action"
    className="touch-button action-button"
    aria-label={local ? `Player ${side + 1} smash, dash or set` : 'Smash, dash or set'}
    disabled={!active}
    onPointerDown={(event) => { event.preventDefault(); onAction(side); }}
    onContextMenu={(event) => event.preventDefault()}
    onKeyDown={(event) => { if ((event.code === 'Space' || event.code === 'Enter') && !event.repeat) { event.preventDefault(); event.stopPropagation(); onAction(side); } }}
  ><Icon name="bolt" size={19} /><span>Smash</span></button>;
  const button = (side: Side, control: keyof Controls) => {
    const jump = control === 'jump';
    const action = jump ? 'Jump and head the ball' : `Move ${control}`;
    return <button key={control}
      className={`touch-button ${jump ? 'jump-button' : ''} ${pressed[side][control] ? 'is-pressed' : ''}`}
      aria-label={local ? `Player ${side + 1} ${jump ? 'jump' : `move ${control}`}` : action}
      disabled={!active}
      onPointerDown={(event) => { event.preventDefault(); if (event.currentTarget.hasPointerCapture?.(event.pointerId) === false) { try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* Synthetic events may not have an active pointer. */ } } onControl(side, control, true); }}
      onPointerUp={() => onControl(side, control, false)}
      onPointerCancel={() => onControl(side, control, false)}
      onLostPointerCapture={() => onControl(side, control, false)}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => { if (event.code === 'Space' || event.code === 'Enter') { event.preventDefault(); event.stopPropagation(); onControl(side, control, true); } }}
      onKeyUp={(event) => { if (event.code === 'Space' || event.code === 'Enter') { event.preventDefault(); event.stopPropagation(); onControl(side, control, false); } }}
      onBlur={() => onControl(side, control, false)}
    >{jump && !local && 'Jump'}<Icon name={jump ? 'up' : control} size={local ? 20 : 23} />{jump && local && <span>Jump</span>}</button>;
  };

  if (online) return <div className={`touch-controls network-touch-controls ${onlineSide === 1 ? 'network-side-right' : ''}`} aria-label="Your online touch controls">
    <div className="network-control-label"><Icon name="wifi" size={14} /><span>YOUR CONTROLS</span></div>
    <div className="network-control-buttons">
      <div className="direction-controls">{button(0, 'left')}{button(0, 'right')}</div>
      {power(0)}{action(0)}
      <button className={`touch-button jump-button network-jump ${pressed[0].jump ? 'is-pressed' : ''}`} aria-label="Jump and head the ball" disabled={!active}
        onPointerDown={(event) => { event.preventDefault(); if (event.currentTarget.hasPointerCapture?.(event.pointerId) === false) { try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* Synthetic events may not have an active pointer. */ } } onControl(0, 'jump', true); }}
        onPointerUp={() => onControl(0, 'jump', false)} onPointerCancel={() => onControl(0, 'jump', false)} onLostPointerCapture={() => onControl(0, 'jump', false)} onContextMenu={(event) => event.preventDefault()}
      >Jump <Icon name="up" size={22} /></button>
    </div>
  </div>;

  if (local) return <div className="touch-controls local-touch-controls" aria-label="Two-player touch controls">
    {([0, 1] as const).map((side) => <div className={`player-touch-pad player-${side + 1}`} key={side}>
      <span className="touch-player-label">PLAYER {side + 1}</span>
      <div className="player-touch-buttons">{button(side, 'left')}{button(side, 'right')}{action(side)}{button(side, 'jump')}{power(side)}</div>
    </div>)}
  </div>;

  return <div className="touch-controls" aria-label="Touch game controls">
    <div className="direction-controls">{button(0, 'left')}{button(0, 'right')}</div>
    <div className="direction-controls">{power(0)}{action(0)}{button(0, 'jump')}</div>
  </div>;
}