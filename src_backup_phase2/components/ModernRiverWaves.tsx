import React from 'react';
import { useApp } from '../context/AppContext';

export const ModernRiverWaves: React.FC = () => {
  const { settings } = useApp();
  const isLight = settings.theme === 'light';

  return (
    <div
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Background base radial gradients */}
      <div
        className={`absolute inset-0 transition-opacity duration-700 ${
          isLight
            ? 'bg-gradient-to-b from-slate-100 via-sky-50/70 to-slate-100'
            : 'bg-gradient-to-b from-[#020617] via-[#040d28] to-[#020617]'
        }`}
      />

      {/* Floating River Caustic Light Orbs */}
      <div
        className={`absolute top-1/4 -right-24 w-[32rem] h-[32rem] rounded-full blur-[150px] pointer-events-none transition-all duration-1000 ${
          isLight ? 'bg-cyan-200/50' : 'bg-cyan-500/15'
        }`}
        style={{ animation: 'floatBubble 20s ease-in-out infinite alternate' }}
      />
      <div
        className={`absolute bottom-1/4 -left-24 w-[34rem] h-[34rem] rounded-full blur-[160px] pointer-events-none transition-all duration-1000 ${
          isLight ? 'bg-sky-200/40' : 'bg-blue-600/15'
        }`}
        style={{ animation: 'floatBubble 16s ease-in-out infinite alternate-reverse' }}
      />
      <div
        className={`absolute top-2/3 right-1/3 w-80 h-80 rounded-full blur-[130px] pointer-events-none transition-all duration-1000 ${
          isLight ? 'bg-teal-100/40' : 'bg-teal-500/10'
        }`}
      />

      {/* Modern Flowing River Wave Layer 1 (Broad River Bed & Current) */}
      <svg
        className={`absolute w-[220%] h-[65%] bottom-0 -right-[45%] transition-opacity duration-700 ${
          isLight ? 'opacity-35' : 'opacity-25'
        }`}
        viewBox="0 0 1600 450"
        preserveAspectRatio="none"
        style={{
          animation: 'flowWaveSlow 22s ease-in-out infinite alternate',
        }}
      >
        <defs>
          <linearGradient id="riverGradPrimary" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={isLight ? '#38bdf8' : '#06b6d4'} stopOpacity="0.85" />
            <stop offset="35%" stopColor={isLight ? '#60a5fa' : '#2563eb'} stopOpacity="0.6" />
            <stop offset="70%" stopColor={isLight ? '#2dd4bf' : '#0d9488'} stopOpacity="0.75" />
            <stop offset="100%" stopColor={isLight ? '#818cf8' : '#0284c7'} stopOpacity="0.8" />
          </linearGradient>
        </defs>
        <path
          fill="url(#riverGradPrimary)"
          d="M0,220 C320,330 460,90 820,190 C1180,290 1360,110 1600,230 L1600,450 L0,450 Z"
        />
      </svg>

      {/* Modern Flowing River Wave Layer 2 (Cross-Current Fluid Wave) */}
      <svg
        className={`absolute w-[210%] h-[55%] -bottom-8 -left-[35%] transition-opacity duration-700 ${
          isLight ? 'opacity-30' : 'opacity-20'
        }`}
        viewBox="0 0 1600 400"
        preserveAspectRatio="none"
        style={{
          animation: 'flowWaveMid 17s ease-in-out infinite alternate',
        }}
      >
        <defs>
          <linearGradient id="riverGradSecondary" x1="100%" y1="0%" x2="0%" y2="0%">
            <stop offset="0%" stopColor={isLight ? '#0ea5e9' : '#3b82f6'} stopOpacity="0.8" />
            <stop offset="50%" stopColor={isLight ? '#14b8a6' : '#06b6d4'} stopOpacity="0.7" />
            <stop offset="100%" stopColor={isLight ? '#a78bfa' : '#6366f1'} stopOpacity="0.5" />
          </linearGradient>
        </defs>
        <path
          fill="url(#riverGradSecondary)"
          d="M0,150 C380,270 540,50 940,160 C1320,270 1460,80 1600,150 L1600,400 L0,400 Z"
        />
      </svg>

      {/* Modern Flowing River Wave Layer 3 (Active Surface Water Currents) */}
      <svg
        className={`absolute w-[240%] h-[46%] bottom-0 -right-[25%] transition-opacity duration-700 ${
          isLight ? 'opacity-30' : 'opacity-15'
        }`}
        viewBox="0 0 1800 360"
        preserveAspectRatio="none"
        style={{
          animation: 'flowWaveFast 13s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite alternate',
        }}
      >
        <defs>
          <linearGradient id="riverGradTertiary" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={isLight ? '#38bdf8' : '#00f2fe'} stopOpacity="0.9" />
            <stop offset="50%" stopColor={isLight ? '#7dd3fc' : '#4facfe'} stopOpacity="0.4" />
            <stop offset="100%" stopColor={isLight ? '#34d399' : '#10b981'} stopOpacity="0.7" />
          </linearGradient>
        </defs>
        <path
          fill="url(#riverGradTertiary)"
          d="M0,110 C420,230 620,40 1020,130 C1420,220 1620,60 1800,110 L1800,360 L0,360 Z"
        />
      </svg>

      {/* Modern Stream Ripples & Contour River Lines */}
      <svg
        className={`absolute w-[200%] h-[40%] bottom-8 -left-[20%] transition-opacity duration-700 ${
          isLight ? 'opacity-25' : 'opacity-20'
        }`}
        viewBox="0 0 1600 300"
        fill="none"
        preserveAspectRatio="none"
        style={{
          animation: 'flowWaveMid 19s ease-in-out infinite alternate',
        }}
      >
        <path
          d="M0,120 Q400,20 800,120 T1600,120"
          stroke={isLight ? '#0284c7' : '#38bdf8'}
          strokeWidth="2.5"
          strokeDasharray="16 12"
          strokeOpacity={isLight ? '0.5' : '0.4'}
        />
        <path
          d="M0,180 Q400,80 800,180 T1600,180"
          stroke={isLight ? '#0d9488' : '#2dd4bf'}
          strokeWidth="2"
          strokeDasharray="24 16"
          strokeOpacity={isLight ? '0.4' : '0.35'}
        />
        <path
          d="M0,230 Q400,150 800,230 T1600,230"
          stroke={isLight ? '#2563eb' : '#60a5fa'}
          strokeWidth="1.5"
          strokeDasharray="12 10"
          strokeOpacity={isLight ? '0.35' : '0.3'}
        />
      </svg>

      {/* Subtle modern geometric water mesh grid overlay */}
      <div
        className={`absolute inset-0 bg-[linear-gradient(to_right,#06b6d408_1px,transparent_1px),linear-gradient(to_bottom,#06b6d408_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none ${
          isLight ? 'opacity-40' : 'opacity-30'
        }`}
      />
    </div>
  );
};
