import { isCharacterId, type CharacterId } from './characters';
import { isCourtId } from './courts';
import { isHelmetChoice, type HelmetChoice } from './helmets';
import { isPowerId, type PowerId } from './powers';
import Peer, { type DataConnection } from 'peerjs';
import {
  clamp,
  COURT_WIDTHS,
  type Controls,
  type GameEngine,
  type MatchResult,
  type Phase,
  type RemoteState,
  type Side,
  type Sound,
} from './engine';

export type NetRole = 'host' | 'guest';
export type NetStatus = 'idle' | 'preparing' | 'waiting' | 'joining' | 'connected' | 'error' | 'closed';

export interface NetworkInfo {
  role: NetRole | null;
  status: NetStatus;
  code: string;
  selfName: string;
  rivalName: string;
  error: string;
  latency: number | null;
}

export type NetworkEvent =
  | { type: 'state'; state: RemoteState }
  | { type: 'start' }
  | { type: 'input'; controls: Controls }
  | { type: 'action' }
  | { type: 'use-power' }
  | { type: 'effect'; sound: Sound; x?: number; y?: number }
  | { type: 'pause'; paused: boolean }
  | { type: 'rematch-request' }
  | { type: 'finish'; result: MatchResult }
  | { type: 'lobby'; lobby: 'waiting' | 'playing' }
  | { type: 'closed'; message: string };

interface SessionHandlers {
  onInfo: (info: NetworkInfo) => void;
  onEvent: (event: NetworkEvent) => void;
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SOUNDS = new Set<Sound>(['head', 'net', 'jump', 'point', 'win', 'lose', 'count',
  'smash', 'perfect', 'set', 'dash', 'save', 'fault',
  'charged', 'frozen', 'dodge', 'shatter', 'block', 'burn', 'fire', 'freeze', 'giant', 'curve', 'shield', 'gravity']);
const PHASES = new Set<Phase>(['ready', 'countdown', 'playing', 'point', 'paused', 'over']);

const emptyInfo = (): NetworkInfo => ({
  role: null, status: 'idle', code: '', selfName: '', rivalName: '', error: '', latency: null,
});

export function cleanPlayerName(value: string) {
  return value.replace(/[^\p{L}\p{N} _-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
}

export function isValidRoomCode(value: string) {
  return /^[A-Z2-9]{6}$/.test(value.trim().toUpperCase());
}

export function normalizeRoomCode(value: string) {
  return value.toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, 6);
}

function makeRoomCode() {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join('');
}

function makeClientId() {
  const random = typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
    : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return `headspace-v2-client-${random}`;
}

const peerOptions = {
  debug: 0,
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun.cloudflare.com:3478' },
      { urls: 'turn:openrelay.metered.ca:80', username: 'openrelayproject', credential: 'openrelayproject' },
      { urls: 'turn:openrelay.metered.ca:443', username: 'openrelayproject', credential: 'openrelayproject' },
    ],
  },
} as const;

function friendlyError(type: string) {
  switch (type) {
    case 'peer-unavailable':
      return 'No game found with that code. Check the code, or ask your friend to host again.';
    case 'network':
    case 'server-error':
      return 'Could not reach the secure connection service. Check your internet and try again.';
    case 'webrtc':
      return 'The direct connection could not be established. Try the same Wi-Fi, or try again.';
    case 'browser-incompatible':
      return 'This browser does not support WebRTC. Try an up-to-date Chrome, Safari, or Firefox.';
    case 'invalid-id':
      return 'That room code is not valid. Ask your friend for a fresh code.';
    default:
      return 'The connection closed unexpectedly. Check both devices are online, then try again.';
  }
}

// Only the two known courts are accepted from a peer.
function cleanCourtWidth(value: unknown): number {
  return value === COURT_WIDTHS.compact ? COURT_WIDTHS.compact : COURT_WIDTHS.full;
}

function isValidInput(value: unknown): value is Controls {
  if (!value || typeof value !== 'object') return false;
  const input = value as Record<string, unknown>;
  return typeof input.left === 'boolean' && typeof input.right === 'boolean' && typeof input.jump === 'boolean';
}

