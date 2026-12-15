import React, { useEffect } from 'react';
import { Composition, continueRender, delayRender } from 'remotion';
import { CrowdControlDemo } from './CrowdControlDemo';
import { ensureDemoFonts } from './fonts';
import timeline from './timeline.json';

export const RemotionRoot: React.FC = () => {
  useEffect(() => {
    const handle = delayRender('Loading Crowd Control fonts');
    ensureDemoFonts()
      .catch(() => {})
      .finally(() => continueRender(handle));
  }, []);

  return (
    <Composition
      id="CrowdControlDemo"
      component={CrowdControlDemo}
      durationInFrames={timeline.totalDurationInFrames}
      fps={timeline.fps}
      width={timeline.width}
      height={timeline.height}
      defaultProps={{
        showCaptions: true,
      }}
    />
  );
};
