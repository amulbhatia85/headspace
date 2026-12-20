import { useCallback, useEffect, useRef, useState } from 'react';
import { GameCourt } from './components/GameCourt';
import { BallMark, Icon } from './components/Icons';
import { Modal } from './components/Modal';
import { COURT_WIDTHS, GameEngine, type Difficulty, type MatchMode, type MatchResult, type Snapshot } from './game/engine';
import { GameAudio } from './game/audio';
import { NetworkSession, type NetworkEvent, type NetworkInfo } from './game/network';
import { readProfileName, readLook, readPowers, readRecords, readSettings, saveLook, savePowers, saveProfileName, saveRecord, saveSettings, type MatchRecord } from './game/storage';
import { OnlineLobby } from './components/OnlineLobby';
import { Avatar } from './components/Avatar';
import { MatchSetup } from './components/MatchSetup';
import { CHARACTERS, type CharacterId } from './game/characters';
import type { CourtId } from './game/courts';
import type { HelmetChoice } from './game/helmets';
import type { PowerId } from './game/powers';

const difficulties: { id: Difficulty; name: string; description: string }[] = [
  { id: 'chill', name: 'Chill', description: 'A little room to find your rhythm.' },
  { id: 'rally', name: 'Rally', description: 'Quick on its feet. A fair challenge.' },
  { id: 'ace', name: 'Ace', description: 'Sharp reactions. Bring your A-game.' },
];

function DifficultyBars({ level }: { level: number }) {
  return <span className="difficulty-bars" aria-hidden="true">{[1, 2, 3].map((bar) => <i key={bar} style={{ height: `${4 + bar * 3}px`, opacity: bar <= level ? 1 : 0.25 }} />)}</span>;
}