function sanitizeState(value: unknown): RemoteState | null {
  if (!value || typeof value !== 'object') return null;
  const state = value as Partial<RemoteState>;
  if (!PHASES.has(state.phase as Phase) || !Array.isArray(state.score) || state.score.length !== 2) return null;
  if (!Array.isArray(state.players) || state.players.length !== 2 || !state.ball) return null;
  const finite = (number: unknown) => typeof number === 'number' && Number.isFinite(number);
  const amount = (value: unknown, max: number) => clamp(finite(value) ? value as number : 0, 0, max);
  const timer = (value: unknown) => amount(value, 1);
  const wave = state.wave as { x?: unknown; side?: unknown } | null | undefined;
  const power = (index: number): PowerId => {
    const id = Array.isArray(state.powers) ? state.powers[index] : null;
    return isPowerId(id) ? id : 'fire';
  };
  const helmet = (index: number): HelmetChoice => {
    const id = Array.isArray(state.helmets) ? state.helmets[index] : null;
    return isHelmetChoice(id) ? id : 'none';
  };
  const character = (index: number): CharacterId => {
    const id = Array.isArray(state.characters) ? state.characters[index] : null;
    return isCharacterId(id) ? id : 'milo';
  };
  const scores = state.score as unknown[];
  if (!scores.every((score) => finite(score) && Number(score) >= 0 && Number(score) <= 99)) return null;
  const ball = state.ball as Record<string, unknown>;
  if (!['x', 'y', 'vx', 'vy', 'angle', 'spin'].every((key) => finite(ball[key]))) return null;
  const players = state.players as unknown as Record<string, unknown>[];
  if (!players.every((player) => ['x', 'y', 'vx', 'vy', 'squash'].every((key) => finite(player[key])) && typeof player.grounded === 'boolean')) return null;
  return {
    width: cleanCourtWidth(state.width),
    phase: state.phase as Phase,
    score: [clamp(Math.round(state.score![0]), 0, 99), clamp(Math.round(state.score![1]), 0, 99)],
    server: (state.server === 1 ? 1 : 0) as Side,
    winner: state.winner === 0 || state.winner === 1 ? state.winner : null,
    pointWinner: state.pointWinner === 0 || state.pointWinner === 1 ? state.pointWinner : null,
    rally: Math.max(0, Math.round(state.rally || 0)),
    bestRally: Math.max(0, Math.round(state.bestRally || 0)),
    seconds: Math.max(0, state.seconds || 0),
    countdown: clamp(Math.round(state.countdown || 1), 1, 3),
    feedback: typeof state.feedback === 'string' ? state.feedback.slice(0, 40) : '',
    feedbackLife: clamp(state.feedbackLife || 0, 0, 2),
    touches: clamp(Math.round(Number(state.touches) || 0), 0, 4),
    touchSide: state.touchSide === 0 || state.touchSide === 1 ? state.touchSide : null,
    fault: state.fault === true,
    powersOn: state.powersOn === true,
    powers: [power(0), power(1)],
    characters: [character(0), character(1)],
    helmets: [helmet(0), helmet(1)],
    court: isCourtId(state.court) ? state.court : 'courtyard',
    floating: amount(state.floating, 10),
    floatSide: state.floatSide === 1 ? 1 : 0,
    wave: wave && finite(wave.x) ? { x: clamp(wave.x as number, -50, 1300), side: wave.side === 1 ? 1 : 0 } : null,
    ball: {
      x: clamp(ball.x as number, -50, 1300), y: clamp(ball.y as number, -200, 600),
      vx: clamp(ball.vx as number, -1200, 1200), vy: clamp(ball.vy as number, -1200, 1200),
      angle: ball.angle as number, spin: clamp(ball.spin as number, -100, 100),
      curve: clamp(finite(ball.curve) ? ball.curve as number : 0, -2000, 2000),
      mark: ball.mark === 'fire' || ball.mark === 'perfect' ? ball.mark : null,
    },
    players: players.map((player) => ({
      x: clamp(player.x as number, 0, 1250), y: clamp(player.y as number, -100, 450),
      vx: clamp(player.vx as number, -800, 800), vy: clamp(player.vy as number, -600, 600),
      grounded: player.grounded as boolean, squash: clamp(player.squash as number, -1, 1),
      smash: timer(player.smash), set: timer(player.set), dash: timer(player.dash), dashCooldown: timer(player.dashCooldown),
      meter: amount(player.meter, 100), armed: amount(player.armed, 10), giant: amount(player.giant, 10),
      shield: amount(player.shield, 10), frozen: amount(player.frozen, 5), stun: timer(player.stun),
    })) as [RemoteState['players'][0], RemoteState['players'][1]],
  };
}

