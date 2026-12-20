import { useCallback, useEffect, useRef, useState } from 'react';
import { GameEngine, type Snapshot, type Controls, type Side } from '../game/engine';
import { CHARACTERS } from '../game/characters';
import { renderGame } from '../game/renderer';
import { formatTime } from '../game/storage';
import { COURTS } from '../game/courts';
import { Avatar } from './Avatar';
import { Icon } from './Icons';
import { TouchControls } from './TouchControls';
import { TutorialCard } from './TutorialCard';
import { PowerBars } from './PowerBars';

const emptyControls = (): Controls => ({ left: false, right: false, jump: false });

interface Props {
  engine: GameEngine;
  snapshot: Snapshot;
  blocked: boolean;
  onStart: () => void;
  onInteract: () => void;
  onLeaderboard: () => void;
  onChooseMode: () => void;
  onNotice: (message: string) => void;
  onlineRole?: 'host' | 'guest';
  onlineNames?: [string, string];
  onlineLatency?: number | null;
  onOnlineInput?: (controls: Controls) => void;
  onHostFrame?: (engine: GameEngine) => void;
  onOnlinePause?: () => void;
  onOnlineAction?: () => void;
  onOnlinePower?: () => void;
  onTutorial: () => void;
  onSkipTutorial: () => void;
}

