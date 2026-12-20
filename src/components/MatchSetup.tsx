import { useState } from 'react';
import { characterAsset, CHARACTER_IDS, CHARACTERS, type CharacterId } from '../game/characters';
import { COURT_IDS, COURTS, type CourtId } from '../game/courts';
import { POWER_IDS, POWERS, type PowerId } from '../game/powers';
import { Avatar, CourtThumb } from './Avatar';
import { Icon } from './Icons';

interface Props {
  characters: [CharacterId, CharacterId];
  onCharacter: (side: 0 | 1, id: CharacterId) => void;
  powersOn: boolean;
  powers: [PowerId, PowerId];
  onPower: (side: 0 | 1, id: PowerId) => void;
  // Omitted for an online guest: the host decides these.
  onTogglePowers?: (on: boolean) => void;
  court: CourtId;
  onCourt?: (id: CourtId) => void;
  twoPlayers?: boolean;
  ownSide?: 0 | 1;
}

type Tab = 'character' | 'power' | 'court';

export function MatchSetup({ characters, onCharacter, powersOn, powers, onPower, onTogglePowers, court, onCourt, twoPlayers = false, ownSide = 0 }: Props) {
  const [tab, setTab] = useState<Tab>('character');
  const [side, setSide] = useState<0 | 1>(0);
  const character = CHARACTERS[characters[side]];
  const power = POWERS[powers[side]];
  const tabs: [Tab, string][] = [['character', 'Character'], ['power', 'Power'], ...(onCourt ? [['court', 'Court'] as [Tab, string]] : [])];
  return <section className="match-setup" aria-label="Match setup">
    <div className="setup-tabs" role="group" aria-label="Match setup">
      {tabs.map(([id, label]) => <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>)}
    </div>
    {tab !== 'court' && (twoPlayers || tab === 'power') && <div className="setup-row">
      {twoPlayers
        ? <div className="picker-tabs" role="group" aria-label="Choosing for">
          <button aria-pressed={side === 0} onClick={() => setSide(0)}>You</button>
          <button aria-pressed={side === 1} onClick={() => setSide(1)}>Player 2</button>
        </div>
        : <span />}
      {tab === 'power' && onTogglePowers && <label className="power-switch"><input type="checkbox" role="switch" checked={powersOn} onChange={(event) => onTogglePowers(event.target.checked)} /><i aria-hidden="true" /><span>Powers</span></label>}
    </div>}

    {tab === 'character' && <>
      <div className="character-stage" style={{ '--hero': character.main, '--hero-dark': character.dark, '--hero-accent': character.accent } as React.CSSProperties}>
        <img key={character.id} src={characterAsset(`${character.id}-full`)} width={720} height={900} alt={`${character.name}, full figure`} />
        <div className="character-card" aria-live="polite">
          <small>{character.role}</small>
          <h3>{character.name}</h3>
          <p>{character.text}</p>
          {powersOn && <span className="character-power"><Icon name={character.power} size={17} /><span><b>{POWERS[character.power].name}</b>Signature power</span></span>}
        </div>
      </div>
      <div className="character-grid">{CHARACTER_IDS.map((id) => <button key={id} aria-pressed={characters[side] === id} onClick={() => onCharacter(side, id)} style={{ '--hero': CHARACTERS[id].main } as React.CSSProperties}>
        <Avatar id={id} size={54} side={twoPlayers ? side : ownSide} mood={characters[side] === id ? 'happy' : 'calm'} /><span>{CHARACTERS[id].name}</span>
      </button>)}</div>
    </>}

    {tab === 'power' && (powersOn ? <>
      <div className="power-grid">{POWER_IDS.map((id) => <button key={id} aria-pressed={powers[side] === id} onClick={() => onPower(side, id)} style={{ '--power': POWERS[id].color } as React.CSSProperties}><Icon name={id} size={22} /><span>{POWERS[id].name}</span></button>)}</div>
      <p aria-live="polite"><strong>{power.text}</strong><br />Counter: {power.counter}</p>
    </> : <p><strong>Classic: no meter and no powers.</strong><br />Just timing, smashes and saves.</p>)}

    {tab === 'court' && onCourt && <>
      <div className="court-grid">{COURT_IDS.map((id) => <button key={id} aria-pressed={court === id} onClick={() => onCourt(id)}><CourtThumb id={id} /><span>{COURTS[id].name}</span></button>)}</div>
      <p aria-live="polite"><strong>{COURTS[court].text}</strong><br />Every court plays exactly the same.</p>
    </>}
  </section>;
}
