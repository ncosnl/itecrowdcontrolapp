import React from 'react';
import { Video } from '@remotion/media';
import { interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';

export const PhoneMockup: React.FC<{
  clipFile: string;
  align: 'left' | 'right';
  playbackRate?: number;
}> = ({ clipFile, align, playbackRate = 1 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 110, mass: 0.9 },
  });

  const translateY = interpolate(enter, [0, 1], [48, 0]);
  const scale = interpolate(enter, [0, 1], [0.94, 1]);
  const floatY = Math.sin((frame / fps) * 1.4) * 5;
  const tiltDeg = align === 'left' ? 2.2 : -2.2;
  const dynamicTilt = interpolate(enter, [0, 1], [tiltDeg * 2.2, tiltDeg]);

  // Exact 390:844 app video viewport framed cleanly between dedicated top status bar & bottom home bar
  const screenW = 368;
  const videoH = Math.round((screenW * 844) / 390); // 796px (exact 390:844 ratio)
  const topBarH = 34;
  const bottomBarH = 14;
  const screenH = topBarH + videoH + bottomBarH; // 844px
  const bezel = 10;

  return (
    <div
      style={{
        position: 'relative',
        width: screenW + bezel * 2,
        height: screenH + bezel * 2,
        transform: `perspective(1400px) rotateY(${dynamicTilt}deg) translateY(${translateY + floatY}px) scale(${scale})`,
        opacity: interpolate(enter, [0, 0.5], [0, 1], { extrapolateRight: 'clamp' }),
      }}
    >
      {/* Ambient emerald halo glow behind the phone */}
      <div
        style={{
          position: 'absolute',
          inset: -28,
          borderRadius: 76,
          background:
            'radial-gradient(circle at 50% 40%, rgba(172, 248, 71, 0.22), rgba(0, 148, 134, 0.16) 55%, transparent 75%)',
          filter: 'blur(26px)',
          zIndex: 0,
        }}
      />

      {/* Sleek Titanium / Deep Emerald Bezel Chassis */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          height: '100%',
          borderRadius: 54,
          padding: bezel,
          boxSizing: 'border-box',
          background:
            'linear-gradient(145deg, rgba(255,255,255,0.28) 0%, rgba(18,32,29,0.95) 26%, rgba(8,16,15,0.98) 76%, rgba(172,248,71,0.24) 100%)',
          boxShadow:
            '0 34px 72px rgba(0, 0, 0, 0.58), 0 8px 22px rgba(0, 26, 22, 0.45), inset 0 1.5px 1px rgba(255, 255, 255, 0.34)',
        }}
      >
        {/* Inner black glass display viewport */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            borderRadius: 44,
            overflow: 'hidden',
            backgroundColor: '#0B1210',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: 'inset 0 0 0 1px rgba(255, 255, 255, 0.10)',
          }}
        >
          {/* Dedicated Top Hardware Status Bar (never overlaps app top headers) */}
          <div
            style={{
              height: topBarH,
              width: '100%',
              backgroundColor: '#0A1210',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingLeft: 24,
              paddingRight: 22,
              boxSizing: 'border-box',
              flexShrink: 0,
              position: 'relative',
            }}
          >
            <span
              style={{
                fontFamily: 'CrowdMono, monospace',
                fontSize: 12,
                fontWeight: 600,
                color: 'rgba(240, 250, 246, 0.92)',
                letterSpacing: 0.2,
              }}
            >
              2:00
            </span>

            {/* Centered Dynamic Island Camera Pill */}
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                transform: 'translate(-50%, -50%)',
                width: 84,
                height: 20,
                borderRadius: 12,
                backgroundColor: '#020504',
                boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.09)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                paddingRight: 7,
              }}
            >
              <div
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  background: 'radial-gradient(circle at 35% 35%, #2D6A64, #071210 75%)',
                }}
              />
            </div>

            {/* Signal + Wi-Fi + Battery indicators */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <svg width="14" height="10" viewBox="0 0 14 10" fill="none">
                <rect x="0" y="6.5" width="2.2" height="3.5" rx="0.6" fill="rgba(240,250,246,0.9)" />
                <rect x="3.5" y="4.5" width="2.2" height="5.5" rx="0.6" fill="rgba(240,250,246,0.9)" />
                <rect x="7" y="2.2" width="2.2" height="7.8" rx="0.6" fill="rgba(240,250,246,0.9)" />
                <rect x="10.5" y="0" width="2.2" height="10" rx="0.6" fill="rgba(240,250,246,0.9)" />
              </svg>
              <div
                style={{
                  width: 20,
                  height: 10,
                  borderRadius: 3,
                  border: '1px solid rgba(240,250,246,0.75)',
                  padding: 1.5,
                  boxSizing: 'border-box',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <div
                  style={{
                    width: '86%',
                    height: '100%',
                    borderRadius: 1,
                    backgroundColor: '#ACF847',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Crisp Full-Bleed App Recording */}
          <div style={{ width: '100%', height: videoH, overflow: 'hidden', flexShrink: 0 }}>
            <Video
              src={staticFile(clipFile)}
              muted
              playbackRate={playbackRate}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
            />
          </div>

          {/* Dedicated Bottom Gesture Bar (never overlaps floating bottom tab bar) */}
          <div
            style={{
              height: bottomBarH,
              width: '100%',
              backgroundColor: '#0A1210',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <div
              style={{
                width: 104,
                height: 4,
                borderRadius: 2,
                backgroundColor: 'rgba(255, 255, 255, 0.34)',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
