import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { FONT_BODY, FONT_DISPLAY, FONT_MONO } from '../fonts';
import { CaptionCue, Captions } from './Captions';
import { PhoneMockup } from './PhoneMockup';

export interface TimelineScene {
  id: string;
  title: string;
  eyebrow: string;
  text: string;
  audioFile: string;
  audioDelayFrames: number;
  audioDurationSec: number;
  durationInFrames: number;
  durationSec: number;
  startInVideoSec: number;
  layout: 'hero-intro' | 'phone-left' | 'phone-right' | 'hero-outro';
  clipFile: string | null;
  clipPlaybackRate?: number;
  badge: string;
  bullets: string[];
  chips: string[];
  captions: CaptionCue[];
}

export const BrandLogoMark: React.FC<{ size?: number }> = ({ size = 84 }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: Math.round(size * 0.28),
      background: 'linear-gradient(145deg, #00756B 0%, #004A44 100%)',
      border: '1.5px solid rgba(172, 248, 71, 0.42)',
      boxShadow: '0 18px 44px rgba(0, 0, 0, 0.42), 0 0 36px rgba(172, 248, 71, 0.2)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    <svg width={size * 0.64} height={size * 0.64} viewBox="0 0 24 24" fill="none">
      <path
        d="M5.5 16.5C7.3 14.3 9.5 13.2 12 13.2C14.5 13.2 16.7 14.3 18.5 16.5"
        stroke="#ACF847"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M8.5 12.2C9.5 11.1 10.7 10.6 12 10.6C13.3 10.6 14.5 11.1 15.5 12.2"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeOpacity="0.92"
      />
      <circle cx="12" cy="7.2" r="2.2" fill="#FFFFFF" />
    </svg>
  </div>
);

export const HeroIntroScene: React.FC<{
  scene: TimelineScene;
  showCaptions: boolean;
}> = ({ scene, showCaptions }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logoPop = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const titlePop = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 18, stiffness: 115 } });
  const pillsPop = spring({ frame: Math.max(0, frame - 18), fps, config: { damping: 20, stiffness: 110 } });

  return (
    <AbsoluteFill
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        paddingBottom: 96,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 26,
          maxWidth: 1240,
          textAlign: 'center',
        }}
      >
        <div
          style={{
            transform: `scale(${interpolate(logoPop, [0, 1], [0.7, 1])})`,
            opacity: logoPop,
          }}
        >
          <BrandLogoMark size={108} />
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '9px 22px',
            borderRadius: 999,
            background: 'rgba(172, 248, 71, 0.12)',
            border: '1px solid rgba(172, 248, 71, 0.36)',
            opacity: titlePop,
            transform: `translateY(${interpolate(titlePop, [0, 1], [18, 0])}px)`,
          }}
        >
          <div
            style={{
              width: 9,
              height: 9,
              borderRadius: 5,
              backgroundColor: '#ACF847',
              boxShadow: '0 0 12px #ACF847',
            }}
          />
          <span
            style={{
              fontFamily: FONT_MONO,
              fontWeight: 500,
              fontSize: 17,
              letterSpacing: 1.6,
              color: '#ACF847',
            }}
          >
            {scene.eyebrow}
          </span>
        </div>

        <h1
          style={{
            margin: 0,
            fontFamily: FONT_DISPLAY,
            fontWeight: 700,
            fontSize: 98,
            lineHeight: 1.04,
            letterSpacing: -3,
            color: '#FFFFFF',
            opacity: titlePop,
            transform: `translateY(${interpolate(titlePop, [0, 1], [24, 0])}px)`,
          }}
        >
          {scene.title}
        </h1>

        <p
          style={{
            margin: 0,
            fontFamily: FONT_BODY,
            fontWeight: 500,
            fontSize: 30,
            lineHeight: 1.4,
            color: 'rgba(225, 244, 238, 0.86)',
            maxWidth: 920,
            opacity: pillsPop,
            transform: `translateY(${interpolate(pillsPop, [0, 1], [18, 0])}px)`,
          }}
        >
          Live crowd gauges, smart queue routes, interactive floor heatmaps &amp; Crowd AI — all in one frosted glass companion.
        </p>

        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            gap: 16,
            marginTop: 8,
            opacity: pillsPop,
            transform: `translateY(${interpolate(pillsPop, [0, 1], [22, 0])}px)`,
          }}
        >
          {scene.bullets.map((item) => (
            <div
              key={item}
              style={{
                padding: '12px 24px',
                borderRadius: 999,
                background:
                  'linear-gradient(160deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.05) 100%)',
                border: '1px solid rgba(255, 255, 255, 0.18)',
                fontFamily: FONT_BODY,
                fontWeight: 600,
                fontSize: 19,
                color: '#E9F8F3',
              }}
            >
              {item}
            </div>
          ))}
        </div>
      </div>

      <Captions cues={scene.captions} visible={showCaptions} />
    </AbsoluteFill>
  );
};

