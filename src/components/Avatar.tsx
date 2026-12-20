import { useEffect, useRef } from 'react';
import { CHARACTER_IDS, characterAsset, type CharacterId, type Mood } from '../game/characters';
import type { CourtId } from '../game/courts';
import type { Side } from '../game/engine';
import { drawCourtPreview } from '../game/renderer';

const THUMB_ROWS: Partial<Record<Mood, number>> = { happy: 1, sad: 2 };

export function Avatar({ id, side, size = 42, mood = 'calm' }: { id: CharacterId; side?: Side; size?: number; mood?: Mood }) {
  return <span className={`avatar ${side === undefined ? '' : side === 0 ? 'is-green' : 'is-coral'}`} style={{ width: size, height: size }} aria-hidden="true">
    <i style={{
      backgroundImage: `url("${characterAsset('thumbs')}")`,
      backgroundPosition: `${CHARACTER_IDS.indexOf(id) / (CHARACTER_IDS.length - 1) * 100}% ${(THUMB_ROWS[mood] ?? 0) * 50}%`,
    }} />
  </span>;
}

export function CourtThumb({ id }: { id: CourtId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.width = 360;
    canvas.height = 180;
    drawCourtPreview(ctx, id, 360, 180);
  }, [id]);
  return <canvas ref={ref} className="court-thumb" aria-hidden="true" />;
}
