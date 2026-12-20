import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { cleanPlayerName, isValidRoomCode, normalizeRoomCode, type NetworkInfo } from '../game/network';
import { Icon } from './Icons';
import { Modal } from './Modal';

interface Props {
  info: NetworkInfo;
  savedName: string;
  initialCode: string;
  onHost: (name: string) => void;
  onJoin: (name: string, code: string) => void;
  onStart: () => void;
  onClose: () => void;
  onLeave: () => void;
  onNotice: (message: string) => void;
  picker: ReactNode;
}

async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    try {
      const field = document.createElement('textarea');
      field.value = value;
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();
      const copied = document.execCommand('copy');
      field.remove();
      return copied;
    } catch { return false; }
  }
}

export function OnlineLobby({ info, savedName, initialCode, onHost, onJoin, onStart, onClose, onLeave, onNotice, picker }: Props) {
  const [tab, setTab] = useState<'host' | 'join'>(initialCode ? 'join' : 'host');
  const [name, setName] = useState(savedName);
  const [code, setCode] = useState(normalizeRoomCode(initialCode));
  const [formError, setFormError] = useState('');
  const [copied, setCopied] = useState('');
  const codeRef = useRef<HTMLInputElement>(null);
  const nameId = useId();
  const codeId = useId();
  const busy = ['preparing', 'waiting', 'joining'].includes(info.status);
  const connected = info.status === 'connected';
  const lost = info.status === 'closed';
  const error = info.status === 'error' ? info.error : formError;
  const inviteLink = typeof window === 'undefined' || !info.code
    ? ''
    : `${window.location.origin}${window.location.pathname}?room=${info.code}`;

  useEffect(() => {
    if (tab === 'join' && initialCode) codeRef.current?.focus();
  }, [tab, initialCode]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(''), 2200);
    return () => clearTimeout(timer);
  }, [copied]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError('');
    const cleanName = cleanPlayerName(name);
    if (cleanName.length < 2) {
      setFormError('Choose a username with at least 2 characters.');
      return;
    }
    if (tab === 'join' && !isValidRoomCode(code)) {
      setFormError('Enter the six-character friend code from the host.');
      return;
    }
    if (tab === 'host') onHost(cleanName);
    else onJoin(cleanName, code);
  };

  const copy = async (label: string, value: string) => {
    const success = await copyText(value);
    if (!success) { onNotice('Copying is blocked by this browser. Select the code and copy it manually.'); return; }
    setCopied(label);
    onNotice(`${label} copied.`);
  };

  if (lost) return <Modal titleId="online-title" onClose={onClose} className="online-modal">
    <span className="online-kicker"><Icon name="wifi" size={15} /> ONLINE COURT</span>
    <h2 id="online-title">The court went <em>quiet.</em></h2>
    <p className="modal-intro">{info.error || 'The connection to your friend was lost. Your local match history is safe.'}</p>
    <div className="connection-lost-panel">
      <span className="connection-avatar"><Icon name="users" size={24} /></span>
      <div><strong>{info.rivalName || 'Your friend'} disconnected</strong><p>Online matches need both players connected. Start a fresh room to play again.</p></div>
    </div>
    <div className="online-actions">
      <button className="primary-button" onClick={() => { onLeave(); setFormError(''); setTab('host'); }}>Start a fresh room <Icon name="restart" size={18} /></button>
      <button className="text-button" onClick={onClose}>Back to the court</button>
    </div>
  </Modal>;

  if (connected) return <Modal titleId="online-title" onClose={onClose} className="online-modal">
    <span className="online-kicker"><Icon name="wifi" size={15} /> DIRECT MATCH · CONNECTED</span>
    <h2 id="online-title">You&apos;re on the <em>same court.</em></h2>
    <p className="modal-intro">Your heads are ready. The host starts the first serve.</p>
    <div className="online-versus">
      <div className={`online-player ${info.role === 'host' ? 'you' : 'rival'}`}><span className="online-avatar">{(info.role === 'host' ? info.selfName : info.rivalName || 'P')[0].toUpperCase()}</span><small>HOST · P1</small><strong>{info.role === 'host' ? info.selfName : info.rivalName}</strong><em>{info.role === 'host' ? 'You' : 'Rival'}</em></div>
      <div className="online-vs"><span>VS</span>{info.latency !== null && <small>{info.latency} ms</small>}</div>
      <div className={`online-player ${info.role === 'guest' ? 'you' : 'rival'}`}><span className="online-avatar">{(info.role === 'guest' ? info.selfName : info.rivalName || 'P')[0].toUpperCase()}</span><small>GUEST · P2</small><strong>{info.role === 'guest' ? info.selfName : info.rivalName}</strong><em>{info.role === 'guest' ? 'You' : 'Connected'}</em></div>
    </div>
    {picker}
    <div className="online-ready-note"><Icon name="lock" size={16} /><span>Peer-to-peer WebRTC. Controls only, no account needed.</span><b><i /> LIVE</b></div>
    {info.role === 'host' ? <button className="primary-button online-start-button" onClick={onStart}>Start online match <Icon name="arrow" size={19} /></button> : <div className="waiting-for-host"><span className="waiting-dots"><i /><i /><i /></span><p><strong>You&apos;re ready.</strong> The host will start the match when both of you are set.</p></div>}
    <button className="text-button online-leave" onClick={() => { onLeave(); onClose(); }}>Leave this room</button>
  </Modal>;

  if (busy) {
    const isHost = info.role === 'host';
    return <Modal titleId="online-title" onClose={onClose} className="online-modal">
      <span className="online-kicker"><Icon name="wifi" size={15} /> ONLINE COURT</span>
      <h2 id="online-title">{info.status === 'joining' ? <>Knocking on<br /><em>the door.</em></> : <>Your court is<br /><em>ready.</em></>}</h2>
      <p className="modal-intro">{isHost ? 'Share this code with your son, a friend, or anyone with the game. Keep this lobby open while they join.' : `Looking for the room with the code ${info.code}. Make sure the host is online and waiting.`}</p>
      {isHost ? <>
        <div className="friend-code-panel">
          <span>YOUR FRIEND CODE</span>
          <strong aria-label={`Room code ${info.code.split('').join(' ')}`}>{info.code.split('').map((letter, index) => <i key={`${letter}-${index}`}>{letter}</i>)}</strong>
          <div className="code-buttons">
            <button onClick={() => void copy('Friend code', info.code)}><Icon name={copied === 'Friend code' ? 'check' : 'copy'} size={16} /> {copied === 'Friend code' ? 'Copied' : 'Copy code'}</button>
            <button onClick={() => void copy('Invite link', inviteLink)}><Icon name={copied === 'Invite link' ? 'check' : 'copy'} size={16} /> {copied === 'Invite link' ? 'Copied' : 'Copy invite link'}</button>
          </div>
        </div>
        <div className="network-tip"><Icon name="wifi" size={16} /><p>Joining from somewhere else? Both devices need internet. Same Wi-Fi usually gives the lowest latency.</p></div>
        <div className="online-status-row"><span className="waiting-dots"><i /><i /><i /></span><span>{info.status === 'preparing' ? 'Creating your private room…' : 'Waiting for your friend to join…'}</span><button className="text-button" onClick={onLeave}>Cancel</button></div>
        <p className="online-privacy"><Icon name="lock" size={13} /> Room codes are random. Your name is only shared with the player who joins.</p>
      </> : <div className="joining-panel">
        <span className="large-spinner" aria-hidden="true" />
        <h3>Connecting to room {info.code}</h3>
        <p>Using a direct, encrypted WebRTC connection. This can take up to 20 seconds on slower networks.</p>
        <button className="text-button" onClick={() => { onLeave(); setTab('join'); }}>Use a different code</button>
      </div>}
    </Modal>;
  }

  return <Modal titleId="online-title" onClose={onClose} className="online-modal">
    <span className="online-kicker"><Icon name="wifi" size={15} /> ONLINE COURT <b>NEW</b></span>
    <h2 id="online-title">Bring a <em>friend.</em></h2>
    <p className="modal-intro">Two classmates. Two homes. One court. Pick a username, create a room, and share the six-character code.</p>
    <div className="online-tabs" role="tablist" aria-label="Online game action">
      <button role="tab" aria-selected={tab === 'host'} className={tab === 'host' ? 'selected' : ''} onClick={() => { setTab('host'); setFormError(''); }}><Icon name="spark" size={17} /> Host a game</button>
      <button role="tab" aria-selected={tab === 'join'} className={tab === 'join' ? 'selected' : ''} onClick={() => { setTab('join'); setFormError(''); }}><Icon name="arrow" size={17} /> Join with a code</button>
    </div>
    <form className="online-form" onSubmit={submit} noValidate>
      <label htmlFor={nameId}><span>YOUR USERNAME</span><input id={nameId} value={name} onChange={(event) => { setName(cleanPlayerName(event.target.value)); setFormError(''); }} placeholder="e.g. Sam or Max" autoComplete="nickname" inputMode="text" maxLength={16} aria-describedby={`${nameId}-hint`} /><small id={`${nameId}-hint`}>2–16 characters. Shown on the scoreboard.</small></label>
      {tab === 'join' && <label htmlFor={codeId} className="room-code-field"><span>FRIEND CODE</span><input id={codeId} ref={codeRef} value={code} onChange={(event) => { setCode(normalizeRoomCode(event.target.value)); setFormError(''); }} placeholder="ABC123" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={6} inputMode="text" aria-describedby={`${codeId}-hint`} /><small id={`${codeId}-hint`}>The six characters from your friend&apos;s lobby.</small></label>}
      {error && <div className="online-form-error" role="alert"><span>!</span><p>{error}</p></div>}
      <button className="primary-button online-submit" type="submit">
        {tab === 'host' ? 'Create my room' : 'Join the court'}
        <Icon name={tab === 'host' ? 'spark' : 'arrow'} size={18} />
      </button>
    </form>
    <div className="online-how">
      <div><span><Icon name="wifi" size={16} /></span><p><strong>Works over the internet</strong>Direct WebRTC link. No server stores your match.</p></div>
      <div><span><Icon name="lock" size={16} /></span><p><strong>Private by room code</strong>Only someone with your code can join.</p></div>
      <div><span><Icon name="head" size={16} /></span><p><strong>No downloads to join</strong>Send the invite link to open the same court.</p></div>
    </div>
    <p className="online-network-note">Restricted school or office networks can block peer-to-peer calls. If connecting fails, try a home Wi-Fi network.</p>
  </Modal>;
}