export function createRemoteState(engine: GameEngine): RemoteState {
  const round = (number: number) => Math.round(number * 10) / 10;
  const timer = (number: number) => Math.round(number * 100) / 100;
  return {
    width: engine.width,
    phase: engine.phase,
    score: [...engine.score],
    server: engine.server,
    winner: engine.winner,
    pointWinner: engine.pointWinner,
    rally: engine.rally,
    bestRally: engine.bestRally,
    seconds: Math.round(engine.seconds * 10) / 10,
    countdown: engine.snapshot.countdown,
    feedback: engine.feedback,
    feedbackLife: round(engine.feedbackLife),
    touches: engine.touches,
    touchSide: engine.touchSide,
    fault: engine.fault,
    powersOn: engine.powersOn,
    powers: [...engine.powers],
    characters: [...engine.characters],
    helmets: [...engine.helmets],
    court: engine.court,
    floating: timer(engine.floating),
    floatSide: engine.floatSide,
    wave: engine.wave ? { x: round(engine.wave.x), side: engine.wave.side } : null,
    ball: {
      x: round(engine.ball.x), y: round(engine.ball.y), vx: round(engine.ball.vx),
      vy: round(engine.ball.vy), angle: round(engine.ball.angle), spin: round(engine.ball.spin),
      curve: engine.ball.curve ?? 0, mark: engine.ball.mark ?? null,
    },
    players: engine.players.map((player) => ({
      x: round(player.x), y: round(player.y), vx: round(player.vx),
      vy: round(player.vy), grounded: player.grounded, squash: round(player.squash),
      smash: timer(player.smash), set: timer(player.set), dash: timer(player.dash), dashCooldown: timer(player.dashCooldown),
      meter: round(player.meter), armed: timer(player.armed), giant: timer(player.giant),
      shield: timer(player.shield), frozen: timer(player.frozen), stun: timer(player.stun),
    })) as RemoteState['players'],
  };
}

export class NetworkSession {
  info: NetworkInfo = emptyInfo();
  private peer: Peer | null = null;
  private connection: DataConnection | null = null;
  private handlers: SessionHandlers;
  private stopped = false;
  private lastStateAt = 0;
  private lastInputAt = 0;
  private lastInput: Controls | null = null;
  private readonly courtWidth: number;
  private rivalCourtWidth: number = COURT_WIDTHS.full;
  // Each player's chosen power. The guest's choice is sent to the host.
  power: PowerId = 'fire';
  rivalPower: PowerId = 'fire';
  character: CharacterId = 'milo';
  rivalCharacter: CharacterId = 'bolt';
  helmet: HelmetChoice = 'none';
  rivalHelmet: HelmetChoice = 'none';
  private guestClosed = false;
  private hostAttempts = 0;
  private timeout: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;

  constructor(handlers: SessionHandlers, courtWidth: number = COURT_WIDTHS.full) {
    this.handlers = handlers;
    this.courtWidth = courtWidth;
  }

  // If either player is on a phone, both play on the compact court.
  get sharedCourtWidth() { return Math.min(this.courtWidth, this.rivalCourtWidth); }

  private update(change: Partial<NetworkInfo>) {
    this.info = { ...this.info, ...change };
    this.handlers.onInfo(this.info);
  }

  private send(message: object) {
    if (this.connection?.open) {
      try { this.connection.send(message); } catch { /* A close event will report the lost link. */ }
    }
  }

  host(name: string) {
    if (this.info.status !== 'idle' && this.info.status !== 'error') return;
    const selfName = cleanPlayerName(name);
    if (selfName.length < 2) {
      this.update({ status: 'error', error: 'Choose a name with at least 2 letters.' });
      return;
    }
    this.lostConnection();
    this.stopped = false;
    this.hostAttempts = 0;
    this.info = { ...emptyInfo(), role: 'host', selfName, status: 'preparing' };
    this.handlers.onInfo(this.info);
    this.createHostPeer();
  }

