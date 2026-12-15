import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { FONT_BODY } from '../fonts';

export interface CaptionCue {
  startFrame: number;
  endFrame: number;
  text: string;
}

export const Captions: React.FC<{
  cues: CaptionCue[];
  visible?: boolean;
}> = ({ cues, visible = true }) => {
  const frame = useCurrentFrame();
  if (!visible || !cues.length) return null;

  const active = cues.find((c) => frame >= c.startFrame && frame <= c.endFrame);
  if (!active) return null;

  const fadeIn = interpolate(frame, [active.startFrame, active.startFrame + 8], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const fadeOut = interpolate(frame, [active.endFrame - 6, active.endFrame], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const opacity = Math.min(fadeIn, fadeOut);
  const y = interpolate(fadeIn, [0, 1], [8, 0]);

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 32,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
        zIndex: 50,
      }}
    >
      <div
        style={{
          maxWidth: 1160,
          padding: '13px 28px',
          borderRadius: 999,
          background:
            'linear-gradient(160deg, rgba(6, 26, 23, 0.86) 0%, rgba(3, 14, 13, 0.90) 100%)',
          border: '1px solid rgba(255, 255, 255, 0.16)',
          boxShadow: '0 14px 36px rgba(0, 0, 0, 0.42)',
          opacity,
          transform: `translateY(${y}px)`,
        }}
      >
        <span
          style={{
            fontFamily: FONT_BODY,
            fontWeight: 600,
            fontSize: 25,
            lineHeight: 1.35,
            color: '#F4FBF8',
            letterSpacing: -0.2,
            textAlign: 'center',
            display: 'block',
          }}
        >
          {active.text}
        </span>
      </div>
    </div>
  );
};