export default function App() {
  const [initialSettings] = useState(readSettings);
  const [engine] = useState(() => new GameEngine(window.innerWidth < 700 ? COURT_WIDTHS.compact : COURT_WIDTHS.full, initialSettings.difficulty,
    // An online match cannot survive a reload, so never restore into one.
    initialSettings.mode === 'online' ? 'ai' : initialSettings.mode));
  const [audio] = useState(() => new GameAudio());
  const [snapshot, setSnapshot] = useState<Snapshot>(engine.snapshot);
  const [sound, setSound] = useState(initialSettings.sound);
  const [records, setRecords] = useState<MatchRecord[]>(readRecords);
  const recordsRef = useRef(records);
  const roomFromLink = useRef(new URLSearchParams(window.location.search).get('room') || '');
  const [dialog, setDialog] = useState<'help' | 'leaderboard' | 'mode' | 'online' | null>(roomFromLink.current ? 'online' : null);
  const [boardFilter, setBoardFilter] = useState<'all' | 'local' | 'online' | Difficulty>('all');
  const [notice, setNotice] = useState('');
  const [profileName, setProfileName] = useState(readProfileName);
  const [networkInfo, setNetworkInfo] = useState<NetworkInfo>({
    role: null, status: 'idle', code: '', selfName: '', rivalName: '', error: '', latency: null,
  });
  const networkEvent = useRef<(event: NetworkEvent) => void>(() => {});
  const [network] = useState(() => new NetworkSession({
    onInfo: setNetworkInfo,
    onEvent: (event) => networkEvent.current(event),
  }, engine.homeWidth));
  const [look, setLook] = useState(readLook);
  const lookRef = useRef(look);
  const [powers, setPowers] = useState(readPowers);
  const powersRef = useRef(powers);
  const savedOnlineMatch = useRef('');
  const resumeAfterDialog = useRef(false);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const local = snapshot.mode === 'local';
  const online = snapshot.mode === 'online';
  const onlineRole = networkInfo.role;
  const onlineNames: [string, string] = onlineRole === 'host'
    ? [networkInfo.selfName || 'Host', networkInfo.rivalName || 'Guest']
    : [networkInfo.rivalName || 'Host', networkInfo.selfName || 'Guest'];

  const showNotice = useCallback((message: string) => {
    setNotice(message);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(''), 3600);
  }, []);

  const saveResult = useCallback((result: MatchResult) => {
    const key = `${result.mode}-${result.score.join('-')}-${result.bestRally}-${result.seconds}-${result.winner}`;
    if (result.mode === 'online' && savedOnlineMatch.current === key) return;
    savedOnlineMatch.current = key;
    const next = saveRecord(result, recordsRef.current);
    recordsRef.current = next.records;
    setRecords(next.records);
    if (!next.saved) showNotice('Your match is saved for this session. Browser storage is unavailable.');
  }, [showNotice]);

  useEffect(() => {
    engine.onChange = setSnapshot;
    engine.onSound = (effect, x, y) => {
      audio.play(effect);
      if (engine.mode === 'online' && network.info.role === 'host') network.sendEffect(effect, x ?? engine.ball.x, y ?? engine.ball.y);
    };
    engine.onFinish = (result) => {
      saveResult(result);
      if (result.mode === 'online' && network.info.role === 'host') network.sendFinish(result);
    };
    engine.onPracticeDone = (completed) => {
      if (completed) showNotice('You know the moves. Time for a real match.');
      setDialog('mode');
    };
    return () => {
      engine.onPracticeDone = undefined;
      engine.onChange = undefined;
      engine.onSound = undefined;
      engine.onFinish = undefined;
    };
  }, [engine, audio, network, saveResult, showNotice]);

  useEffect(() => {
    engine.playerNames = onlineNames;
    engine.onlineSide = onlineRole === 'host' ? 0 : 1;
  }, [engine, onlineNames, onlineRole]);

  useEffect(() => {
    audio.enabled = sound;
    saveSettings(snapshot.difficulty, sound, snapshot.mode);
  }, [audio, sound, snapshot.difficulty, snapshot.mode]);

  useEffect(() => () => {
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    network.dispose();
    audio.dispose();
  }, [audio, network]);

  useEffect(() => {
    network.choosePower(powersRef.current.picks[0]);
    network.chooseCharacter(lookRef.current.characters[0]);
    network.chooseHelmet(lookRef.current.helmets[0]);
    engine.setLook({ characters: [lookRef.current.characters[0], engine.characters[1]], helmets: [lookRef.current.helmets[0], engine.helmets[1]], court: lookRef.current.court });
  }, [engine, network]);

  useEffect(() => {
    audio.setMusic({
      on: look.music, court: snapshot.court, tense: snapshot.matchPoint !== null && snapshot.phase === 'playing',
      quiet: dialog !== null || ['ready', 'paused', 'over'].includes(snapshot.phase),
    });
  }, [audio, look.music, sound, dialog, snapshot.court, snapshot.matchPoint, snapshot.phase]);

  const changeLook = (change: Partial<typeof look>) => {
    const next = { ...lookRef.current, ...change };
    lookRef.current = next;
    setLook(next);
    saveLook(next);
  };
  const pickCharacter = (side: 0 | 1, id: CharacterId) => {
    const characters: [CharacterId, CharacterId] = [...lookRef.current.characters];
    characters[side] = id;
    changeLook({ characters });
    // A character brings their signature power, which can then be changed.
    pickPower(side, CHARACTERS[id].power);
    if (side === 0) network.chooseCharacter(id);
    if (engine.mode !== 'online' && (side === 0 || engine.mode === 'local')) {
      engine.setLook({ characters: side === 0 ? [id, engine.characters[1]] : [engine.characters[0], id] });
    }
  };
  const pickHelmet = (side: 0 | 1, id: HelmetChoice) => {
    const helmets: [HelmetChoice, HelmetChoice] = side === 0 ? [id, lookRef.current.helmets[1]] : [lookRef.current.helmets[0], id];
    changeLook({ helmets });
    if (side === 0) network.chooseHelmet(id);
    if (engine.mode !== 'online' && (side === 0 || engine.mode === 'local')) {
      engine.setLook({ helmets: side === 0 ? [id, engine.helmets[1]] : [engine.helmets[0], id] });
    }
  };
  const pickCourt = (court: CourtId) => {
    changeLook({ court });
    if (engine.mode !== 'online') engine.setLook({ court });
  };

  const changePowers = (change: Partial<typeof powers>) => {
    const next = { ...powersRef.current, ...change };
    powersRef.current = next;
    setPowers(next);
    savePowers(next);
    network.choosePower(next.picks[0]);
  };
  const pickPower = (side: 0 | 1, power: PowerId) => {
    const picks: [PowerId, PowerId] = [...powersRef.current.picks];
    picks[side] = power;
    changePowers({ picks });
  };

  // Every match starts with the latest picks. The bot chooses its own.
  const loadSetup = useCallback((second: PowerId, rival: CharacterId, rivalHelmet: HelmetChoice) => {
    engine.setLook({ characters: [lookRef.current.characters[0], rival], helmets: [lookRef.current.helmets[0], rivalHelmet], court: lookRef.current.court });
    engine.powersOn = powersRef.current.on;
    engine.powers = [powersRef.current.picks[0], second];
  }, [engine]);

  const interact = useCallback(() => audio.unlock(), [audio]);
  const startMatch = useCallback(() => {
    audio.unlock();
    loadSetup(powersRef.current.picks[1], lookRef.current.characters[1], lookRef.current.helmets[1]);
    engine.start();
  }, [audio, engine, loadSetup]);

  const startOnlineMatch = useCallback((asGuest: boolean) => {
    audio.unlock();
    const who: [string, string] = asGuest
      ? [network.info.rivalName || 'Host', network.info.selfName || 'Guest']
      : [network.info.selfName || 'Host', network.info.rivalName || 'Guest'];
    engine.replication = false;
    engine.playerNames = who;
    engine.onlineSide = asGuest ? 1 : 0;
    loadSetup(network.rivalPower, network.rivalCharacter, network.rivalHelmet);
    engine.start('online', asGuest ? engine.homeWidth : network.sharedCourtWidth);
    if (asGuest) engine.replication = true;
    // Only the host broadcasts the shared start. The guest mirrors host state.
    if (!asGuest) network.startMatch();
    resumeAfterDialog.current = false;
    savedOnlineMatch.current = '';
    setSnapshot(engine.snapshot);
    if (!asGuest) setDialog(null);
  }, [audio, engine, loadSetup, network]);

  const openDialog = useCallback((type: 'help' | 'leaderboard' | 'mode' | 'online') => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    resumeAfterDialog.current = ['playing', 'countdown', 'point'].includes(engine.phase);
    engine.pause();
    if (engine.mode === 'online' && network.info.status === 'connected') network.requestPause(true);
    setDialog(type);
  }, [engine, network]);

  const closeDialog = useCallback(() => {
    setDialog(null);
    if (resumeAfterDialog.current) {
      engine.resume();
      if (engine.mode === 'online' && network.info.status === 'connected') network.requestPause(false);
    }
    resumeAfterDialog.current = false;
  }, [engine, network]);

  const requestMatch = useCallback(() => {
    if (engine.phase === 'ready' || (engine.mode === 'online' && network.info.status !== 'connected')) {
      openDialog('mode');
      return;
    }
    if (engine.mode === 'online') {
      if (network.info.role === 'guest') {
        network.requestRematch();
        showNotice('Rematch request sent. Waiting for the host to serve again.');
      } else if (network.info.role === 'host') {
        startOnlineMatch(false);
        showNotice('Fresh online match. Shared countdown starting now.');
      }
      return;
    }
    startMatch();
  }, [engine, network, openDialog, showNotice, startMatch, startOnlineMatch]);

  const chooseMode = (mode: MatchMode) => {
    audio.unlock();
    if (network.info.status !== 'idle') network.leave();
    resumeAfterDialog.current = false;
    setDialog(null);
    engine.replication = false;
    loadSetup(powersRef.current.picks[1], lookRef.current.characters[1], lookRef.current.helmets[1]);
    engine.start(mode);
  };

  const startTutorial = () => {
    audio.unlock();
    if (network.info.status !== 'idle') network.leave();
    resumeAfterDialog.current = false;
    setDialog(null);
    engine.replication = false;
    engine.startPractice();
  };

  const openOnlineLobby = () => {
    if (network.info.status === 'connected' || network.info.status === 'waiting' || network.info.status === 'preparing' || network.info.status === 'joining') {
      setDialog('online');
      return;
    }
    if (network.info.status === 'closed' || network.info.status === 'error') network.reset();
    setDialog('online');
  };

  const closeOnlineLobby = useCallback(() => {
    // While the host is waiting, closing the modal should keep the invitation
    // alive. The lobby still has Cancel/Leave actions for an explicit exit.
    if (engine.mode !== 'online' && ['waiting', 'preparing', 'connected'].includes(network.info.status)) {
      setDialog(null);
      return;
    }
    network.leave();
    setDialog(null);
    if (resumeAfterDialog.current && engine.mode !== 'online') engine.resume();
    resumeAfterDialog.current = false;
    if (engine.mode === 'online' && engine.phase !== 'over') engine.pause();
    if (roomFromLink.current) {
      roomFromLink.current = '';
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [engine, network]);

  const handleOnlinePause = useCallback(() => {
    if (engine.mode !== 'online' || network.info.status !== 'connected') return;
    const pause = engine.phase !== 'paused';
    if (pause) engine.pause(); else engine.resume();
    network.requestPause(pause);
  }, [engine, network]);

  const handleOnlineInput = useCallback((controls: { left: boolean; right: boolean; jump: boolean }) => {
    if (network.info.role === 'guest') network.sendInput(controls);
  }, [network]);

  const handleOnlineAction = useCallback(() => network.sendAction(), [network]);
  const handleOnlinePower = useCallback(() => network.sendUsePower(), [network]);
  const skipTutorial = useCallback(() => engine.endPractice(), [engine]);

  const handleHostFrame = useCallback((hostEngine: GameEngine) => {
    if (hostEngine.mode === 'online' && network.info.role === 'host') network.pushHostState(hostEngine);
  }, [network]);

  useEffect(() => {
    networkEvent.current = (event) => {
      switch (event.type) {
        case 'state':
          if (engine.mode === 'online' && engine.replication) engine.applyRemoteState(event.state);
          break;
        case 'input':
          if (engine.mode === 'online') {
            // Buffer the press so a tap shorter than one frame still jumps.
            if (event.controls.jump && !engine.secondControls.jump) engine.queueJump(1);
            engine.secondControls = { ...event.controls };
          }
          break;
        case 'action':
          if (engine.mode === 'online') engine.queueAction(1);
          break;
        case 'use-power':
          if (engine.mode === 'online') engine.usePower(1);
          break;
        case 'start':
          if (network.info.role === 'guest') {
            setDialog(null);
            startOnlineMatch(true);
          }
          break;
        case 'lobby':
          if (event.lobby === 'playing') setDialog(null);
          break;
        case 'effect':
          audio.play(event.sound);
          if (event.sound !== 'charged' && event.x !== undefined && event.y !== undefined) engine.impact(event.sound, event.x, event.y);
          if (event.sound === 'win') engine.remoteCelebrate();
          break;
        case 'pause':
          if (event.paused) engine.pause();
          else if (engine.phase === 'paused') engine.resume();
          break;
        case 'rematch-request':
          if (network.info.role === 'host') {
            showNotice(`${network.info.rivalName || 'Your rival'} wants a rematch. Serving again!`);
            startOnlineMatch(false);
          }
          break;
        case 'finish':
          saveResult(event.result);
          break;
        case 'closed':
          engine.pause();
          showNotice('Your friend disconnected. The online match is paused.');
          setDialog('online');
          break;
      }
    };
  }, [audio, engine, network, saveResult, showNotice, startOnlineMatch]);

  const playFromDialog = () => {
    if (engine.phase === 'ready') { setDialog('mode'); return; }
    const shouldStart = engine.phase === 'over';
    closeDialog();
    if (shouldStart) requestMatch();
    else if (engine.phase === 'paused') engine.resume();
  };

  const chooseDifficulty = (difficulty: Difficulty) => {
    engine.setDifficulty(difficulty);
    if (engine.phase !== 'ready') {
      const selected = difficulties.find((item) => item.id === difficulty);
      showNotice(`${selected?.name} mode. ${selected?.description}`);
    }
  };

  const rankedRecords = records
    .filter((record) => boardFilter === 'all'
      || (boardFilter === 'local' ? record.mode === 'local'
        : boardFilter === 'online' ? record.mode === 'online'
          : record.mode === 'ai' && record.difficulty === boardFilter))
    .sort((a, b) => b.points - a.points || new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 10);

  return <div className="app-shell">
    <header className="site-header">
      <a className="brand" href="#" aria-label="Headspace home" onClick={(event) => { event.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><BallMark size={37} /><span>headspace<span className="brand-period">.</span></span></a>
      <span className="brand-tagline">PLAY A LITTLE.</span>
      <nav className="header-nav" aria-label="Main navigation">
        <button className="nav-button" onClick={() => openDialog('help')} aria-label="How to play"><Icon name="help" size={18} /><span>How to play</span></button>
        <button className="nav-button" onClick={() => openDialog('leaderboard')} aria-label="Leaderboard"><Icon name="trophy" size={18} /><span>Leaderboard</span></button>
        <span className="nav-divider" />
        <button className="nav-button music-toggle" onClick={() => { audio.unlock(); changeLook({ music: !look.music }); }} aria-label={look.music ? 'Turn music off' : 'Turn music on'} aria-pressed={look.music} title={look.music ? 'Music on' : 'Music off'}><Icon name="music" size={18} /><span>Music {look.music ? 'on' : 'off'}</span></button>
        <button className="nav-button sound-toggle" onClick={() => { audio.enabled = !sound; if (!sound) audio.unlock(); setSound(!sound); }} aria-label={sound ? 'Turn sound off' : 'Turn sound on'} aria-pressed={sound} title={sound ? 'Sound on' : 'Sound off'}><Icon name={sound ? 'sound' : 'muted'} size={19} /><span>Sound {sound ? 'on' : 'off'}</span></button>
      </nav>
    </header>

    <main className="main-content">
      <section className="page-heading" aria-label="Welcome to Headspace">
        <div className="heading-copy"><h1>A little friendly competition.</h1><p>Keep the ball up. Keep the good times going.</p></div>
        {online ? <div className="online-match-note"><span className="control-label">ONLINE MATCH</span><span><Icon name="wifi" size={18} /> {onlineNames[0]} <b>vs</b> {onlineNames[1]} {networkInfo.latency !== null && <em>{networkInfo.latency}ms</em>}</span></div> : local ? <div className="local-match-note"><span className="control-label">LOCAL TWO-PLAYER</span><span><Icon name="keyboard" size={19} /> Same screen. Twice the fun.</span></div> : <div className="difficulty-control"><span className="control-label">PICK YOUR PACE</span><div className="difficulty-options" aria-label="AI difficulty">{difficulties.map((difficulty, index) => <button key={difficulty.id} className={snapshot.difficulty === difficulty.id ? 'selected' : ''} aria-pressed={snapshot.difficulty === difficulty.id} onClick={() => chooseDifficulty(difficulty.id)} title={difficulty.description}><DifficultyBars level={index + 1} />{difficulty.name}</button>)}</div></div>}
      </section>

      <GameCourt engine={engine} snapshot={snapshot} blocked={dialog !== null} onStart={requestMatch} onInteract={interact} onLeaderboard={() => openDialog('leaderboard')} onChooseMode={() => openDialog('mode')} onNotice={showNotice} onlineRole={onlineRole ?? undefined} onlineNames={onlineNames} onlineLatency={networkInfo.latency} onOnlineInput={handleOnlineInput} onHostFrame={handleHostFrame} onOnlinePause={handleOnlinePause} onOnlineAction={handleOnlineAction} onOnlinePower={handleOnlinePower} onTutorial={startTutorial} onSkipTutorial={skipTutorial} />

      <section className={`quick-guide ${local ? 'local-guide' : ''} ${online ? 'online-guide' : ''}`} aria-label="Quick game instructions">
        <div className="guide-intro"><Icon name={online ? 'wifi' : 'keyboard'} size={23} /><span>{online ? 'Same court. Different homes.' : 'Simple controls.'}<br /><strong>{online ? 'Played live over the internet.' : 'Endless one-more-rounds.'}</strong></span></div>
        {local ? <>
          <div className="guide-item"><div className="key-group"><kbd>A</kbd><kbd>D</kbd><span className="key-or">+</span><kbd>W</kbd><kbd>S</kbd></div><span><strong>Player 1</strong>: A/D move, W or Space jump, S smash</span></div>
          <div className="guide-item player-two-guide"><div className="key-group"><kbd><Icon name="left" size={13} /></kbd><kbd><Icon name="right" size={13} /></kbd><span className="key-or">+</span><kbd><Icon name="up" size={13} /></kbd><kbd><Icon name="down" size={13} /></kbd></div><span><strong>Player 2</strong>: Left/Right move, Up jump, Down smash</span></div>
        </> : <>
          <div className="guide-item"><div className="key-group"><kbd>A</kbd><kbd>D</kbd><span className="key-or">or</span><kbd><Icon name="left" size={13} /></kbd><kbd><Icon name="right" size={13} /></kbd></div><span>Move left &amp; right</span></div>
          <div className="guide-item"><div className="key-group"><kbd className="space-key">space</kbd><span className="key-or">or</span><kbd><Icon name="up" size={13} /></kbd></div><span>Jump &amp; head the ball</span></div>
        </>}
        <div className="guide-tip"><Icon name="head" size={25} /><p><span className="tip-keys"><kbd>S</kbd> or <kbd><Icon name="down" size={11} /></kbd></span><b className="tip-touch">Smash button:</b> Smash in the air. Dash on the run.<br /><span>Standing still, it sets the ball up for your own smash.</span></p></div>
      </section>

      <footer className="site-footer"><p>A tiny game for a better break.</p><span><Icon name="spark" size={13} /> GOOD SPORT. GOOD HEADSPACE.</span><button onClick={() => openDialog('help')}>Fair play, by design <Icon name="arrow" size={13} /></button></footer>
    </main>

    {dialog === 'mode' && <Modal titleId="mode-title" onClose={closeDialog} className="mode-modal">
      <span className="modal-eyebrow">A LITTLE FRIENDLY COMPETITION</span>
      <h2 id="mode-title">Who&apos;s on the <em>other side?</em></h2>
      <p className="modal-intro">{snapshot.phase === 'paused' ? 'Your match is paused. Pick a mode to start fresh, or close this menu to keep playing.' : 'Challenge the bot, share the couch, or connect with someone on another device.'}</p>
      <MatchSetup characters={look.characters} onCharacter={pickCharacter} helmets={look.helmets} onHelmet={pickHelmet} powersOn={powers.on} powers={powers.picks} onPower={pickPower} onTogglePowers={(on) => changePowers({ on })} court={look.court} onCourt={online && networkInfo.status === 'connected' ? undefined : pickCourt} twoPlayers />
      <div className="mode-choices">
        <button className="mode-option" onClick={() => chooseMode('ai')} aria-label="Play against AI"><span className="mode-option-avatar"><Avatar id="bolt" side={1} size={46} /></span><span className="mode-option-copy"><strong>Against AI</strong><small>One human. One clever bot. Three difficulty levels.</small></span><Icon name="arrow" size={20} /></button>
        <button className="mode-option two-player-option" onClick={() => chooseMode('local')} aria-label="Play two players"><span className="mode-option-avatar mode-option-duo"><Avatar id={look.characters[0]} helmet={look.helmets[0]} side={0} /><Avatar id={look.characters[1]} helmet={look.helmets[1]} side={1} /></span><span className="mode-option-copy"><strong>Two players</strong><small>Two humans. One device. Right beside you.</small></span><Icon name="arrow" size={20} /></button>
        <button className="mode-option online-option" onClick={openOnlineLobby} aria-label="Play online" disabled={online && networkInfo.status === 'connected'}><span className="mode-option-avatar online-mode-avatar"><Icon name="wifi" size={26} /><i>NEW</i></span><span className="mode-option-copy"><strong>{online && networkInfo.status === 'connected' ? 'Online match live' : 'Play online'}</strong><small>Another device, anywhere. Share a private friend code.</small></span><Icon name={online && networkInfo.status === 'connected' ? 'check' : 'arrow'} size={20} /></button>
      </div>
      <div className="mode-controls-guide" aria-label="Two-player keyboard controls">
        <div><span>PLAYER 1 / GREEN</span><p><kbd>A</kbd><kbd>D</kbd><small>move</small></p><p><kbd>W</kbd><small>or</small><kbd className="space-key">space</kbd><small>jump</small></p><p><kbd>S</kbd><small>smash / dash / set</small></p><p><kbd>E</kbd><small>power</small></p></div>
        <div><span>PLAYER 2 / CORAL</span><p><kbd><Icon name="left" size={13} /></kbd><kbd><Icon name="right" size={13} /></kbd><small>move</small></p><p><kbd><Icon name="up" size={13} /></kbd><small>jump</small></p><p><kbd><Icon name="down" size={13} /></kbd><small>smash / dash / set</small></p><p><kbd>/</kbd><small>power</small></p></div>
      </div>
      <p className="mode-touch-note">On a touch screen? You each get your own controls. Landscape gives you a little more elbow room. Online play works on phones and computers through an encrypted peer-to-peer link.</p>
    </Modal>}

    {dialog === 'online' && <OnlineLobby
      info={networkInfo}
      savedName={profileName}
      initialCode={roomFromLink.current}
      onHost={(name) => { audio.unlock(); saveProfileName(name); setProfileName(name); network.host(name); }}
      onJoin={(name, code) => { audio.unlock(); saveProfileName(name); setProfileName(name); network.join(name, code); }}
      onStart={() => startOnlineMatch(false)}
      onClose={closeOnlineLobby}
      onLeave={() => network.leave()}
      onNotice={showNotice}
      picker={<MatchSetup characters={look.characters} onCharacter={pickCharacter} helmets={look.helmets} onHelmet={pickHelmet} powersOn={networkInfo.role === 'guest' || powers.on} powers={powers.picks} onPower={pickPower} onTogglePowers={networkInfo.role === 'guest' ? undefined : (on) => changePowers({ on })} court={look.court} onCourt={networkInfo.role === 'guest' ? undefined : pickCourt} ownSide={networkInfo.role === 'guest' ? 1 : 0} />}
    />}

    {dialog === 'help' && <Modal titleId="help-title" onClose={closeDialog} className="help-modal">
      <span className="modal-eyebrow">THE SHORT VERSION</span>
      <h2 id="help-title">Use your <em>head.</em></h2>
      <button className="text-button tutorial-link" onClick={startTutorial} disabled={online && networkInfo.status === 'connected'}>Play the 30-second tutorial <Icon name="arrow" size={14} /></button>
      <p className="modal-intro">{online ? 'Two friends, two devices, one shared physics court. The host keeps the ball honest; your controls travel over an encrypted peer-to-peer link.' : local ? 'Two humans and a ball that really wants to hit the ground. Keep it off your side and let the best head win.' : 'You, a bot, and a ball that really wants to hit the ground. Don\'t let it happen on your side.'}</p>
      <div className="help-controls">
        <div><span className="help-step">01</span><div><h3>Find your feet.</h3><p>{online ? 'The host plays the green side on the left; the guest plays coral on the right. Move with A/D or the arrow keys.' : local ? 'Player 1 is green, on the left: move with A/D. Player 2 is coral, on the right: move with Left/Right.' : 'Move under the ball. You\'re the green player on the left.'}</p></div><div className="key-group"><kbd>A</kbd><kbd>D</kbd><span> / </span><kbd><Icon name="left" size={13} /></kbd><kbd><Icon name="right" size={13} /></kbd></div></div>
        <div><span className="help-step">02</span><div><h3>Make some airtime.</h3><p>{local ? 'Player 1 jumps with W or Space; Player 2 jumps with Up. Your heads hit automatically. Jump for a punchier return.' : 'Your head hits automatically on contact. Jump for a punchier return; move into the ball to change its angle.'}</p></div><div className="key-group">{local ? <><kbd>W</kbd><span> / </span><kbd><Icon name="up" size={13} /></kbd></> : <><kbd className="space-key">space</kbd><span> / </span><kbd>W</kbd></>}</div></div>
        <div><span className="help-step">03</span><div><h3>One button. Three moves.</h3><p>In the air it smashes; press just before contact for a perfect hit. On the run it dashes, to save a low ball. Standing still it sets the ball up high.</p></div><div className="key-group"><kbd>S</kbd><span> / </span><kbd><Icon name="down" size={13} /></kbd></div></div>
        <div><span className="help-step">04</span><div><h3>Charge your power.</h3><p>Every hit fills your meter, and smashes, perfect hits and saves fill it faster. When it is full, use it. Pick your power, or Classic without powers, from Change mode.</p></div><div className="key-group"><kbd>E</kbd></div></div>
        <div><span className="help-step">05</span><div><h3>Own your half.</h3><p>Land the ball on your opponent&apos;s side to score. You get three touches to send it back; a fourth gives them the point. First to 11 wins, with a two-point lead.</p></div><Icon name="trophy" size={26} /></div>
      </div>
      <div className="help-smallprint"><p><strong>On your phone?</strong> {local ? 'Use your own color-coded controls below the court. Both players can move and jump at the same time. Rotate to landscape for more room.' : online ? 'Use the touch controls below the court. Pause is shared, so both players get a breather.' : 'Use the left/right and Jump buttons below the court. You can hold move and jump together.'} The Smash button also dashes and sets. Power lights up when your meter is full.</p><p><strong>Need a minute?</strong> Press <kbd>P</kbd> or <kbd>esc</kbd> to pause. {online ? 'Online pauses are synced with your friend.' : 'Press R for an instant restart.'} Use Change mode to choose a different opponent.</p></div>
      <div className="fair-play-note"><Icon name="check" size={18} /><p><strong>Same court. Same rules.</strong> {online ? 'The host runs one authoritative physics simulation. The guest sends only controls, so neither side can invent a score. The host can start a rematch when either player asks.' : local ? 'No bot. No advantages. Both players have exactly the same speed, jump, and heading power.' : 'The bot has your speed, jump, and heading power. Higher difficulty makes it think faster, not bend physics.'}</p></div>
      <button className="primary-button modal-cta" onClick={playFromDialog}>{snapshot.phase === 'ready' || snapshot.phase === 'over' ? 'Got it. Let\'s play.' : 'Back to the court'}<Icon name="arrow" size={19} /></button>
    </Modal>}

    {dialog === 'leaderboard' && <Modal titleId="leaderboard-title" onClose={closeDialog} className="leaderboard-modal">
      <span className="modal-eyebrow">A LITTLE WELL-EARNED BRAGGING</span>
      <h2 id="leaderboard-title">Your court <em>records.</em></h2>
      <p className="modal-intro">Great rallies deserve to be remembered.</p>
      <div className="leaderboard-toolbar"><span><Icon name="trophy" size={16} /> LOCAL LEADERBOARD</span><label className="filter-label"><span className="sr-only">Filter matches</span><select value={boardFilter} onChange={(event) => setBoardFilter(event.target.value as 'all' | 'local' | 'online' | Difficulty)}><option value="all">All matches</option><option value="local">Two players</option><option value="online">Online matches</option>{difficulties.map((difficulty) => <option key={difficulty.id} value={difficulty.id}>AI / {difficulty.name}</option>)}</select><Icon name="chevron" size={16} /></label></div>
      {rankedRecords.length > 0 ? <div className="table-scroll"><table className="leaderboard-table"><thead><tr><th>#</th><th>MATCH</th><th>MODE</th><th>BEST RALLY</th><th>SCORE</th></tr></thead><tbody>{rankedRecords.map((record, index) => <tr key={record.id}><td className={index === 0 ? 'first-place' : ''}>{index === 0 ? <Icon name="trophy" size={18} /> : String(index + 1).padStart(2, '0')}</td><td><strong className={record.winner === 0 ? 'record-win' : record.mode !== 'ai' ? 'record-player-two' : 'record-loss'}>{record.score[0]} : {record.score[1]} <span>{record.mode === 'local' ? `P${record.winner + 1} WINS` : record.mode === 'online' ? `${record.winner === 0 ? 'HOST' : 'GUEST'} WINS` : record.won ? 'WIN' : 'LOSS'}</span></strong><small>{new Date(record.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</small></td><td className="capitalize">{record.mode === 'local' ? '2 players' : record.mode === 'online' ? <span className="online-record"><Icon name="wifi" size={11} /> Online</span> : record.difficulty}</td><td>{record.bestRally} <span className="muted-text">hits</span></td><td className="record-points">{record.points.toLocaleString()}</td></tr>)}</tbody></table></div> : <div className="empty-leaderboard"><div className="empty-trophy"><Icon name="trophy" size={35} /></div><h3>{records.length ? 'A new challenge. A clean slate.' : 'Your first great game awaits.'}</h3><p>{records.length ? 'Finish a match in this mode to start your collection.' : 'Finish a match to earn your spot on the board.'}</p></div>}
      <p className="scoring-note">100 per point. 25 per best-rally hit. 1,000 for a win.<br />Against AI: your score. Local and online: the winning player&apos;s score.</p>
      <div className="leaderboard-bottom"><span><Icon name="check" size={14} /> Saved on this device. Just for you.</span><button className="primary-button" onClick={playFromDialog}>{snapshot.phase === 'ready' || snapshot.phase === 'over' ? 'Make some history' : 'Back to the court'}<Icon name="arrow" size={18} /></button></div>
    </Modal>}

    {notice && <div className="toast" role="status"><Icon name="check" size={17} /><span>{notice}</span><button onClick={() => setNotice('')} aria-label="Dismiss notification"><Icon name="close" size={16} /></button></div>}
  </div>;
}