export const FeatureSplitScene: React.FC<{
  scene: TimelineScene;
  stepIndex: number;
  totalSteps: number;
  showCaptions: boolean;
}> = ({ scene, stepIndex, totalSteps, showCaptions }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const phoneLeft = scene.layout === 'phone-left';

  const textEnter = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: { damping: 18, stiffness: 115 },
  });

  const infoColumn = (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 24,
        maxWidth: 980,
      }}
    >
      {/* Top Brand + Scene Step Pill */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          opacity: textEnter,
          transform: `translateY(${interpolate(textEnter, [0, 1], [16, 0])}px)`,
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 9,
            padding: '8px 18px',
            borderRadius: 999,
            background: 'rgba(172, 248, 71, 0.13)',
            border: '1px solid rgba(172, 248, 71, 0.34)',
          }}
        >
          <div
            style={{
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: '#ACF847',
              boxShadow: '0 0 10px #ACF847',
            }}
          />
          <span
            style={{
              fontFamily: FONT_MONO,
              fontWeight: 500,
              fontSize: 15,
              letterSpacing: 1.4,
              color: '#ACF847',
            }}
          >
            {scene.badge}
          </span>
        </div>

        <span
          style={{
            fontFamily: FONT_MONO,
            fontSize: 15,
            color: 'rgba(205, 234, 226, 0.62)',
            letterSpacing: 1,
          }}
        >
          0{stepIndex} / 0{totalSteps}
        </span>
      </div>

      {/* Main Feature Headline */}
      <h2
        style={{
          margin: 0,
          fontFamily: FONT_DISPLAY,
          fontWeight: 700,
          fontSize: 66,
          lineHeight: 1.08,
          letterSpacing: -2,
          color: '#FFFFFF',
          opacity: textEnter,
          transform: `translateY(${interpolate(textEnter, [0, 1], [22, 0])}px)`,
        }}
      >
        {scene.title}
      </h2>

      {/* Staggered Frosted Glass Feature Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 15, marginTop: 4 }}>
        {scene.bullets.map((bullet, idx) => {
          const itemSpring = spring({
            frame: Math.max(0, frame - (14 + idx * 9)),
            fps,
            config: { damping: 18, stiffness: 120 },
          });
          return (
            <div
              key={bullet}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                padding: '18px 24px',
                borderRadius: 20,
                background:
                  'linear-gradient(155deg, rgba(255, 255, 255, 0.11) 0%, rgba(255, 255, 255, 0.04) 100%)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                boxShadow: '0 10px 28px rgba(0, 0, 0, 0.24)',
                opacity: itemSpring,
                transform: `translateX(${interpolate(itemSpring, [0, 1], [phoneLeft ? 28 : -28, 0])}px)`,
              }}
            >
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 15,
                  background: 'rgba(172, 248, 71, 0.16)',
                  border: '1px solid rgba(172, 248, 71, 0.45)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M5 13L9.5 17.5L19 7.5"
                    stroke="#ACF847"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <span
                style={{
                  fontFamily: FONT_BODY,
                  fontWeight: 500,
                  fontSize: 25,
                  lineHeight: 1.32,
                  color: '#EFF9F5',
                }}
              >
                {bullet}
              </span>
            </div>
          );
        })}
      </div>

      {/* Synced Feature Callout Chips */}
      <div style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 6 }}>
        {scene.chips.map((chip, idx) => {
          const chipPop = spring({
            frame: Math.max(0, frame - (38 + idx * 10)),
            fps,
            config: { damping: 16, stiffness: 130 },
          });
          return (
            <div
              key={chip}
              style={{
                padding: '10px 20px',
                borderRadius: 999,
                background: idx === 0 ? 'rgba(0, 117, 107, 0.45)' : 'rgba(255, 255, 255, 0.08)',
                border:
                  idx === 0
                    ? '1px solid rgba(172, 248, 71, 0.42)'
                    : '1px solid rgba(255, 255, 255, 0.16)',
                fontFamily: FONT_MONO,
                fontWeight: 500,
                fontSize: 16,
                color: idx === 0 ? '#ACF847' : 'rgba(232, 248, 242, 0.9)',
                opacity: chipPop,
                transform: `scale(${interpolate(chipPop, [0, 1], [0.9, 1])})`,
              }}
            >
              {chip}
            </div>
          );
        })}
      </div>
    </div>
  );

  const phoneColumn = (
    <div
      style={{
        width: 440,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {scene.clipFile ? (
        <PhoneMockup
          clipFile={scene.clipFile}
          align={phoneLeft ? 'left' : 'right'}
          playbackRate={scene.clipPlaybackRate ?? 1}
        />
      ) : null}
    </div>
  );

  return (
    <AbsoluteFill>
      {/* Top-Left Subtle Brand Watermark */}
      <div
        style={{
          position: 'absolute',
          top: 32,
          left: 56,
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          opacity: 0.9,
        }}
      >
        <BrandLogoMark size={38} />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span
            style={{
              fontFamily: FONT_DISPLAY,
              fontWeight: 700,
              fontSize: 18,
              color: '#FFFFFF',
              letterSpacing: -0.4,
            }}
          >
            Crowd Control
          </span>
          <span
            style={{
              fontFamily: FONT_MONO,
              fontSize: 11.5,
              color: 'rgba(172, 248, 71, 0.85)',
              letterSpacing: 0.6,
            }}
          >
            SM CITY BATANGAS
          </span>
        </div>
      </div>

      {/* Balanced 16:9 Split-Screen Stage (positioned above dedicated caption zone) */}
      <div
        style={{
          position: 'absolute',
          top: 52,
          left: 110,
          right: 110,
          bottom: 124,
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 88,
        }}
      >
        {phoneLeft ? (
          <>
            {phoneColumn}
            {infoColumn}
          </>
        ) : (
          <>
            {infoColumn}
            {phoneColumn}
          </>
        )}
      </div>

      <Captions cues={scene.captions} visible={showCaptions} />
    </AbsoluteFill>
  );
};

export const HeroOutroScene: React.FC<{
  scene: TimelineScene;
  showCaptions: boolean;
}> = ({ scene, showCaptions }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 110 } });
  const badges = spring({ frame: Math.max(0, frame - 14), fps, config: { damping: 18, stiffness: 115 } });

  return (
    <AbsoluteFill
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        paddingBottom: 88,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 24,
          textAlign: 'center',
        }}
      >
        <div
          style={{
            transform: `scale(${interpolate(enter, [0, 1], [0.8, 1])})`,
            opacity: enter,
          }}
        >
          <BrandLogoMark size={114} />
        </div>

        <h1
          style={{
            margin: 0,
            fontFamily: FONT_DISPLAY,
            fontWeight: 700,
            fontSize: 88,
            lineHeight: 1.05,
            letterSpacing: -2.6,
            color: '#FFFFFF',
            opacity: enter,
            transform: `translateY(${interpolate(enter, [0, 1], [22, 0])}px)`,
          }}
        >
          {scene.title}
        </h1>

        <div
          style={{
            width: interpolate(enter, [0, 1], [0, 140]),
            height: 4,
            borderRadius: 2,
            backgroundColor: '#ACF847',
            boxShadow: '0 0 18px rgba(172, 248, 71, 0.7)',
          }}
        />

        <p
          style={{
            margin: 0,
            fontFamily: FONT_BODY,
            fontWeight: 500,
            fontSize: 30,
            color: 'rgba(226, 245, 239, 0.88)',
            opacity: badges,
            transform: `translateY(${interpolate(badges, [0, 1], [16, 0])}px)`,
          }}
        >
          Crowd Control · SM City Batangas Live Crowd Intelligence
        </p>

        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            gap: 16,
            marginTop: 12,
            opacity: badges,
            transform: `translateY(${interpolate(badges, [0, 1], [20, 0])}px)`,
          }}
        >
          {scene.bullets.map((platform) => (
            <div
              key={platform}
              style={{
                padding: '13px 28px',
                borderRadius: 999,
                background:
                  'linear-gradient(155deg, rgba(172, 248, 71, 0.16) 0%, rgba(0, 92, 85, 0.34) 100%)',
                border: '1px solid rgba(172, 248, 71, 0.38)',
                fontFamily: FONT_MONO,
                fontWeight: 500,
                fontSize: 19,
                color: '#ACF847',
                letterSpacing: 0.6,
              }}
            >
              {platform}
            </div>
          ))}
        </div>
      </div>

      <Captions cues={scene.captions} visible={showCaptions} />
    </AbsoluteFill>
  );
};
