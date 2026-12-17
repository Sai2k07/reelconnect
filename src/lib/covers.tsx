import { useId } from 'react';
import type { CoverPreset } from '../types';

export const COVER_PRESETS: { id: CoverPreset; label: string; swatchClass: string }[] = [
  { id: 'tidal', label: 'Tidal', swatchClass: 'from-cyan-500 to-teal-700' },
  { id: 'glacier', label: 'Glacier', swatchClass: 'from-sky-400 to-blue-200' },
  { id: 'amber', label: 'Amber', swatchClass: 'from-amber-500 to-orange-900' },
  { id: 'sakura', label: 'Sakura', swatchClass: 'from-pink-200 to-pink-500' },
  { id: 'midnight', label: 'Midnight', swatchClass: 'from-indigo-950 to-slate-800' },
  { id: 'aurora', label: 'Aurora', swatchClass: 'from-emerald-900 to-teal-950' },
  { id: 'prismatic', label: 'Prismatic', swatchClass: 'from-pink-300 via-slate-300 to-blue-300' },
];

export function CoverArtwork({
  preset,
  className = 'h-full w-full',
}: {
  preset: CoverPreset;
  className?: string;
}) {
  const reactId = useId();
  const uid = `rc-${preset}-${reactId.replace(/:/g, '')}`;
  switch (preset) {
    case 'amber':
      return (
        <svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={uid} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#9a3412" />
            </linearGradient>
          </defs>
          <rect width="300" height="300" fill={`url(#${uid})`} />
          <path d="M0 140 Q90 90 160 150 T300 120 L300 300 L0 300 Z" fill="#b45309" opacity="0.7" />
          <path d="M0 200 Q130 150 220 210 T300 185 L300 300 L0 300 Z" fill="#7c2d12" opacity="0.85" />
        </svg>
      );
    case 'sakura':
      return (
        <svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={uid} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fbcfe8" />
              <stop offset="100%" stopColor="#f472b6" />
            </linearGradient>
          </defs>
          <rect width="300" height="300" fill={`url(#${uid})`} />
          <circle cx="115" cy="118" r="56" fill="#ffffff" opacity="0.5" />
          <line x1="70" y1="175" x2="255" y2="115" stroke="#db2777" strokeWidth="3" opacity="0.45" />
          <circle cx="185" cy="138" r="14" fill="#ffffff" opacity="0.78" />
          <circle cx="222" cy="126" r="10" fill="#ffffff" opacity="0.65" />
        </svg>
      );
    case 'midnight':
      return (
        <svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={uid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e1b4b" />
              <stop offset="100%" stopColor="#312e81" />
            </linearGradient>
          </defs>
          <rect width="300" height="300" fill={`url(#${uid})`} />
          <rect x="28" y="95" width="38" height="205" rx="4" fill="#1e293b" />
          <rect x="62" y="95" width="4" height="205" fill="#22d3ee" />
          <rect x="82" y="65" width="46" height="235" rx="4" fill="#0f172a" />
          <rect x="124" y="65" width="4" height="235" fill="#38bdf8" />
          <rect x="145" y="110" width="42" height="190" rx="4" fill="#1e293b" />
          <rect x="205" y="75" width="52" height="225" rx="4" fill="#0f172a" />
          <rect x="205" y="75" width="4" height="225" fill="#818cf8" />
        </svg>
      );
    case 'glacier':
      return (
        <svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={uid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#bae6fd" />
            </linearGradient>
          </defs>
          <rect width="300" height="300" fill={`url(#${uid})`} />
          <polygon points="20,250 115,95 210,250" fill="#e0f2fe" />
          <polygon points="115,95 155,250 210,250" fill="#7dd3fc" />
          <polygon points="110,250 195,120 280,250" fill="#f0f9ff" />
          <polygon points="195,120 235,250 280,250" fill="#38bdf8" opacity="0.6" />
        </svg>
      );
    case 'aurora':
      return (
        <svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={uid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#064e3b" />
              <stop offset="100%" stopColor="#022c22" />
            </linearGradient>
          </defs>
          <rect width="300" height="300" fill={`url(#${uid})`} />
          <path d="M0 110 Q95 60 190 115 T300 95 L300 175 Q190 140 95 185 T0 165 Z" fill="#34d399" opacity="0.38" />
          <polygon points="0,245 95,145 195,245" fill="#06201a" />
          <polygon points="125,245 225,130 300,245" fill="#041713" />
        </svg>
      );
    case 'prismatic':
      return (
        <svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={uid} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f9a8d4" />
              <stop offset="50%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#93c5fd" />
            </linearGradient>
          </defs>
          <rect width="300" height="300" fill={`url(#${uid})`} />
          <ellipse
            cx="150"
            cy="145"
            rx="92"
            ry="44"
            transform="rotate(-22 150 145)"
            fill="none"
            stroke="#ffffff"
            strokeWidth="5"
            opacity="0.78"
          />
        </svg>
      );
    case 'tidal':
    default:
      return (
        <svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={uid} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#06b6d4" />
              <stop offset="100%" stopColor="#0f766e" />
            </linearGradient>
          </defs>
          <rect width="300" height="300" fill={`url(#${uid})`} />
          <path d="M0 160 C80 120, 180 210, 300 150 L300 300 L0 300 Z" fill="#155e75" opacity="0.7" />
          <circle cx="210" cy="95" r="42" fill="#a5f3fc" opacity="0.35" />
        </svg>
      );
  }
}
