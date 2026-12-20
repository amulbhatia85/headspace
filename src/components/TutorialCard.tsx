import { useState } from 'react';
import { LESSONS } from '../game/engine';
import { Icon } from './Icons';

const lessons = [
  { title: 'Find your feet', text: 'Run under the ball.', keys: 'A / D or arrow keys', touch: 'Left and right buttons' },
  { title: 'Meet it in the air', text: 'Jump and head the ball over the wall.', keys: 'Space, W or Up', touch: 'Jump button' },
  { title: 'Set it up', text: 'Stand still under the ball and press just before it lands on you.', keys: 'S or Down', touch: 'Smash button, standing still' },
  { title: 'Smash it', text: 'Jump, then press just before you touch the ball.', keys: 'Jump, then S or Down', touch: 'Jump, then Smash' },
  { title: 'Save it', text: 'Run right and dash to reach the low ball.', keys: 'Hold D, press S', touch: 'Hold right, tap Smash' },
  { title: 'Unleash your power', text: 'Hits fill your meter. It is full now: use it, then hit the ball.', keys: 'E', touch: 'Power button' },
];

export function TutorialCard({ lesson, done, onSkip }: { lesson: number; done: boolean; onSkip: () => void }) {
  const [touch] = useState(() => window.matchMedia('(pointer: coarse)').matches);
  const step = lessons[lesson];
  return <div className={`tutorial-card ${done ? 'is-done' : ''}`}>
    <div className="tutorial-progress" aria-hidden="true">{lessons.map((item, index) => <i key={item.title} className={index < lesson || (index === lesson && done) ? 'filled' : index === lesson ? 'current' : ''} />)}</div>
    <div aria-live="polite">
      <strong>{done ? <><Icon name="check" size={17} /> Nice!</> : step.title}</strong>
      <p>{done ? (lesson + 1 === LESSONS ? 'That is every move.' : 'Next one coming up.') : step.text}</p>
      {!done && <span className="tutorial-keys">{touch ? step.touch : step.keys}</span>}
    </div>
    <button className="text-button" onClick={onSkip}>Skip tutorial</button>
  </div>;
}
