import { useState } from 'react';
import { characterAsset, CHARACTER_IDS, CHARACTERS, type CharacterId } from '../game/characters';
import { ARENA_IDS, COUNTRY_IDS, COURTS, type CourtId } from '../game/courts';
import { HELMET_IDS, HELMETS, type HelmetChoice } from '../game/helmets';
import { POWER_IDS, POWERS, type PowerId } from '../game/powers';
import { Avatar, CourtThumb } from './Avatar';
import { Icon } from './Icons';

interface Props {
  characters: [CharacterId, CharacterId];
  onCharacter: (side: 0 | 1, id: CharacterId) => void;
  helmets: [HelmetChoice, HelmetChoice];
  onHelmet: (side: 0 | 1, id: HelmetChoice) => void;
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

type Tab = 'character' | 'helmet' | 'power' | 'court';

export function MatchSetup({ characters, onCharacter, helmets, onHelmet, powersOn, powers, onPower, onTogglePowers, court, onCourt, twoPlayers = false, ownSide = 0 }: Props) {
  const [tab, setTab] = useState<Tab>('character');
  const [side, setSide] = useState<0 | 1>(0);
  const character = CHARACTERS[characters[side]];
  const power = POWERS[powers[side]];
  const helmet = helmets[side] === 'none' ? null : HELMETS[helmets[side]];
  // On the Helmet tab the stage takes the helmet's colors and describes it.
  const theme = tab === 'helmet' && helmet ? helmet : character;
  const tabs: [Tab, string][] = [['character', 'Character'], ['helmet', 'Helmet'], ['power', 'Power'], ...(onCourt ? [['court', 'Court'] as [Tab, string]] : [])];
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

    {(tab === 'character' || tab === 'helmet') && <>
      <div className="character-stage" style={{ '--hero': theme.main, '--hero-dark': theme.dark, '--hero-accent': theme.accent } as React.CSSProperties}>
        <div className="hero-figure" key={`${character.id}-${helmets[side]}`} role="img" aria-label={`${character.name}${helmet ? ` wearing the ${helmet.name} helmet` : ''}`}>
          {helmet
            ? <><img src={characterAsset(`${character.id}-body`)} width={720} height={900} alt="" /><img src={characterAsset(`helm-${helmet.id}-full`)} width={720} height={900} alt="" /></>
            : <img src={characterAsset(`${character.id}-full`)} width={720} height={900} alt="" />}
        </div>
        <div className="character-card" aria-live="polite">
          <small>{tab === 'character' ? character.role : helmet?.style ?? 'No helmet'}</small>
          <h3>{tab === 'character' ? character.name : helmet?.name ?? character.name}</h3>
          <p>{tab === 'character' ? character.text : helmet?.text ?? 'Pick a helmet below to cover the face. It is only for looks.'}</p>
          {tab === 'character' && powersOn && <span className="character-power"><Icon name={character.power} size={17} /><span><b>{POWERS[character.power].name}</b>Signature power</span></span>}
        </div>
      </div>
      {tab === 'character' && <div className="character-grid">{CHARACTER_IDS.map((id) => <button key={id} aria-pressed={characters[side] === id} onClick={() => onCharacter(side, id)} style={{ '--hero': CHARACTERS[id].main } as React.CSSProperties}>
        <Avatar id={id} size={54} side={twoPlayers ? side : ownSide} mood={characters[side] === id ? 'happy' : 'calm'} /><span>{CHARACTERS[id].name}</span>
      </button>)}</div>}
      {tab === 'helmet' && <div className="character-grid helmet-grid">{(['none', ...HELMET_IDS] as HelmetChoice[]).map((id) => <button key={id} aria-pressed={helmets[side] === id} onClick={() => onHelmet(side, id)} style={{ '--hero': id === 'none' ? character.main : HELMETS[id].accent } as React.CSSProperties}>
        <Avatar id={character.id} helmet={id} size={54} side={twoPlayers ? side : ownSide} /><span>{id === 'none' ? 'No helmet' : HELMETS[id].name}</span>
      </button>)}</div>}
    </>}

    {tab === 'power' && (powersOn ? <>
      <div className="power-grid">{POWER_IDS.map((id) => <button key={id} aria-pressed={powers[side] === id} onClick={() => onPower(side, id)} style={{ '--power': POWERS[id].color } as React.CSSProperties}><Icon name={id} size={22} /><span>{POWERS[id].name}</span></button>)}</div>
      <p aria-live="polite"><strong>{power.text}</strong><br />Counter: {power.counter}</p>
    </> : <p><strong>Classic: no meter and no powers.</strong><br />Just timing, smashes and saves.</p>)}

    {tab === 'court' && onCourt && <>
      {([['Arenas', ARENA_IDS], ['World tour', COUNTRY_IDS]] as [string, readonly CourtId[]][]).map(([label, ids]) => <div key={label}>
        <h4 className="court-group">{label}</h4>
        <div className="court-grid">{ids.map((id) => <button key={id} aria-pressed={court === id} onClick={() => onCourt(id)}><CourtThumb id={id} /><span>{COURTS[id].name}</span></button>)}</div>
      </div>)}
      <p aria-live="polite"><strong>{COURTS[court].text}</strong><br />Every court plays exactly the same.</p>
    </>}
  </section>;
}
