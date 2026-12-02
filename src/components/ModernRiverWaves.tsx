import React from 'react';
import { useApp } from '../context/AppContext';
import { useBackground } from '../context/BackgroundContext';
import {
  getBackgroundVisualStyles,
  POSITION_TO_CSS,
  POSITION_TO_OBJECT_CLASS,
} from '../utils/backgroundStorage';

export const ModernRiverWaves: React.FC = () => {
  const { settings } = useApp();
  const { backgrounds, markLoadError } = useBackground();

  const currentTheme = settings.theme;
  const isLight = currentTheme === 'light';
  const activeBg = backgrounds[currentTheme];
  const hasCustomImage = Boolean(
    activeBg?.config?.hasCustomImage && activeBg?.objectUrl && !activeBg?.loadError
  );

  const visualStyles = hasCustomImage
    ? getBackgroundVisualStyles(activeBg.config, isLight)
    : null;

  return (
    <div
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none no-print"
      aria-hidden="true"
    >
      {/* Background base atmospheric optical canvas (always active as fallback/underlay) */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ${
          isLight
            ? 'bg-[radial-gradient(ellipse_at_top_right,_#dbeafe_0%,_#eff6ff_42%,_#e0f2fe_78%,_#e2e8f0_100%)]'
            : 'bg-[radial-gradient(ellipse_at_top_right,_#082042_0%,_#040c1f_48%,_#020617_100%)]'
        }`}
      />

      {hasCustomImage && activeBg.objectUrl && visualStyles ? (
        <>
          {activeBg.config.fit === 'repeat' ? (
            <>
              <img
                src={activeBg.objectUrl}
                alt=""
                onError={() => markLoadError(currentTheme)}
                className="hidden"
              />
              <div
                className="absolute inset-0 transition-opacity duration-300"
                style={{
                  backgroundImage: `url("${activeBg.objectUrl}")`,
                  backgroundRepeat: 'repeat',
                  backgroundPosition: POSITION_TO_CSS[activeBg.config.position],
                  backgroundSize: 'auto',
                  ...visualStyles.imageStyle,
                }}
              />
            </>
          ) : (
            <img
              src={activeBg.objectUrl}
              alt=""
              onError={() => markLoadError(currentTheme)}
              className={`absolute inset-0 w-full h-full transition-opacity duration-300 ${
                activeBg.config.fit === 'contain' ? 'object-contain' : 'object-cover'
              } ${POSITION_TO_OBJECT_CLASS[activeBg.config.position]}`}
              style={visualStyles.imageStyle}
            />
          )}

          {/* Adjustable dimming scrim */}
          <div
            className="absolute inset-0 transition-colors duration-200"
            style={visualStyles.dimStyle}
          />

          {/* Optional translucent color tint overlay for glass legibility */}
          {visualStyles.tintStyle && (
            <div
              className="absolute inset-0 transition-colors duration-200"
              style={visualStyles.tintStyle}
            />
          )}

          {/* Subtle optical refraction mesh so glass reflections stay cohesive */}
          <div
            className={`absolute inset-0 bg-[linear-gradient(to_right,#06b6d408_1px,transparent_1px),linear-gradient(to_bottom,#06b6d408_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,#000_65%,transparent_100%)] pointer-events-none ${
              isLight ? 'opacity-30' : 'opacity-25'
            }`}
          />
        </>
      ) : (
        <>
          {/* Luminous Optical Refraction Caustic Orbs (refract softly through glass layers) */}
          <div
            className={`absolute -top-24 right-[10%] w-[36rem] h-[36rem] rounded-full blur-[130px] pointer-events-none transition-all duration-1000 ${
              isLight ? 'bg-sky-300/45' : 'bg-cyan-500/22'
            }`}
            style={{ animation: 'floatBubble 20s ease-in-out infinite alternate' }}
          />
          <div
            className={`absolute top-[28%] -left-24 w-[38rem] h-[38rem] rounded-full blur-[145px] pointer-events-none transition-all duration-1000 ${
              isLight ? 'bg-indigo-200/45' : 'bg-blue-600/22'
            }`}
            style={{ animation: 'floatBubble 16s ease-in-out infinite alternate-reverse' }}
          />
          <div
            className={`absolute bottom-[8%] right-[28%] w-[28rem] h-[28rem] rounded-full blur-[135px] pointer-events-none transition-all duration-1000 ${
              isLight ? 'bg-teal-200/45' : 'bg-teal-500/16'
            }`}
            style={{ animation: 'floatBubble 24s ease-in-out infinite alternate' }}
          />
          <div
            className={`absolute top-[12%] left-[22%] w-72 h-72 rounded-full blur-[120px] pointer-events-none transition-all duration-1000 ${
              isLight ? 'bg-violet-200/35' : 'bg-indigo-500/14'
            }`}
          />

          {/* Flowing River Wave Layer 1 (Broad Refractive Current) */}
          <svg
            className={`absolute w-[220%] h-[65%] bottom-0 -right-[45%] transition-opacity duration-700 ${
              isLight ? 'opacity-45' : 'opacity-30'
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
                <stop offset="35%" stopColor={isLight ? '#60a5fa' : '#2563eb'} stopOpacity="0.65" />
                <stop offset="70%" stopColor={isLight ? '#2dd4bf' : '#0d9488'} stopOpacity="0.75" />
                <stop offset="100%" stopColor={isLight ? '#818cf8' : '#0284c7'} stopOpacity="0.8" />
              </linearGradient>
            </defs>
            <path
              fill="url(#riverGradPrimary)"
              d="M0,220 C320,330 460,90 820,190 C1180,290 1360,110 1600,230 L1600,450 L0,450 Z"
            />
          </svg>

          {/* Flowing River Wave Layer 2 (Cross-Current Fluid Wave) */}
          <svg
            className={`absolute w-[210%] h-[55%] -bottom-8 -left-[35%] transition-opacity duration-700 ${
              isLight ? 'opacity-35' : 'opacity-25'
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
                <stop offset="100%" stopColor={isLight ? '#a78bfa' : '#6366f1'} stopOpacity="0.55" />
              </linearGradient>
            </defs>
            <path
              fill="url(#riverGradSecondary)"
              d="M0,150 C380,270 540,50 940,160 C1320,270 1460,80 1600,150 L1600,400 L0,400 Z"
            />
          </svg>

          {/* Flowing River Wave Layer 3 (Surface Specular Current) */}
          <svg
            className={`absolute w-[240%] h-[46%] bottom-0 -right-[25%] transition-opacity duration-700 ${
              isLight ? 'opacity-35' : 'opacity-20'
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
                <stop offset="50%" stopColor={isLight ? '#7dd3fc' : '#4facfe'} stopOpacity="0.45" />
                <stop offset="100%" stopColor={isLight ? '#34d399' : '#10b981'} stopOpacity="0.7" />
              </linearGradient>
            </defs>
            <path
              fill="url(#riverGradTertiary)"
              d="M0,110 C420,230 620,40 1020,130 C1420,220 1620,60 1800,110 L1800,360 L0,360 Z"
            />
          </svg>

          {/* Stream Ripples & Optical Contour Lines */}
          <svg
            className={`absolute w-[200%] h-[40%] bottom-8 -left-[20%] transition-opacity duration-700 ${
              isLight ? 'opacity-30' : 'opacity-22'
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
              strokeOpacity={isLight ? '0.45' : '0.42'}
            />
            <path
              d="M0,180 Q400,80 800,180 T1600,180"
              stroke={isLight ? '#0d9488' : '#2dd4bf'}
              strokeWidth="2"
              strokeDasharray="24 16"
              strokeOpacity={isLight ? '0.38' : '0.35'}
            />
            <path
              d="M0,230 Q400,150 800,230 T1600,230"
              stroke={isLight ? '#2563eb' : '#60a5fa'}
              strokeWidth="1.5"
              strokeDasharray="12 10"
              strokeOpacity={isLight ? '0.35' : '0.3'}
            />
          </svg>

          {/* Subtle refractive glass mesh overlay */}
          <div
            className={`absolute inset-0 bg-[linear-gradient(to_right,#06b6d40a_1px,transparent_1px),linear-gradient(to_bottom,#06b6d40a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_65%_55%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none ${
              isLight ? 'opacity-45' : 'opacity-35'
            }`}
          />
        </>
      )}
    </div>
  );
};
