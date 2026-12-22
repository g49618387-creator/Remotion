import {Composition} from 'remotion';
import {VictoriaHeist} from './VictoriaHeist';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="VictoriaHeist"
      component={VictoriaHeist}
      durationInFrames={4350}
      fps={30}
      width={1080}
      height={1920}
    />
  );
};
