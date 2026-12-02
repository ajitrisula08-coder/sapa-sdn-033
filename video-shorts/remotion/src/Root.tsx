import React from 'react';
import {Composition} from 'remotion';
import {Tes} from './Tes';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Tes" component={Tes} durationInFrames={60} fps={30} width={1080} height={1920} />
  </>
);