  private createHostPeer() {
    this.hostAttempts++;
    const code = makeRoomCode();
    this.info = { ...this.info, code, error: '', status: this.hostAttempts === 1 ? 'preparing' : this.info.status };
    this.handlers.onInfo(this.info);
    const peer = new Peer(`headspace-v2-room-${code}`, peerOptions);
    this.peer = peer;
    peer.on('open', () => {
      if (this.stopped) return;
      this.update({ status: 'waiting', error: '' });
    });
    peer.on('connection', (connection) => this.acceptConnection(connection));
    peer.on('error', (error) => {
      if (this.stopped) return;
      if ((error.type === 'unavailable-id' || String(error).includes('unavailable-id')) && this.hostAttempts < 4) {
        peer.destroy();
        this.createHostPeer();
        return;
      }
      this.update({ status: 'error', error: friendlyError(error.type) });
    });
    peer.on('disconnected', () => {
      if (!this.stopped) {
        try { peer.reconnect(); } catch { /* The error event explains unrecoverable failures. */ }
      }
    });
  }

  join(name: string, roomCode: string) {
    const selfName = cleanPlayerName(name);
    const code = normalizeRoomCode(roomCode);
    if (selfName.length < 2) {
      this.update({ status: 'error', error: 'Choose a name with at least 2 letters.' });
      return;
    }
    if (!isValidRoomCode(code)) {
      this.update({ status: 'error', error: 'Enter the six-character friend code from the host.' });
      return;
    }
    this.lostConnection();
    this.stopped = false;
    this.guestClosed = false;
    this.info = { ...emptyInfo(), role: 'guest', selfName, code, status: 'joining' };
    this.handlers.onInfo(this.info);
    this.startTimeout();
    const peer = new Peer(makeClientId(), peerOptions);
    this.peer = peer;
    peer.on('open', () => {
      if (this.stopped) return;
      const connection = peer.connect(`headspace-v2-room-${code}`, {
        reliable: true, serialization: 'json', metadata: { name: selfName },
      });
      this.attachConnection(connection, true);
    });
    peer.on('error', (error) => {
      if (this.stopped || this.guestClosed) return;
      this.clearTimeout();
      this.update({ status: 'error', error: friendlyError(error.type) });
    });
    peer.on('disconnected', () => {
      if (!this.stopped) {
        try { peer.reconnect(); } catch { /* The error event explains unrecoverable failures. */ }
      }
    });
  }

  private acceptConnection(connection: DataConnection) {
    if (this.stopped) { connection.close(); return; }
    if (this.connection?.open) { connection.close(); return; }
    this.attachConnection(connection, false);
  }

  private attachConnection(connection: DataConnection, initiator: boolean) {
    this.connection = connection;
    const receivedName = (connection.metadata as { name?: unknown } | undefined)?.name;
    if (initiator && typeof receivedName === 'string') this.update({ rivalName: cleanPlayerName(receivedName) });
    connection.on('open', () => {
      if (this.stopped) return;
      if (initiator) {
        connection.send({ type: 'hello', name: this.info.selfName, courtWidth: this.courtWidth, power: this.power, character: this.character, helmet: this.helmet });
      }
      this.update({ status: 'connected', error: '' });
      this.startPing();
    });
    connection.on('data', (raw) => this.receive(raw));
    connection.on('close', () => this.handleClose());
    connection.on('error', () => this.handleClose());
  }

