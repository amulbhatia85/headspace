import { useEffect, useRef } from 'react';
import { drawHead, type CharacterId, type Mood } from '../game/characters';
import type { CourtId } from '../game/courts';
import type { Side } from '../game/engine';
import { drawCourtPreview } from '../game/renderer';

export function Avatar({ id, side, size = 42, mood = 'calm' }: { id: CharacterId; side?: Side; size?: number; mood?: Mood }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const pixels = Math.round(size * Math.min(window.devicePixelRatio || 1, 2.5));
    canvas.width = pixels;
    canvas.height = pixels;
    ctx.scale(pixels / 100, pixels / 100);
    if (side !== undefined) {
      ctx.fillStyle = side === 0 ? '#b9cbaa' : '#e2bda6';
      ctx.beginPath();
      ctx.arc(50, 50, 49, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.translate(50, 57);
    ctx.scale(1.12, 1.12);
    drawHead(ctx, id, { mood, lookX: side === 1 ? -1.4 : side === 0 ? 1.4 : 0, lookY: 0, blink: false, time: 0 });
  }, [id, side, size, mood]);
  return <canvas ref={ref} className="avatar" style={{ width: size, height: size }} aria-hidden="true" />;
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
