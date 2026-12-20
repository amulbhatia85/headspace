import type { CSSProperties } from 'react';
import type { PowerId } from '../game/powers';

export type IconName = 'arrow' | 'left' | 'right' | 'up' | 'play' | 'pause' | 'restart' | 'sound' | 'muted' | 'expand' | 'shrink' | 'help' | 'trophy' | 'close' | 'sun' | 'check' | 'spark' | 'keyboard' | 'head' | 'chevron' | 'wifi' | 'copy' | 'lock' | 'users' | 'bolt' | 'down' | PowerId;

const paths: Record<IconName, React.ReactNode> = {
  arrow: <><path d="M4 12h15M13 5l7 7-7 7" /></>,
  left: <><path d="M20 12H5m7-7-7 7 7 7" /></>,
  right: <><path d="M4 12h15m-7-7 7 7-7 7" /></>,
  up: <><path d="M12 20V5M5 12l7-7 7 7" /></>,
  play: <path d="m9 5 11 7-11 7V5Z" />,
  pause: <><path d="M9 5v14M15 5v14" strokeWidth="2.5" /></>,
  restart: <><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6" /></>,
  sound: <><path d="m11 4-6 5H2v6h3l6 5V4Z" /><path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14" /></>,
  muted: <><path d="m11 4-6 5H2v6h3l6 5V4Z" /><path d="m16 9 6 6m0-6-6 6" /></>,
  expand: <><path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5" /></>,
  shrink: <><path d="M3 8h5V3m13 5h-5V3M8 21v-5H3m13 5v-5h5" /></>,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.5 8.5a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4M12 16h.01" /></>,
  trophy: <><path d="M8 3h8v6a4 4 0 0 1-8 0V3Zm0 2H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4m-4 1v5m-4 3h8m-7-3h6" /></>,
  close: <><path d="m6 6 12 12M6 18 18 6" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  spark: <><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z" /></>,
  keyboard: <><rect x="2" y="5" width="20" height="14" rx="3" /><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 12h.01M10 12h.01M14 12h.01M18 12h.01M7 15h10" /></>,
  head: <><path d="M7 20v-3a7 7 0 1 1 10-6l2 3h-3v3h-3v3M6 7h10" /><circle cx="14" cy="10" r=".6" fill="currentColor" /></>,
  chevron: <path d="m8 10 4 4 4-4" />,
  wifi: <><path d="M2.5 8.5a14 14 0 0 1 19 0M5.5 12a9.5 9.5 0 0 1 13 0M8.7 15.5a4.8 4.8 0 0 1 6.6 0" /><circle cx="12" cy="19" r="1" fill="currentColor" stroke="none" /></>,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>,
  lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></>,
  bolt: <path d="M13 2 5 13.5h6L10 22l9-12.5h-6.5L13 2Z" />,
  down: <><path d="M12 4v15M5 12l7 7 7-7" /></>,
  fire: <path d="M12 22a7 7 0 0 0 7-7c0-4-3-6-4-10-3 1.5-4 4-3.5 7C10 11 9.5 9.5 9.5 8 7 10 5 12 5 15a7 7 0 0 0 7 7Zm0 0c-2 0-3-1.5-3-3s1.5-2.5 3-4c1.5 1.5 3 2.5 3 4s-1 3-3 3Z" />,
  freeze: <path d="M12 2v20M3.5 7l17 10M20.5 7l-17 10M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5" />,
  giant: <><circle cx="12" cy="12" r="4" /><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" /></>,
  curve: <><path d="M3 18C6 5 15 4 17 12" /><circle cx="17.5" cy="16.5" r="3.5" /></>,
  shield: <path d="M12 3l8 3v6c0 5-3.5 8-8 9.5C7.5 20 4 17 4 12V6l8-3Z" />,
  gravity: <><circle cx="12" cy="14" r="4" /><path d="M2.5 17c3 2.5 16 1 19-5M12 7V2m-2.5 2.5L12 2l2.5 2.5" /></>,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 5a3.5 3.5 0 0 1 0 7m1.5 2a5 5 0 0 1 4 5" /></>,
};

export function Icon({ name, size = 20, className = '', style }: { name: IconName; size?: number; className?: string; style?: CSSProperties }) {
  return <svg className={className} style={style} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export function BallMark({ size = 32, className = '' }: { size?: number; className?: string }) {
  return <svg width={size} height={size} viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <circle cx="20" cy="20" r="19" fill="currentColor" />
    <g stroke="#e4efae" strokeWidth="1.6">
      <circle cx="20" cy="20" r="12.4" />
      <path d="M19 7.7c-2 9.2 7 10.8 12.8 7.2M9.3 14c8.5 3.4 5.7 12.4.7 14.4m20.1 0c-6.6-6.2-13-3.8-13.2 3.7M19 7.7c7.8 5.2 9 15.1 1.3 24.6M9.3 14c1 9 8.4 15.9 20.8 14.4" />
    </g>
  </svg>;
}

export function MiniHead({ bot = false }: { bot?: boolean }) {
  return <svg viewBox="0 0 44 44" width="42" height="42" fill="none" aria-hidden="true">
    <circle cx="22" cy="22" r="21" fill={bot ? '#f0d9bf' : '#dce4c4'} />
    <path d="m33 15 7 3-6 4" fill="#f7edcb" />
    <circle cx="22" cy="23" r="13" fill={bot ? '#db8b67' : '#5c805c'} />
    <ellipse cx="22" cy="26" rx="9.6" ry="8" fill={bot ? '#f2c3a0' : '#e2e6b5'} />
    <path d="M10.3 17h23.4" stroke="#f7edcb" strokeWidth="4" />
    <g fill={bot ? '#8d573e' : '#355039'}><circle cx="18.5" cy="24" r="1.2" /><circle cx="25.5" cy="24" r="1.2" /></g>
    <path d="M19.5 29q2.5 2 5 0" stroke={bot ? '#8d573e' : '#355039'} strokeWidth="1.1" strokeLinecap="round" />
  </svg>;
}