export function GameCourt({ engine, snapshot, blocked, onStart, onInteract, onLeaderboard, onChooseMode, onNotice, onlineRole, onlineNames, onlineLatency, onOnlineInput, onHostFrame, onOnlinePause, onOnlineAction, onOnlinePower, onTutorial, onSkipTutorial }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [touchPressed, setTouchPressed] = useState<[Controls, Controls]>([emptyControls(), emptyControls()]);
  const keys = useRef(new Set<string>());
  const touchHeld = useRef<[Controls, Controls]>([emptyControls(), emptyControls()]);
  const active = ['playing', 'countdown', 'point'].includes(snapshot.phase);
  const local = snapshot.mode === 'local';
  const online = snapshot.mode === 'online';
  const names: [string, string] = online
    ? onlineNames ?? ['Player 1', 'Player 2']
    : local ? ['Player 1', 'Player 2'] : ['You', 'Bot'];
  const ownOnline: Side = onlineRole === 'host' ? 0 : 1;

  // Keyboard and touch are separate input sources, so one player's release
  // cannot cancel another player's held button (including mixed devices).
  const syncControls = useCallback(() => {
    const held = keys.current;
    const twoPlayers = engine.mode === 'local';
    engine.controls.left = held.has('KeyA') || (!twoPlayers && held.has('ArrowLeft')) || touchHeld.current[0].left;
    engine.controls.right = held.has('KeyD') || (!twoPlayers && held.has('ArrowRight')) || touchHeld.current[0].right;
    engine.controls.jump = held.has('KeyW') || held.has('Space') || (!twoPlayers && held.has('ArrowUp')) || touchHeld.current[0].jump;
    // Local players own P2's controller. In online mode the host receives P2's
    // input from the network, while the guest forwards its local controls.
    if (twoPlayers) {
      engine.secondControls.left = held.has('ArrowLeft') || touchHeld.current[1].left;
      engine.secondControls.right = held.has('ArrowRight') || touchHeld.current[1].right;
      engine.secondControls.jump = held.has('ArrowUp') || touchHeld.current[1].jump;
    } else if (engine.mode === 'online' && onlineRole === 'guest') {
      onOnlineInput?.({ ...engine.controls });
    }
  }, [engine, onlineRole, onOnlineInput]);

  const act = useCallback((side: Side) => {
    if (engine.mode === 'online' && onlineRole === 'guest') onOnlineAction?.();
    else engine.queueAction(side);
  }, [engine, onlineRole, onOnlineAction]);

  const unleash = useCallback((side: Side) => {
    if (engine.mode === 'online' && onlineRole === 'guest') onOnlinePower?.();
    else engine.usePower(side);
  }, [engine, onlineRole, onOnlinePower]);

  const clearInputs = useCallback(() => {
    keys.current.clear();
    touchHeld.current = [emptyControls(), emptyControls()];
    engine.clearControls();
    if (engine.mode === 'online' && onlineRole === 'guest') onOnlineInput?.(emptyControls());
    setTouchPressed([emptyControls(), emptyControls()]);
  }, [engine, onlineRole, onOnlineInput]);

  useEffect(() => {
    if (blocked || ['ready', 'paused', 'over'].includes(snapshot.phase)) clearInputs();
  }, [blocked, snapshot.phase, snapshot.mode, clearInputs]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let frame = 0;
    let previous = performance.now();
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      width = bounds.width;
      height = bounds.height;
      // Fine detail on desktop, fewer pixels on phones so the match stays at frame rate.
      const cap = window.matchMedia('(pointer: coarse)').matches ? 1.6 : 2;
      dpr = Math.min(window.devicePixelRatio || 1, cap);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    let renderFailed = false;
    const draw = (now: number) => {
      engine.tick((now - previous) / 1000);
      previous = now;
      onHostFrame?.(engine);
      if (width > 0 && height > 0) {
        // One bad frame must never stop the match or the loop.
        try {
          renderGame(ctx, engine, width, height, dpr, motionQuery.matches);
        } catch (error) {
          if (!renderFailed) {
            renderFailed = true;
            console.error('Headspace: a frame could not be drawn. The match keeps running.', error);
          }
        }
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [engine, onHostFrame]);

  useEffect(() => {
    const movement: Record<string, keyof Controls> = {
      KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
      KeyW: 'jump', ArrowUp: 'jump', Space: 'jump',
    };
    const down = (event: KeyboardEvent) => {
      if (blocked || event.ctrlKey || event.metaKey || event.altKey) return;
      const tag = (event.target as HTMLElement)?.tagName;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
      const live = ['playing', 'countdown', 'point'].includes(engine.phase);
      if (tag === 'BUTTON' && (event.code === 'Enter' || (event.code === 'Space' && !live))) return;
      if (event.code === 'Enter' && !event.repeat) {
        event.preventDefault();
        onInteract();
        if (engine.phase === 'ready' || engine.phase === 'over') onStart();
        else if (engine.phase === 'paused') engine.resume();
      }
      if ((event.code === 'KeyP' || event.code === 'Escape') && !event.repeat) {
        event.preventDefault();
        if (engine.mode === 'online' && onOnlinePause) onOnlinePause();
        else engine.togglePause();
      }
      if (event.code === 'KeyR' && !event.repeat && engine.phase !== 'ready') {
        event.preventDefault();
        onStart();
      }
      if ((event.code === 'KeyS' || event.code === 'ArrowDown') && live) {
        event.preventDefault();
        onInteract();
        if (!event.repeat) act(engine.mode === 'local' && event.code === 'ArrowDown' ? 1 : 0);
      }
      if ((event.code === 'KeyE' || event.code === 'Slash') && live) {
        event.preventDefault();
        onInteract();
        if (!event.repeat) unleash(engine.mode === 'local' && event.code === 'Slash' ? 1 : 0);
      }
      if (movement[event.code] && ['playing', 'countdown', 'point'].includes(engine.phase)) {
        event.preventDefault();
        onInteract();
        keys.current.add(event.code);
        if (movement[event.code] === 'jump' && !event.repeat) engine.queueJump(engine.mode === 'local' && event.code === 'ArrowUp' ? 1 : 0);
        syncControls();
      }
    };
    const up = (event: KeyboardEvent) => {
      if (!movement[event.code]) return;
      keys.current.delete(event.code);
      syncControls();
    };
    const loseFocus = () => {
      clearInputs();
      engine.pause();
    };
    const visibility = () => { if (document.hidden) loseFocus(); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', loseFocus);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', loseFocus);
      document.removeEventListener('visibilitychange', visibility);
      clearInputs();
    };
  }, [engine, blocked, onInteract, onStart, syncControls, clearInputs, onOnlinePause, act, unleash]);

  useEffect(() => {
    const changed = () => setFullscreen(document.fullscreenElement === panelRef.current);
    document.addEventListener('fullscreenchange', changed);
    return () => document.removeEventListener('fullscreenchange', changed);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (panelRef.current?.requestFullscreen) await panelRef.current.requestFullscreen();
      else onNotice('Fullscreen is not available in this browser. Try rotating your device.');
    } catch { onNotice('Fullscreen is not available here. The court still plays beautifully.'); }
  };

  const touch = (side: Side, control: keyof Controls, pressed: boolean) => {
    if (pressed) onInteract();
    if (pressed && control === 'jump') engine.queueJump(side);
    touchHeld.current[side][control] = pressed;
    syncControls();
    setTouchPressed((current) => {
      const next: [Controls, Controls] = [{ ...current[0] }, { ...current[1] }];
      next[side][control] = pressed;
      return next;
    });
  };

  const scoreMood = (side: Side) => {
    const decided = snapshot.phase === 'over' ? snapshot.winner : snapshot.phase === 'point' ? snapshot.pointWinner : null;
    return decided === null ? 'calm' : decided === side ? 'happy' : 'sad';
  };
  const status = {
    ready: 'Ready when you are',
    countdown: online ? `${names[snapshot.server]} serves. Synced and ready.` : local ? `${names[snapshot.server]} serves. Heads up!` : snapshot.server === 0 ? 'Your serve. Make it count.' : 'Bot serving. Heads up!',
    playing: snapshot.practice !== null ? 'Practice court. No pressure, no score.' : snapshot.matchPoint !== null ? 'Match point. Deep breath.' : snapshot.rally > 1 ? `${snapshot.rally}-hit rally. Keep it going!` : 'A little airtime feels good.',
    point: online ? `One for ${names[snapshot.pointWinner ?? 0]}.` : local ? `One for ${names[snapshot.pointWinner ?? 0]}.` : snapshot.pointWinner === 0 ? 'One for the human.' : 'One for the machine.',
    paused: online ? 'Online match paused for both players.' : 'Paused. Take your time.',
    over: online ? `${names[snapshot.winner ?? 0]} takes the online match!` : local ? `${names[snapshot.winner ?? 0]} wins. Good game, both!` : snapshot.winner === 0 ? 'Good sport. Great game.' : 'Every rally is a fresh start.',
  }[snapshot.phase];

  return <section className={`game-panel ${local ? 'local-game' : ''} ${online ? 'online-game' : ''}`} ref={panelRef} aria-label="Headspace game">
    <div className={`arena phase-${snapshot.phase} ${COURTS[snapshot.court].dark ? 'is-dark' : ''}`}>
      <canvas ref={canvasRef} className="game-canvas" aria-label={online ? `Online ball court. ${names[0]} is on the left; ${names[1]} is on the right.` : local ? 'An outdoor ball court. Player 1 is on the left; Player 2 is on the right.' : 'An outdoor ball court. You play on the left; the bot plays on the right.'} />
      <div className="paper-texture" aria-hidden="true" />
      <div className="court-name"><Icon name="map" size={17} /><span>{COURTS[snapshot.court].name.toUpperCase()}<small>{COURTS[snapshot.court].text.toUpperCase()}</small></span></div>
      {snapshot.practice !== null ? <TutorialCard lesson={snapshot.practice} done={snapshot.practiceDone} onSkip={onSkipTutorial} /> : <div className="scoreboard" aria-label={`Score: ${names[0]} ${snapshot.score[0]}, ${names[1]} ${snapshot.score[1]}`}>
        <div className="score-player human"><Avatar id={snapshot.characters[0]} helmet={snapshot.helmets[0]} side={0} mood={scoreMood(0)} /><span><b>{online ? names[0] : local ? 'PLAYER 1' : 'YOU'}</b><small>{online ? (onlineRole === 'host' ? 'You · Host' : 'Host') : local ? snapshot.powersOn ? 'A / D, W, S, E' : 'A / D, W, S' : 'The human'}</small></span></div>
        <div className="score-numbers">
          <span className="score-number human-score" key={`human-${snapshot.score[0]}`}>{String(snapshot.score[0]).padStart(2, '0')}</span>
          <span className="score-separator">:</span>
          <span className="score-number bot-score" key={`bot-${snapshot.score[1]}`}>{String(snapshot.score[1]).padStart(2, '0')}</span>
        </div>
        <div className="score-player bot"><span><b>{online ? names[1] : local ? 'PLAYER 2' : 'THE BOT'}</b><small>{online ? (onlineRole === 'guest' ? 'You · Guest' : 'Guest') : local ? (snapshot.powersOn ? 'Arrows and /' : 'Arrow keys') : CHARACTERS[snapshot.characters[1]].name}</small></span><Avatar id={snapshot.characters[1]} helmet={snapshot.helmets[1]} side={1} mood={scoreMood(1)} /></div>
      </div>}
      {snapshot.powersOn && snapshot.phase !== 'ready' && <PowerBars powers={snapshot.powers} meters={snapshot.meters} local={local} ownSide={online ? ownOnline : 0} practice={snapshot.practice !== null} />}
      {snapshot.matchPoint !== null && ['playing', 'countdown'].includes(snapshot.phase) && <span className={`match-point-tag ${snapshot.powersOn ? 'has-bars' : ''} ${snapshot.matchPoint === 1 ? 'is-coral' : ''}`}>MATCH POINT</span>}
      <div className="court-actions">
        <button className="court-icon-button" onClick={() => online && onOnlinePause ? onOnlinePause() : engine.togglePause()} disabled={snapshot.phase === 'ready' || snapshot.phase === 'over'} aria-label={snapshot.phase === 'paused' ? 'Resume game' : 'Pause game'} title="Pause / resume (P)" aria-keyshortcuts="P Escape"><Icon name={snapshot.phase === 'paused' ? 'play' : 'pause'} size={19} /></button>
        <button className="court-icon-button" onClick={() => void toggleFullscreen()} aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'} title={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}><Icon name={fullscreen ? 'shrink' : 'expand'} size={17} /></button>
      </div>

      {snapshot.phase === 'ready' && <div className="start-screen game-state">
        <div className="start-content">
          <p className="start-eyebrow">LESS SCROLL. MORE PLAY.</p>
          <h2>Heads up.<br /><em>Game on.</em></h2>
          <p className="start-description">Take on the bot. Or challenge a friend.</p>
          <div className="start-actions"><button className="primary-button start-button" onClick={onStart}>Let&apos;s play <Icon name="arrow" size={20} /></button>
          <button className="tutorial-start" onClick={onTutorial}>Learn in 30 seconds</button></div>
          <span className="keyboard-hint">or press <kbd>enter</kbd> to choose your game</span>
        </div>
      </div>}
      {snapshot.phase === 'countdown' && <div className="countdown-screen game-state" aria-live="polite">
        <p>{online ? `${names[snapshot.server].toUpperCase()} SERVES` : local ? `PLAYER ${snapshot.server + 1} SERVES` : snapshot.server === 0 ? 'YOUR SERVE' : 'BOT\'S SERVE'}</p>
        <span key={`${snapshot.score.join('-')}-${snapshot.countdown}`} className="countdown-number">{snapshot.countdown}</span>
        <small>Find the ball. Trust your head.</small>
      </div>}
      {snapshot.phase === 'point' && <div className={`point-screen game-state ${snapshot.pointWinner === 0 ? 'human-point' : 'bot-point'}`} aria-live="polite">
        <span className="start-eyebrow">{snapshot.fault ? 'FOUR TOUCHES. THREE IS THE LIMIT.' : local || online ? 'NOW THAT\'S A GOOD HEADER.' : snapshot.pointWinner === 0 ? 'NICE ONE, HUMAN.' : 'SHAKE IT OFF.'}</span>
        <h2>{local || online ? `${names[snapshot.pointWinner ?? 0]} scores.` : snapshot.pointWinner === 0 ? 'Your point.' : 'Bot\'s point.'}</h2>
        <p>{snapshot.winner !== null ? 'And that\'s the match.' : 'New ball. Fresh start.'}</p>
      </div>}
      {snapshot.phase === 'paused' && <div className="pause-screen game-state frosted-state">
        <div className="state-symbol"><Icon name="pause" size={24} /></div>
        <p className="start-eyebrow">A LITTLE TIME OUT</p>
        <h2>Take a <em>breather.</em></h2>
        <p className="state-description">Your next great rally can wait a minute.</p>
        <button className="primary-button" onClick={() => { onInteract(); online && onOnlinePause ? onOnlinePause() : engine.resume(); }}>Back to the court <Icon name="play" size={18} /></button>
        {!online && <button className="text-button state-secondary" onClick={onStart}><Icon name="restart" size={15} /> Start fresh</button>}
        <span className="keyboard-hint">press <kbd>P</kbd> to resume</span>
      </div>}
      {snapshot.phase === 'over' && <div className="over-screen game-state frosted-state" aria-live="polite">
        <div className="winner-portrait"><Avatar id={snapshot.characters[snapshot.winner ?? 0]} helmet={snapshot.helmets[snapshot.winner ?? 0]} side={snapshot.winner ?? 0} size={76} mood="happy" /></div>
        <p className="start-eyebrow">{online ? 'GOOD GAME, BOTH OF YOU' : local ? 'GOOD GAME, BOTH OF YOU' : snapshot.winner === 0 ? 'THE COURT IS YOURS' : 'GOOD GAME, HUMAN'}</p>
        <h2>{local || online ? <>{names[snapshot.winner ?? 0]} <em>wins!</em></> : snapshot.winner === 0 ? <>That&apos;s a <em>win.</em></> : <>One more <em>round?</em></>}</h2>
        <p className="state-description">{local || online ? `${names[snapshot.winner ?? 0]} takes it, ${snapshot.score[snapshot.winner ?? 0]} to ${snapshot.score[snapshot.winner === 0 ? 1 : 0]}. Same time, same court?` : snapshot.winner === 0 ? `You take the match, ${snapshot.score[0]} to ${snapshot.score[1]}. Nicely headed.` : `The bot takes it, ${snapshot.score[1]} to ${snapshot.score[0]}. Your rematch is waiting.`}</p>
        <div className="match-summary"><span>Best rally <strong>{snapshot.bestRally} hits</strong></span><i /><span>Match time <strong>{formatTime(snapshot.seconds)}</strong></span></div>
        <button className="primary-button" onClick={onStart}>{online ? 'Request rematch' : 'Play again'} <Icon name="restart" size={18} /></button>
        <button className="text-button state-secondary" onClick={onLeaderboard}>View leaderboard <Icon name="arrow" size={15} /></button>
        <span className="keyboard-hint">{online ? (onlineRole === 'host' ? 'your guest will play another' : 'your host will accept') : <>or press <kbd>enter</kbd> for a rematch</>}</span>
      </div>}
    </div>
    <div className="match-bar">
      <span className="match-status"><span className={`status-dot ${active ? 'is-live' : ''}`} />{status}</span>
      {online ? <span className="match-rules online-rules"><Icon name="wifi" size={12} /> ONLINE <i /> {onlineLatency !== null && onlineLatency !== undefined ? `${onlineLatency} MS` : 'SYNCED'}</span> : <span className="match-rules">FIRST TO 11 <i /> WIN BY 2</span>}
      <div className="match-tools">{snapshot.phase !== 'ready' && <span className="match-clock">{formatTime(snapshot.seconds)}</span>}<button className="restart-button change-mode-button" onClick={onChooseMode} aria-label={online ? 'Leave online mode' : 'Change mode'}><Icon name={online ? 'close' : 'keyboard'} size={15} /><span><span className="mode-action-prefix">{online ? 'Leave ' : 'Change '}</span>mode</span></button>{!online && <button className="restart-button" onClick={onStart} disabled={snapshot.phase === 'ready'} title="Restart match (R)"><Icon name="restart" size={14} /> Restart <kbd>R</kbd></button>}</div>
    </div>
    <TouchControls local={local} online={online} onlineSide={ownOnline} active={active && !blocked} pressed={touchPressed} onControl={touch} onAction={(side) => { onInteract(); act(side); }} onPower={(side) => { onInteract(); unleash(side); }} powers={snapshot.powersOn ? snapshot.powers : null} meters={snapshot.meters} />
    <span className="sr-only" aria-live="polite">{snapshot.phase === 'point' || snapshot.phase === 'over' ? `${names[0]} ${snapshot.score[0]}, ${names[1]} ${snapshot.score[1]}. ${snapshot.phase === 'over' ? (local ? `${names[snapshot.winner ?? 0]} wins the match.` : snapshot.winner === 0 ? 'You win the match.' : 'The bot wins the match.') : ''}` : ''}</span>
  </section>;
}