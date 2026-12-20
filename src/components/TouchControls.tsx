import type { Controls, Side } from '../game/engine';
import { Icon } from './Icons';

interface Props {
  local: boolean;
  online?: boolean;
  onlineSide?: Side;
  active: boolean;
  pressed: [Controls, Controls];
  onControl: (side: Side, control: keyof Controls, pressed: boolean) => void;
  onAction: (side: Side) => void;
}

export function TouchControls({ local, online = false, onlineSide = 0, active, pressed, onControl, onAction }: Props) {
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
      {action(0)}
      <button className={`touch-button jump-button network-jump ${pressed[0].jump ? 'is-pressed' : ''}`} aria-label="Jump and head the ball" disabled={!active}
        onPointerDown={(event) => { event.preventDefault(); if (event.currentTarget.hasPointerCapture?.(event.pointerId) === false) { try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* Synthetic events may not have an active pointer. */ } } onControl(0, 'jump', true); }}
        onPointerUp={() => onControl(0, 'jump', false)} onPointerCancel={() => onControl(0, 'jump', false)} onLostPointerCapture={() => onControl(0, 'jump', false)} onContextMenu={(event) => event.preventDefault()}
      >Jump <Icon name="up" size={22} /></button>
    </div>
  </div>;

  if (local) return <div className="touch-controls local-touch-controls" aria-label="Two-player touch controls">
    {([0, 1] as const).map((side) => <div className={`player-touch-pad player-${side + 1}`} key={side}>
      <span className="touch-player-label">PLAYER {side + 1}</span>
      <div className="player-touch-buttons">{button(side, 'left')}{button(side, 'right')}{action(side)}{button(side, 'jump')}</div>
    </div>)}
  </div>;

  return <div className="touch-controls" aria-label="Touch game controls">
    <div className="direction-controls">{button(0, 'left')}{button(0, 'right')}</div>
    <div className="direction-controls">{action(0)}{button(0, 'jump')}</div>
  </div>;
}