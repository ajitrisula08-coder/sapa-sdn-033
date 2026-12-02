import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

// Komposisi uji: memastikan Remotion bisa merender di lingkungan ini.
export const Tes: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame, fps, config: {damping: 12}});
  return (
    <AbsoluteFill style={{background: 'linear-gradient(#06122a, #1b3a3a)', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{transform: `scale(${s})`, fontFamily: 'Inter, sans-serif', fontWeight: 900, fontSize: 120,
        color: '#ffd23f', WebkitTextStroke: '6px #141414', opacity: interpolate(frame, [0, 10], [0, 1])}}>
        KOK BISA?
      </div>
    </AbsoluteFill>
  );
};
