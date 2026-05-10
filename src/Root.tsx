import "./style.css";
import {Composition, Folder} from "remotion";
import {
  INTRO_COMPILER_DURATION_SECONDS,
  INTRO_COMPILER_FPS,
  IntroductionToCompilerDesign,
} from "./videos/IntroductionToCompilerDesign";

export const RemotionRoot: React.FC = () => (
  <Folder name="CompilerLessons">
    <Composition
      id="IntroductionToCompilerDesign"
      component={IntroductionToCompilerDesign}
      durationInFrames={INTRO_COMPILER_DURATION_SECONDS * INTRO_COMPILER_FPS}
      fps={INTRO_COMPILER_FPS}
      width={1920}
      height={1080}
    />
  </Folder>
);
