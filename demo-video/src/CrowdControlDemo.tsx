import React from 'react';
import { Audio } from '@remotion/media';
import { linearTiming, TransitionSeries } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { AbsoluteFill, interpolate, Sequence, staticFile, useVideoConfig } from 'remotion';
import {
  FeatureSplitScene,
  HeroIntroScene,
  HeroOutroScene,
  TimelineScene,
} from './components/Scenes';
import { StudioBackdrop } from './components/StudioBackdrop';
import timeline from './timeline.json';
import sfxData from './sfxCues.json';

interface SfxCue {
  sec: number;
  frame: number;
  file: string;
  volume: number;
  label: string;
}

export interface CrowdControlDemoProps {
  showCaptions?: boolean;
}

export const CrowdControlDemo: React.FC<CrowdControlDemoProps> = ({
  showCaptions = true,
}) => {
  const { fps, durationInFrames } = useVideoConfig();
  const scenes = timeline.scenes as TimelineScene[];
  const featureScenes = scenes.filter(
    (s) => s.layout === 'phone-left' || s.layout === 'phone-right',
  );
  const transitionFrames = timeline.transitionFrames;
  const sfxCues = (sfxData.cues ?? []) as SfxCue[];

  return (
    <AbsoluteFill>
      {/* Continuous Animated Studio Background */}
      <StudioBackdrop />

      {/* Subtle Royalty-Free Ambient Music Bed Ducked Under Voiceover */}
      <Audio
        src={staticFile('audio/ambient-bed.wav')}
        volume={(f) => {
          const fadeIn = interpolate(f, [0, 1.5 * fps], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const fadeOut = interpolate(
            f,
            [durationInFrames - 2 * fps, durationInFrames],
            [1, 0],
            {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            },
          );
          // Softly ducked at ~-19 dB below crisp AI narration
          return 0.11 * fadeIn * fadeOut;
        }}
      />

      {/* Frame-Synced UI & Transition Sound Effects */}
      {sfxCues.map((cue, idx) => (
        <Sequence key={`${cue.label}-${idx}`} from={cue.frame} layout="none">
          <Audio src={staticFile(cue.file)} volume={cue.volume} />
        </Sequence>
      ))}

      {/* Synchronized Scene Stack with Smooth Cross-Fade Transitions */}
      <TransitionSeries>
        {scenes.map((scene, index) => {
          const featureIdx = featureScenes.findIndex((s) => s.id === scene.id) + 1;
          return (
            <React.Fragment key={scene.id}>
              <TransitionSeries.Sequence durationInFrames={scene.durationInFrames}>
                {/* Per-Scene AI Voiceover */}
                <Sequence from={scene.audioDelayFrames} layout="none">
                  <Audio src={staticFile(scene.audioFile)} volume={1} />
                </Sequence>

                {scene.layout === 'hero-intro' ? (
                  <HeroIntroScene scene={scene} showCaptions={showCaptions} />
                ) : scene.layout === 'hero-outro' ? (
                  <HeroOutroScene scene={scene} showCaptions={showCaptions} />
                ) : (
                  <FeatureSplitScene
                    scene={scene}
                    stepIndex={featureIdx}
                    totalSteps={featureScenes.length}
                    showCaptions={showCaptions}
                  />
                )}
              </TransitionSeries.Sequence>

              {index < scenes.length - 1 ? (
                <TransitionSeries.Transition
                  presentation={fade()}
                  timing={linearTiming({ durationInFrames: transitionFrames })}
                />
              ) : null}
            </React.Fragment>
          );
        })}
      </TransitionSeries>
    </AbsoluteFill>
  );
};