  private receive(raw: unknown) {
    if (!raw || typeof raw !== 'object') return;
    const message = raw as Record<string, unknown>;
    switch (message.type) {
      case 'hello': {
        if (this.info.role !== 'host' || typeof message.name !== 'string') return;
        const rivalName = cleanPlayerName(message.name);
        if (rivalName.length < 2) return;
        this.rivalCourtWidth = cleanCourtWidth(message.courtWidth);
        if (isPowerId(message.power)) this.rivalPower = message.power;
        if (isCharacterId(message.character)) this.rivalCharacter = message.character;
        if (isHelmetChoice(message.helmet)) this.rivalHelmet = message.helmet;
        this.clearTimeout();
        this.update({ status: 'connected', rivalName, error: '' });
        this.send({ type: 'welcome', name: this.info.selfName });
        break;
      }
      case 'welcome':
        if (this.info.role === 'guest' && typeof message.name === 'string') {
          this.clearTimeout();
          this.update({ status: 'connected', rivalName: cleanPlayerName(message.name), error: '' });
        }
        break;
      case 'input':
        if (this.info.role === 'host' && isValidInput(message.controls)) {
          this.handlers.onEvent({ type: 'input', controls: message.controls });
        }
        break;
      case 'choose-power':
        if (this.info.role === 'host' && isPowerId(message.power)) this.rivalPower = message.power;
        break;
      case 'choose-character':
        if (this.info.role === 'host' && isCharacterId(message.character)) this.rivalCharacter = message.character;
        break;
      case 'choose-helmet':
        if (this.info.role === 'host' && isHelmetChoice(message.helmet)) this.rivalHelmet = message.helmet;
        break;
      case 'use-power':
        if (this.info.role === 'host') this.handlers.onEvent({ type: 'use-power' });
        break;
      case 'action':
        if (this.info.role === 'host') this.handlers.onEvent({ type: 'action' });
        break;
      case 'state': {
        if (this.info.role !== 'guest') return;
        const state = sanitizeState(message.state);
        if (state) this.handlers.onEvent({ type: 'state', state });
        break;
      }
      case 'lobby': {
        if (this.info.role !== 'guest') return;
        const lobby = message.lobby === 'waiting' || message.lobby === 'playing' ? message.lobby : null;
        if (lobby) this.handlers.onEvent({ type: 'lobby', lobby });
        break;
      }
      case 'start':
        if (this.info.role === 'guest') this.handlers.onEvent({ type: 'start' });
        break;
      case 'effect':
        if (this.info.role === 'guest' && typeof message.sound === 'string' && SOUNDS.has(message.sound as Sound)) {
          const x = typeof message.x === 'number' && Number.isFinite(message.x) ? clamp(message.x, 0, 1250) : undefined;
          const y = typeof message.y === 'number' && Number.isFinite(message.y) ? clamp(message.y, 0, 550) : undefined;
          this.handlers.onEvent({ type: 'effect', sound: message.sound as Sound, x, y });
        }
        break;
      case 'pause':
        if (typeof message.paused === 'boolean') this.handlers.onEvent({ type: 'pause', paused: message.paused });
        break;
      case 'rematch':
        if (this.info.role === 'host') this.handlers.onEvent({ type: 'rematch-request' });
        break;
      case 'finish': {
        if (this.info.role !== 'guest' || !message.result || typeof message.result !== 'object') return;
        const result = message.result as Partial<MatchResult>;
        if (result.mode !== 'online' || !['chill', 'rally', 'ace'].includes(result.difficulty || '')) return;
        if (!Array.isArray(result.score) || result.score.length !== 2 || !result.score.every(Number.isFinite)) return;
        if (result.winner !== 0 && result.winner !== 1) return;
        this.handlers.onEvent({
          type: 'finish',
          result: {
            mode: 'online', winner: result.winner, score: [result.score[0], result.score[1]],
            difficulty: result.difficulty as MatchResult['difficulty'],
            bestRally: Math.max(0, Math.round(result.bestRally || 0)),
            seconds: Math.max(0, Math.round(result.seconds || 0)), won: result.winner === 1,
          },
        });
        break;
      }
      case 'ping':
        if (this.info.role === 'host' && Number.isFinite(message.t)) this.send({ type: 'pong', t: message.t });
        break;
      case 'pong':
        if (this.info.role === 'guest' && Number.isFinite(message.t)) {
          this.update({ latency: clamp(Math.round(Date.now() - Number(message.t)), 0, 9999) });
        }
        break;
      case 'leave':
        this.handleClose('Your friend left the court.');
        break;
    }
  }

  startMatch() {
    this.send({ type: 'lobby', lobby: 'playing' });
    this.send({ type: 'start' });
  }

  setLobbyClosed() {
    this.send({ type: 'lobby', lobby: 'waiting' });
  }

