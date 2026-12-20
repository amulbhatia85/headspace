import { useEffect, useRef } from 'react';
import { CHARACTER_IDS, characterAsset, type CharacterId, type Mood } from '../game/characters';
import { HELMET_IDS, type HelmetChoice } from '../game/helmets';
import type { CourtId } from '../game/courts';
import type { Side } from '../game/engine';
import { drawCourtPreview } from '../game/renderer';

const THUMB_ROWS: Partial<Record<Mood, number>> = { happy: 1, sad: 2 };

export function Avatar({ id, helmet = 'none', side, size = 42, mood = 'calm' }: { id: CharacterId; helmet?: HelmetChoice; side?: Side; size?: number; mood?: Mood }) {
  const strip: readonly string[] = helmet === 'none' ? CHARACTER_IDS : HELMET_IDS;
  const column = strip.indexOf(helmet === 'none' ? id : helmet);
  return <span className={`avatar ${side === undefined ? '' : side === 0 ? 'is-green' : 'is-coral'}`} style={{ width: size, height: size }} aria-hidden="true">
    <i style={{
      backgroundImage: `url("${characterAsset(helmet === 'none' ? 'thumbs' : 'helm-thumbs')}")`,
      backgroundSize: `${strip.length * 100}% 300%`,
      backgroundPosition: `${column / (strip.length - 1) * 100}% ${(THUMB_ROWS[mood] ?? 0) * 50}%`,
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
