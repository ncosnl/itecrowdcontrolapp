import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';

export const StudioBackdrop: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // Slow organic orbital drift for ambient "Crowd Aura" mesh orbs
  const orb1X = 18 + Math.sin(t * 0.22) * 5;
  const orb1Y = 20 + Math.cos(t * 0.18) * 6;
  const orb2X = 82 + Math.cos(t * 0.2) * 6;
  const orb2Y = 24 + Math.sin(t * 0.24) * 5;
  const orb3X = 52 + Math.sin(t * 0.16 + 1.2) * 7;
  const orb3Y = 84 + Math.cos(t * 0.19) * 5;

  return (
    <AbsoluteFill
      style={{
        background:
          'radial-gradient(circle at 50% 30%, #0A3833 0%, #05201D 52%, #021110 100%)',
        overflow: 'hidden',
      }}
    >
      {/* Animated Ambient Emerald & Electric Lime Glows */}
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        style={{ position: 'absolute', inset: 0 }}
      >
        <defs>
          <radialGradient id="studioOrbEmerald" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#0F8B7D" stopOpacity="0.48" />
            <stop offset="55%" stopColor="#005A53" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#005A53" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="studioOrbLime" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ACF847" stopOpacity="0.22" />
            <stop offset="50%" stopColor="#34D399" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#005A53" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="studioOrbTeal" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#2DD4BF" stopOpacity="0.24" />
            <stop offset="58%" stopColor="#0D524B" stopOpacity="0.09" />
            <stop offset="100%" stopColor="#021110" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx={orb1X} cy={orb1Y} r="44" fill="url(#studioOrbEmerald)" />
        <circle cx={orb2X} cy={orb2Y} r="38" fill="url(#studioOrbLime)" />
        <circle cx={orb3X} cy={orb3Y} r="46" fill="url(#studioOrbTeal)" />
      </svg>

      {/* Subtle architectural hairline grid */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(rgba(172, 248, 71, 0.032) 1px, transparent 1px), linear-gradient(90deg, rgba(172, 248, 71, 0.032) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
          maskImage: 'radial-gradient(ellipse at 50% 45%, black 35%, transparent 92%)',
          WebkitMaskImage: 'radial-gradient(ellipse at 50% 45%, black 35%, transparent 92%)',
        }}
      />

      {/* Soft cinematic vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(0, 8, 7, 0.58) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};