  pushHostState(engine: GameEngine) {
    if (this.info.role !== 'host' || !this.connection?.open) return;
    const now = performance.now();
    if (now - this.lastStateAt < 33) return;
    this.lastStateAt = now;
    this.send({ type: 'state', state: createRemoteState(engine) });
  }

  sendInput(controls: Controls) {
    if (this.info.role !== 'guest') return;
    const now = performance.now();
    const last = this.lastInput;
    const changed = !last || last.left !== controls.left || last.right !== controls.right || last.jump !== controls.jump;
    // Only repeats are throttled. Dropping a change could lose a key release
    // and leave the guest's player moving on the host.
    if (!changed && now - this.lastInputAt < 24) return;
    this.lastInputAt = now;
    this.lastInput = { ...controls };
    this.send({ type: 'input', controls: { left: controls.left, right: controls.right, jump: controls.jump } });
  }

  choosePower(power: PowerId) {
    this.power = power;
    if (this.info.role === 'guest') this.send({ type: 'choose-power', power });
  }

  chooseCharacter(character: CharacterId) {
    this.character = character;
    if (this.info.role === 'guest') this.send({ type: 'choose-character', character });
  }

  chooseHelmet(helmet: HelmetChoice) {
    this.helmet = helmet;
    if (this.info.role === 'guest') this.send({ type: 'choose-helmet', helmet });
  }

  sendUsePower() {
    if (this.info.role === 'guest') this.send({ type: 'use-power' });
  }

  sendAction() {
    if (this.info.role === 'guest') this.send({ type: 'action' });
  }

  sendEffect(sound: Sound, x?: number, y?: number) {
    if (this.info.role === 'host') this.send({ type: 'effect', sound, x, y });
  }

  sendFinish(result: MatchResult) {
    if (this.info.role === 'host') this.send({ type: 'finish', result });
  }

  requestPause(paused: boolean) {
    this.send({ type: 'pause', paused });
  }

  requestRematch() {
    if (this.info.role === 'guest') this.send({ type: 'rematch' });
  }

  private startPing() {
    if (this.pingTimer) clearInterval(this.pingTimer);
    this.pingTimer = setInterval(() => {
      if (this.info.role === 'guest' && this.connection?.open) this.send({ type: 'ping', t: Date.now() });
    }, 2500);
  }

  private startTimeout() {
    this.clearTimeout();
    this.timeout = setTimeout(() => {
      if (this.info.status !== 'joining' || this.stopped) return;
      this.update({ status: 'error', error: 'The room did not answer. Check the code and ask your friend to keep the host lobby open.' });
      this.lostConnection();
    }, 22000);
  }

  private clearTimeout() {
    if (this.timeout) clearTimeout(this.timeout);
    this.timeout = null;
  }

  private handleClose(message = 'The connection to your friend was lost.') {
    if (this.stopped) return;
    this.guestClosed = true;
    this.clearTimeout();
    this.connection = null;
    this.update({ status: 'closed', error: message });
    this.handlers.onEvent({ type: 'closed', message });
  }

  reset() {
    this.update(emptyInfo());
  }

  leave(silent = false) {
    this.stopped = true;
    if (this.info.status === 'connected') this.send({ type: 'leave' });
    this.clearTimeout();
    if (this.pingTimer) clearInterval(this.pingTimer);
    this.pingTimer = null;
    try { this.connection?.close(); } catch { /* Already closed. */ }
    try { this.peer?.destroy(); } catch { /* Already destroyed. */ }
    this.connection = null;
    this.peer = null;
    this.lastStateAt = 0;
    this.lastInputAt = 0;
    this.lastInput = null;
    this.info = emptyInfo();
    if (!silent) this.handlers.onInfo(this.info);
  }

  private lostConnection() {
    this.clearTimeout();
    this.lastInput = null;
    if (this.pingTimer) clearInterval(this.pingTimer);
    this.pingTimer = null;
    try { this.connection?.close(); } catch { /* Already closed. */ }
    try { this.peer?.destroy(); } catch { /* Already destroyed. */ }
    this.connection = null;
    this.peer = null;
  }

  dispose() { this.leave(true); }
}
