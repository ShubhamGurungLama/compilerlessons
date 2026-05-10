import type {CSSProperties, ReactNode} from "react";
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from "remotion";
import {AnimatedText} from "remotion-bits";

export const INTRO_COMPILER_FPS = 60;
export const INTRO_COMPILER_DURATION_SECONDS = 45 * 60;

const TEXT = "#f3f4f6";
const DIM = "rgba(161,161,170,0.36)";
const MUTED = "rgba(197,198,199,0.58)";
const GREEN = "#4ade80";
const CYAN = "#61afef";
const PURPLE = "#c678dd";
const PINK = "#e06c75";
const ORANGE = "#f59e0b";
const YELLOW = "#e5c07b";
const RED = "#ef4444";
const BG = "#121214";
const TERMINAL = "#1e1e1e";
const FONT_SANS = 'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const FONT_MONO = '"JetBrains Mono", "SFMono-Regular", Menlo, Consolas, monospace';

const clamp = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

const ease = Easing.bezier(0.18, 0.92, 0.18, 1);
const cinematic = Easing.bezier(0.42, 0, 0.12, 1);

const fade = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], {...clamp, easing: ease});
const fadeOut = (t: number, a: number, b: number) => interpolate(t, [a, b], [1, 0], {...clamp, easing: ease});
const draw = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], {...clamp, easing: cinematic});
const pulse = (t: number, at: number, hold = 0.55) => fade(t, at, at + 0.12) * fadeOut(t, at + hold, at + hold + 0.35);

const alpha = (hex: string, opacity: number) => {
  const value = Math.round(Math.max(0, Math.min(1, opacity)) * 255)
    .toString(16)
    .padStart(2, "0");
  return `${hex}${value}`;
};

type Camera = {x: number; y: number; scale: number};
type Section = {
  title: string;
  compact: string;
  time: string;
  duration: number;
  color: string;
  camera: Camera;
};

const baseSections: Section[] = [
  {title: "The Run Button Mystery", compact: "run", time: "0:00-3:30", duration: 210, color: CYAN, camera: {x: 470, y: 330, scale: 1.02}},
  {title: "The Translator Reads First", compact: "reader", time: "3:30-7:00", duration: 210, color: GREEN, camera: {x: 1050, y: 330, scale: 0.93}},
  {title: "Thought Becomes Action", compact: "bridge", time: "7:00-10:30", duration: 210, color: ORANGE, camera: {x: 1230, y: 330, scale: 0.82}},
  {title: "Code Has Shape", compact: "shape", time: "10:30-14:30", duration: 240, color: CYAN, camera: {x: 1370, y: 760, scale: 0.64}},
  {title: "One Bench at a Time", compact: "benches", time: "14:30-18:00", duration: 210, color: PURPLE, camera: {x: 1370, y: 760, scale: 0.64}},
  {title: "The Scanner", compact: "scanner", time: "18:00-22:30", duration: 270, color: CYAN, camera: {x: 510, y: 840, scale: 0.96}},
  {title: "The Puzzle Board", compact: "puzzle", time: "22:30-28:30", duration: 360, color: GREEN, camera: {x: 1250, y: 1000, scale: 0.88}},
  {title: "The Inspector Desk", compact: "inspector", time: "28:30-33:30", duration: 300, color: YELLOW, camera: {x: 2090, y: 960, scale: 0.88}},
  {title: "The Work Plan", compact: "plan", time: "33:30-36:30", duration: 180, color: PURPLE, camera: {x: 520, y: 1530, scale: 0.96}},
  {title: "The Cleanup Bench", compact: "cleanup", time: "36:30-40:00", duration: 210, color: GREEN, camera: {x: 1330, y: 1550, scale: 0.96}},
  {title: "The CPU Workbench", compact: "machine", time: "40:00-43:30", duration: 210, color: RED, camera: {x: 2130, y: 1550, scale: 0.92}},
  {title: "Final Walkthrough", compact: "recap", time: "43:30-45:00", duration: 90, color: CYAN, camera: {x: 1370, y: 760, scale: 0.64}},
];

const sections = baseSections.map((section, index) => ({
  ...section,
  start: baseSections.slice(0, index).reduce((sum, item) => sum + item.duration, 0),
}));

const totalSeconds = sections.reduce((sum, section) => sum + section.duration, 0);

const cameraKeys = sections.flatMap((section, index) => {
  if (index === 0) {
    return [
      {time: 0, ...section.camera},
      {time: section.duration - 1, ...section.camera},
    ];
  }

  const previous = sections[index - 1];
  return [
    {time: section.start - 0.8, ...previous.camera},
    {time: section.start + 2.6, ...section.camera},
    {time: section.start + section.duration - 1, ...section.camera},
  ];
});

const sectionLocal = (index: number, t: number) => t - sections[index].start;

const sectionActive = (index: number, t: number) => {
  const section = sections[index];
  return fade(t, section.start - 0.4, section.start + 1.4) * fadeOut(t, section.start + section.duration - 1.4, section.start + section.duration);
};

const activeSectionAt = (t: number) => {
  for (let index = 0; index < sections.length; index += 1) {
    const section = sections[index];
    if (t < section.start + section.duration || index === sections.length - 1) {
      return {section, index, local: Math.max(0, t - section.start)};
    }
  }

  return {section: sections[0], index: 0, local: 0};
};

const cameraAt = (t: number): Camera => {
  if (t <= cameraKeys[0].time) {
    return cameraKeys[0];
  }

  for (let index = 1; index < cameraKeys.length; index += 1) {
    const prev = cameraKeys[index - 1];
    const next = cameraKeys[index];
    if (t <= next.time) {
      const p = interpolate(t, [prev.time, next.time], [0, 1], {...clamp, easing: cinematic});
      return {
        x: interpolate(p, [0, 1], [prev.x, next.x], clamp),
        y: interpolate(p, [0, 1], [prev.y, next.y], clamp),
        scale: interpolate(p, [0, 1], [prev.scale, next.scale], clamp),
      };
    }
  }

  return cameraKeys[cameraKeys.length - 1];
};

const formatTime = (seconds: number) => {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60)
    .toString()
    .padStart(2, "0");
  const secs = (safe % 60).toString().padStart(2, "0");
  return `${mins}:${secs}`;
};

export const IntroductionToCompilerDesign: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const active = activeSectionAt(t);
  const camera = cameraAt(t);

  return (
    <AbsoluteFill
      style={{
        overflow: "hidden",
        background: BG,
        color: TEXT,
        fontFamily: FONT_SANS,
        WebkitFontSmoothing: "antialiased",
      }}
    >
      <Background t={t} />
      <div
        style={{
          position: "absolute",
          left: 960,
          top: 540,
          width: 2700,
          height: 1800,
          transform: `scale(${camera.scale}) translate(${-camera.x}px, ${-camera.y}px)`,
          transformOrigin: "0 0",
          opacity: 0.014,
          filter: "blur(0.4px)",
        }}
      >
        <Board t={t} activeIndex={active.index} />
      </div>
      <Hud t={t} activeIndex={active.index} />
      <FocusDeck t={t} />
      <IntroOverlay t={t} />
      <FinalOverlay t={t} />
      <Film t={t} />
    </AbsoluteFill>
  );
};

const Background = ({t}: {t: number}) => (
  <AbsoluteFill style={{background: BG}}>
    <NoiseLayer opacity={0.18} />
    <NextGrid opacity={0.034} />
    <div
      style={{
        position: "absolute",
        top: -400,
        left: -400,
        width: 1000,
        height: 1000,
        borderRadius: "50%",
        opacity: 0.13,
        background: "radial-gradient(circle at center, rgba(255,255,255,1) 0%, rgba(255,255,255,0) 70%)",
        filter: "blur(80px)",
        mixBlendMode: "screen",
        transform: `translate(${Math.sin(t * 0.055) * 5}px, ${Math.cos(t * 0.045) * 4}px)`,
      }}
    />
    <AbsoluteFill style={{background: "radial-gradient(ellipse at center, transparent 46%, rgba(0,0,0,0.72) 100%)"}} />
  </AbsoluteFill>
);

const NoiseLayer = ({opacity}: {opacity: number}) => (
  <svg width="100%" height="100%" viewBox="0 0 200 200" preserveAspectRatio="none" style={{position: "absolute", inset: 0, opacity, mixBlendMode: "overlay", pointerEvents: "none"}}>
    <filter id="compiler-lessons-noise">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" />
    </filter>
    <rect width="200" height="200" filter="url(#compiler-lessons-noise)" />
  </svg>
);

const NextGrid = ({opacity}: {opacity: number}) => (
  <div
    style={{
      position: "absolute",
      left: 32,
      top: 42,
      width: 1856,
      height: 920,
      pointerEvents: "none",
      opacity,
      border: "1px solid rgba(255,255,255,0.48)",
      backgroundImage: "linear-gradient(to right, rgba(255,255,255,0.9) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.9) 1px, transparent 1px)",
      backgroundSize: "128px 128px",
    }}
  />
);

const Film = ({t}: {t: number}) => (
  <AbsoluteFill style={{pointerEvents: "none"}}>
    <AbsoluteFill
      style={{
      opacity: 0.024,
        backgroundImage: "repeating-linear-gradient(0deg, rgba(255,255,255,0.18) 0, rgba(255,255,255,0.18) 1px, transparent 1px, transparent 5px)",
        transform: `translateY(${Math.sin(t * 4.8) * 1.6}px)`,
      }}
    />
    <AbsoluteFill style={{background: "linear-gradient(180deg, rgba(255,255,255,0.02), transparent 22%, transparent 72%, rgba(0,0,0,0.22))"}} />
  </AbsoluteFill>
);

const Hud = ({t, activeIndex}: {t: number; activeIndex: number}) => (
  <>
    <div style={{position: "absolute", left: 72, top: 52, display: "flex", alignItems: "baseline", gap: 18}}>
      <div style={{fontSize: 32, color: TEXT, fontWeight: 820}}>Introduction to Compiler Design</div>
      <div style={{fontFamily: FONT_MONO, fontSize: 17, color: MUTED}}>{formatTime(t)} / 45:00</div>
    </div>
    <div style={{position: "absolute", right: 76, top: 56, display: "flex", gap: 9, alignItems: "center"}}>
      {sections.map((section, index) => (
        <div
          key={section.compact}
          style={{
            width: index === activeIndex ? 58 : 16,
            height: 10,
            borderRadius: 999,
            background: index <= activeIndex ? section.color : "rgba(255,255,255,0.12)",
            boxShadow: index === activeIndex ? `0 0 10px ${section.color}55` : "none",
          }}
        />
      ))}
    </div>
    <div style={{position: "absolute", left: 72, right: 76, bottom: 34, height: 4, borderRadius: 999, background: "rgba(255,255,255,0.08)", overflow: "hidden"}}>
      <div style={{height: "100%", width: `${Math.min(100, (t / totalSeconds) * 100)}%`, background: sections[activeIndex].color}} />
    </div>
    <div style={{position: "absolute", right: 76, bottom: 50, fontFamily: FONT_MONO, fontSize: 16, color: sections[activeIndex].color}}>{sections[activeIndex].time}</div>
  </>
);

const IntroOverlay = ({t}: {t: number}) => {
  if (t > 7.1) {
    return null;
  }

  const opacity = fade(t, 0, 0.6) * fadeOut(t, 5.2, 6.9);
  const bgOpacity = fadeOut(t, 5.4, 7.0);
  const shimmer = interpolate(t, [1.0, 3.35], [-0.5, 1.5], clamp);
  const chars = ["C", "O", "M", "P", "I", "L", "E", "R", " ", "D", "E", "S", "I", "G", "N"];

  return (
    <AbsoluteFill style={{zIndex: 40, pointerEvents: "none"}}>
      <AbsoluteFill style={{background: BG, opacity: bgOpacity}} />
      <NoiseLayer opacity={0.22 * bgOpacity} />
      <NextGrid opacity={0.08 * bgOpacity} />
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{position: "absolute", inset: 0, opacity}}>
        <defs>
          <linearGradient id="compiler-design-shimmer" x1="0" x2="1" y1="0" y2="0">
            <stop offset={`${Math.max(0, Math.min(1, shimmer - 0.2))}`} stopColor="rgba(255,255,255,0.35)" />
            <stop offset={`${Math.max(0, Math.min(1, shimmer))}`} stopColor="rgba(255,255,255,1)" />
            <stop offset={`${Math.max(0, Math.min(1, shimmer + 0.2))}`} stopColor="rgba(255,255,255,0.35)" />
          </linearGradient>
        </defs>
        <text x="50%" y="548" textAnchor="middle" fill="url(#compiler-design-shimmer)">
          {chars.map((char, index) => {
            const charOpacity = fade(t, index * 0.045, index * 0.045 + 0.16);
            return (
              <tspan key={`${char}-${index}`} fontFamily={FONT_SANS} fontSize={index < 8 ? 136 : 92} fontWeight={index < 8 ? 850 : 300} fillOpacity={charOpacity} dx={char === " " ? 26 : 0}>
                {char}
              </tspan>
            );
          })}
        </text>
      </svg>
      <div style={{position: "absolute", left: 0, right: 0, top: 600, display: "flex", justifyContent: "center", opacity: fade(t, 2.0, 2.75) * fadeOut(t, 5.1, 6.4)}}>
        <AnimatedText
          transition={{split: "word", opacity: [0, 1], y: [18, 0], blur: [9, 0], splitStagger: 3, duration: 34, easing: "easeOutCubic"}}
          style={{fontFamily: FONT_MONO, fontSize: 26, color: MUTED, fontWeight: 650}}
        >
          human idea -&gt; machine action
        </AnimatedText>
      </div>
    </AbsoluteFill>
  );
};

const FinalOverlay = ({t}: {t: number}) => {
  const start = INTRO_COMPILER_DURATION_SECONDS - 18;
  const opacity = fade(t, start, start + 2.5);
  const shimmer = interpolate(t, [start + 3, start + 10], [-0.5, 1.5], clamp);

  if (t < start) {
    return null;
  }

  return (
    <AbsoluteFill style={{zIndex: 35, pointerEvents: "none", opacity}}>
      <AbsoluteFill style={{background: alpha(BG, 0.86)}} />
      <NoiseLayer opacity={0.18} />
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{position: "absolute", inset: 0}}>
        <defs>
          <linearGradient id="final-shimmer" x1="0" x2="1" y1="0" y2="0">
            <stop offset={`${Math.max(0, Math.min(1, shimmer - 0.18))}`} stopColor="rgba(255,255,255,0.32)" />
            <stop offset={`${Math.max(0, Math.min(1, shimmer))}`} stopColor="rgba(255,255,255,1)" />
            <stop offset={`${Math.max(0, Math.min(1, shimmer + 0.18))}`} stopColor="rgba(255,255,255,0.32)" />
          </linearGradient>
        </defs>
        <text x="50%" y="504" textAnchor="middle" fill="url(#final-shimmer)" fontFamily={FONT_SANS} fontSize="84" fontWeight="850">
          Your code becomes exact machine work.
        </text>
        <text x="50%" y="590" textAnchor="middle" fill={MUTED} fontFamily={FONT_MONO} fontSize="28">
          {"read -> structure -> check -> plan -> execute"}
        </text>
      </svg>
    </AbsoluteFill>
  );
};

type FocusKind =
  | "led"
  | "journey"
  | "compiler"
  | "perception"
  | "bridge"
  | "language"
  | "precedence"
  | "pipeline"
  | "lexer"
  | "lexerEdge"
  | "parser"
  | "grammarBite"
  | "semantic"
  | "ir"
  | "opt"
  | "codegen"
  | "recap";

type FocusBeat = {
  start: number;
  duration: number;
  kind: FocusKind;
  label: string;
  color: string;
};

const focusBeats: FocusBeat[] = [
  {start: 7, duration: 78, kind: "led", label: "run button", color: CYAN},
  {start: 85, duration: 70, kind: "journey", label: "machine acts", color: RED},
  {start: 155, duration: 55, kind: "recap", label: "journey strip", color: CYAN},
  {start: 210, duration: 100, kind: "perception", label: "human reader", color: GREEN},
  {start: 310, duration: 110, kind: "compiler", label: "engineered reader", color: GREEN},
  {start: 420, duration: 105, kind: "bridge", label: "thought to hardware", color: ORANGE},
  {start: 525, duration: 105, kind: "journey", label: "work cards", color: RED},
  {start: 630, duration: 90, kind: "language", label: "magnetic pieces", color: CYAN},
  {start: 720, duration: 75, kind: "precedence", label: "checkout belt", color: GREEN},
  {start: 795, duration: 75, kind: "language", label: "shape tray", color: CYAN},
  {start: 870, duration: 105, kind: "pipeline", label: "work stations", color: PURPLE},
  {start: 975, duration: 105, kind: "pipeline", label: "three benches", color: PURPLE},
  {start: 1080, duration: 95, kind: "lexer", label: "scanner light", color: CYAN},
  {start: 1175, duration: 85, kind: "lexerEdge", label: "mark clamp", color: PINK},
  {start: 1260, duration: 90, kind: "lexer", label: "sorting trays", color: CYAN},
  {start: 1350, duration: 120, kind: "grammarBite", label: "rule card", color: GREEN},
  {start: 1470, duration: 120, kind: "precedence", label: "same pieces", color: GREEN},
  {start: 1590, duration: 120, kind: "parser", label: "puzzle board", color: GREEN},
  {start: 1710, duration: 105, kind: "semantic", label: "inspector desk", color: YELLOW},
  {start: 1815, duration: 95, kind: "semantic", label: "red stamp", color: YELLOW},
  {start: 1910, duration: 100, kind: "semantic", label: "name tags", color: YELLOW},
  {start: 2010, duration: 90, kind: "ir", label: "recipe cards", color: PURPLE},
  {start: 2100, duration: 90, kind: "ir", label: "work order", color: PURPLE},
  {start: 2190, duration: 70, kind: "opt", label: "cleanup bench", color: GREEN},
  {start: 2260, duration: 70, kind: "opt", label: "shortcut route", color: GREEN},
  {start: 2330, duration: 70, kind: "opt", label: "promise tag", color: YELLOW},
  {start: 2400, duration: 70, kind: "codegen", label: "cpu slot", color: RED},
  {start: 2470, duration: 70, kind: "codegen", label: "pin desk", color: RED},
  {start: 2540, duration: 70, kind: "pipeline", label: "target bench", color: PURPLE},
  {start: 2610, duration: 72, kind: "recap", label: "object journey", color: CYAN},
];

const activeFocusBeat = (t: number) => {
  for (const beat of focusBeats) {
    if (t >= beat.start && t < beat.start + beat.duration) {
      return beat;
    }
  }

  return focusBeats[0];
};

const FocusDeck = ({t}: {t: number}) => {
  const beat = activeFocusBeat(t);
  const local = t - beat.start;
  const opacity = fade(local, 0, 0.85) * fadeOut(local, beat.duration - 0.85, beat.duration);

  if (t < 7 || t > INTRO_COMPILER_DURATION_SECONDS - 16) {
    return null;
  }

  return (
    <AbsoluteFill style={{zIndex: 12, opacity, pointerEvents: "none"}}>
      <AbsoluteFill style={{background: alpha(BG, 0.93)}} />
      <FocusGrid color={beat.color} local={local} />
      <FocusHeader beat={beat} local={local} />
      <div style={{position: "absolute", inset: "138px 80px 92px"}}>
        <FocusVisual beat={beat} local={local} />
      </div>
    </AbsoluteFill>
  );
};

const FocusGrid = ({color, local}: {color: string; local: number}) => (
  <>
    <div
      style={{
        position: "absolute",
        left: 80,
        top: 88,
        right: 80,
        bottom: 70,
        opacity: 0.048,
        border: "1px solid rgba(255,255,255,0.18)",
        backgroundImage: "linear-gradient(to right, rgba(255,255,255,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.35) 1px, transparent 1px)",
        backgroundSize: "120px 120px",
      }}
    />
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `radial-gradient(circle at ${44 + Math.sin(local * 0.025) * 4}% ${42 + Math.cos(local * 0.021) * 3}%, ${alpha(color, 0.016)}, transparent 34%)`,
      }}
    />
  </>
);

const FocusHeader = ({beat, local}: {beat: FocusBeat; local: number}) => {
  const enter = fade(local, 0.1, 1.0);
  return (
    <div style={{position: "absolute", left: 88, top: 64, display: "flex", alignItems: "center", gap: 18, opacity: enter, transform: `translateY(${(1 - enter) * 14}px)`}}>
      <div style={{width: 44, height: 2, background: beat.color, boxShadow: `0 0 12px ${alpha(beat.color, 0.35)}`}} />
      <div style={{fontFamily: FONT_MONO, color: beat.color, fontSize: 22, fontWeight: 760}}>{beat.label}</div>
    </div>
  );
};

const FocusVisual = ({beat, local}: {beat: FocusBeat; local: number}) => {
  switch (beat.kind) {
    case "led":
      return <LedFocus local={local} color={beat.color} />;
    case "journey":
      return <MachineJourneyFocus local={local} color={beat.color} />;
    case "compiler":
      return <CompilerFocus local={local} color={beat.color} />;
    case "perception":
      return <PerceptionFocus local={local} color={beat.color} />;
    case "bridge":
      return <BridgeFocus local={local} color={beat.color} />;
    case "language":
      return <LanguageFocus local={local} color={beat.color} />;
    case "precedence":
      return <PrecedenceFocus local={local} color={beat.color} />;
    case "pipeline":
      return <PipelineFocus local={local} color={beat.color} />;
    case "lexer":
      return <LexerFocus local={local} color={beat.color} />;
    case "lexerEdge":
      return <LexerEdgeFocus local={local} color={beat.color} />;
    case "parser":
      return <ParserFocus local={local} color={beat.color} />;
    case "grammarBite":
      return <GrammarBiteFocus local={local} color={beat.color} />;
    case "semantic":
      return <SemanticFocus local={local} color={beat.color} />;
    case "ir":
      return <IRFocus local={local} color={beat.color} />;
    case "opt":
      return <OptFocus local={local} color={beat.color} />;
    case "codegen":
      return <CodegenFocus local={local} color={beat.color} />;
    case "recap":
      return <RecapFocus local={local} color={beat.color} />;
  }
};

const FocusCard = ({children, color, style}: {children: ReactNode; color: string; style?: CSSProperties}) => (
  <div
    style={{
      position: "relative",
      borderRadius: 18,
      overflow: "hidden",
      background: "rgba(23,24,26,0.965)",
      backdropFilter: "blur(18px)",
      WebkitBackdropFilter: "blur(18px)",
      border: `1px solid ${alpha(color, 0.34)}`,
      boxShadow: `0 24px 70px -32px rgba(0,0,0,0.95), 0 0 10px ${alpha(color, 0.06)}`,
      ...style,
    }}
  >
    <NoiseLayer opacity={0.12} />
    <div style={{position: "absolute", inset: 0, pointerEvents: "none", boxShadow: "inset 1.5px 1.5px 0 rgba(255,255,255,0.26)", maskImage: "linear-gradient(135deg, black 10%, transparent 62%)", WebkitMaskImage: "linear-gradient(135deg, black 10%, transparent 62%)"}} />
    <div style={{position: "relative", zIndex: 1, width: "100%", height: "100%"}}>{children}</div>
  </div>
);

const FocusCode = ({children, color, style}: {children: ReactNode; color: string; style?: CSSProperties}) => (
  <FocusCard color={color} style={{fontFamily: FONT_MONO, color: TEXT, ...style}}>
    {children}
  </FocusCard>
);

const Beam = ({x1, x2, y, color, progress}: {x1: number; x2: number; y: number; color: string; progress: number}) => {
  const safeProgress = Math.max(0, Math.min(1, progress));
  const dotX = x1 + (x2 - x1) * safeProgress;

  return (
    <div style={{position: "absolute", left: x1, top: y, width: x2 - x1, height: 4, borderRadius: 999, background: "rgba(255,255,255,0.08)", overflow: "visible"}}>
      <div style={{height: "100%", width: `${safeProgress * 100}%`, borderRadius: 999, background: `linear-gradient(90deg, ${color}, rgba(255,255,255,0.72))`}} />
      <div style={{position: "absolute", left: dotX - x1 - 8, top: -6, width: 16, height: 16, borderRadius: 999, background: color, boxShadow: `0 0 10px ${alpha(color, 0.28)}`}} />
    </div>
  );
};

const IntentArtifact = ({local, color, style}: {local: number; color: string; style?: CSSProperties}) => {
  const underline = draw(local, 2, 8);

  return (
    <FocusCard color={color} style={{width: 430, height: 330, ...style}}>
      <div style={{position: "absolute", left: 28, top: 24, fontFamily: FONT_MONO, fontSize: 18, color}}>invoice rule</div>
      <div style={{position: "absolute", left: 40, right: 40, top: 78, height: 204, borderRadius: 18, background: "rgba(7,8,10,0.72)", border: "1px solid rgba(255,255,255,0.07)", padding: "30px 34px"}}>
        {[
          ["price", CYAN],
          ["quantity", GREEN],
          ["tax", YELLOW],
        ].map(([label, itemColor], index) => (
          <div key={label} style={{height: 42, display: "grid", gridTemplateColumns: "1fr 72px", alignItems: "center", fontFamily: FONT_MONO, color: TEXT, fontSize: 21, opacity: 0.45 + fade(local, 1 + index, 1.8 + index) * 0.55}}>
            <span style={{color: itemColor}}>{label}</span>
            <span>{index === 0 ? "$12" : index === 1 ? "3x" : "$2"}</span>
          </div>
        ))}
        <div style={{height: 1, background: `linear-gradient(90deg, ${color}, transparent)`, transform: `scaleX(${underline})`, transformOrigin: "left center", margin: "12px 0 20px"}} />
        <div style={{fontSize: 38, fontWeight: 900, color: TEXT}}>$38</div>
      </div>
    </FocusCard>
  );
};

const SourceArtifact = ({local, color, style}: {local: number; color: string; style?: CSSProperties}) => {
  const scan = draw(local, 2, 9);

  return (
    <FocusCard color={color} style={{width: 510, height: 330, ...style}}>
      <div style={{position: "absolute", left: 26, top: 20, right: 26, height: 34, display: "flex", alignItems: "center", justifyContent: "space-between"}}>
        <div style={{fontFamily: FONT_MONO, color, fontSize: 18}}>source.c</div>
        <div style={{display: "flex", gap: 7}}>
          {[RED, ORANGE, GREEN].map((dot) => (
            <div key={dot} style={{width: 10, height: 10, borderRadius: 999, background: dot, opacity: 0.72}} />
          ))}
        </div>
      </div>
      <div style={{position: "absolute", left: 26, right: 26, top: 72, bottom: 26, borderRadius: 14, background: "rgba(7,8,10,0.78)", border: "1px solid rgba(255,255,255,0.07)", overflow: "hidden"}}>
        <div style={{position: "absolute", left: `${8 + scan * 76}%`, top: 0, bottom: 0, width: 2, background: color, opacity: 0.85}} />
        <div style={{position: "absolute", left: 26, top: 24, fontFamily: FONT_MONO, fontSize: 24, lineHeight: 1.8, whiteSpace: "pre"}}>
          <span style={{color: CYAN}}>let</span>
          <span> total </span>
          <span style={{color: PINK}}>=</span>
          <span> price </span>
          <span style={{color: ORANGE}}>*</span>
          <span> quantity</span>
          <br />
          <span>           </span>
          <span style={{color: PINK}}>+</span>
          <span> tax;</span>
        </div>
        <div style={{position: "absolute", left: 28, right: 28, bottom: 24, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10}}>
          {["name", "mark", "name", "end"].map((token, index) => (
            <div key={`${token}-${index}`} style={{height: 34, borderRadius: 9, border: `1px solid ${alpha([CYAN, PINK, CYAN, MUTED][index], 0.45)}`, background: "rgba(255,255,255,0.035)", display: "grid", placeItems: "center", fontFamily: FONT_MONO, fontSize: 12, color: [CYAN, PINK, CYAN, MUTED][index], opacity: 0.35 + fade(local, 4 + index * 0.6, 5 + index * 0.6) * 0.65}}>
              {token}
            </div>
          ))}
        </div>
      </div>
    </FocusCard>
  );
};

const MachineArtifact = ({local, color, style}: {local: number; color: string; style?: CSSProperties}) => {
  const beat = Math.floor(local * 4);
  const pins = Array.from({length: 28}, (_, index) => index);

  return (
    <FocusCard color={color} style={{width: 470, height: 330, ...style}}>
      <div style={{position: "absolute", left: 28, top: 22, fontFamily: FONT_MONO, color, fontSize: 18}}>target cpu</div>
      <div style={{position: "absolute", left: 38, top: 78, width: 220, height: 176, borderRadius: 20, border: `1px solid ${alpha(color, 0.46)}`, background: `linear-gradient(180deg, ${alpha(color, 0.08)}, rgba(8,9,11,0.9))`}}>
        {pins.map((pin) => {
          const live = (beat + pin * 3) % 7 < 3;
          const edge = pin < 7 ? "top" : pin < 14 ? "right" : pin < 21 ? "bottom" : "left";
          const offset = (pin % 7) * 28 + 20;
          const pinStyle: CSSProperties =
            edge === "top"
              ? {left: offset, top: -10}
              : edge === "right"
                ? {right: -10, top: offset - 4}
                : edge === "bottom"
                  ? {left: offset, bottom: -10}
                  : {left: -10, top: offset - 4};

          return <div key={pin} style={{position: "absolute", width: edge === "top" || edge === "bottom" ? 10 : 20, height: edge === "top" || edge === "bottom" ? 20 : 10, borderRadius: 3, background: live ? color : "rgba(255,255,255,0.12)", boxShadow: live ? `0 0 8px ${alpha(color, 0.32)}` : "none", ...pinStyle}} />;
        })}
        <div style={{position: "absolute", inset: 34, borderRadius: 12, border: "1px solid rgba(255,255,255,0.08)", display: "grid", placeItems: "center", fontFamily: FONT_MONO, fontSize: 34, color: TEXT}}>ALU</div>
      </div>
      <div style={{position: "absolute", right: 30, top: 82, width: 148, display: "grid", gap: 14}}>
        <Register label="R1" value={local < 12 ? "price" : "total"} color={color} active />
        <Register label="MEM" value="total" color={CYAN} active={local > 16} />
      </div>
    </FocusCard>
  );
};

const CompilerCore = ({local, color, style}: {local: number; color: string; style?: CSSProperties}) => {
  const phases = [CYAN, GREEN, YELLOW, PURPLE, ORANGE, RED] as const;
  const rotor = draw(local, 5, 22);

  return (
    <FocusCard color={color} style={{width: 560, height: 390, ...style}}>
      <div style={{position: "absolute", inset: 0, display: "grid", placeItems: "center"}}>
        <div style={{position: "relative", width: 246, height: 246, borderRadius: 999, border: `1px solid ${alpha(color, 0.28)}`, display: "grid", placeItems: "center", background: "rgba(7,8,10,0.54)"}}>
          <div style={{position: "absolute", left: "50%", top: "50%", width: 122, height: 2, transform: `rotate(${rotor * 360}deg)`, transformOrigin: "0 50%", background: `linear-gradient(90deg, ${color}, transparent)`}} />
          <div style={{fontSize: 54, fontWeight: 900}}>compiler</div>
        </div>
      </div>
      <div style={{position: "absolute", left: 84, right: 84, bottom: 34, display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 14}}>
        {phases.map((phaseColor, index) => {
          const active = fade(local, 7 + index * 1.7, 8.2 + index * 1.7);
          return (
            <div key={phaseColor} style={{height: 18, borderRadius: 999, border: `1px solid ${alpha(phaseColor, 0.34 + active * 0.28)}`, background: active > 0.45 ? phaseColor : "rgba(255,255,255,0.08)", boxShadow: active > 0.45 ? `0 0 12px ${alpha(phaseColor, 0.24)}` : "none"}}>
              <div style={{height: "100%", width: `${Math.max(0.08, active) * 100}%`, borderRadius: 999, background: phaseColor}} />
            </div>
          );
        })}
      </div>
    </FocusCard>
  );
};

type BiteLine = {
  text: string;
  tone?: string;
};

const ChangelogBite = ({
  local,
  color,
  label,
  title,
  oldLines,
  newLines,
}: {
  local: number;
  color: string;
  label: string;
  title: string;
  oldLines: BiteLine[];
  newLines: BiteLine[];
}) => {
  const enter = fade(local, 0, 1.4);
  const reveal = draw(local, 1.4, 3.4);
  const exitPulse = pulse(local, 19, 1.1);
  const pillPulse = 0.65 + pulse(local, 2.2, 0.8) * 0.35 + pulse(local, 16.5, 0.8) * 0.25;
  const shutterX = 96 + reveal * 928;

  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: "50%",
        width: 1120,
        height: 560,
        transform: `translate(-50%, -50%) scale(${0.96 + enter * 0.04 + exitPulse * 0.01})`,
        opacity: enter,
      }}
    >
      <FocusCard color={color} style={{position: "absolute", inset: 0, borderRadius: 34, background: "rgba(20,19,24,0.93)"}}>
        <div style={{position: "absolute", left: 52, top: 42, fontSize: 30, fontWeight: 850, color: TEXT}}>{title}</div>
        <div
          style={{
            position: "absolute",
            right: 46,
            top: 36,
            height: 44,
            padding: "0 18px",
            borderRadius: 999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: FONT_MONO,
            fontSize: 18,
            fontWeight: 900,
            color: BG,
            background: color,
            boxShadow: `0 0 ${8 + pillPulse * 10}px ${alpha(color, 0.22)}`,
            transform: `scale(${pillPulse})`,
          }}
        >
          {label}
        </div>
        <div style={{position: "absolute", left: 52, right: 52, top: 112, bottom: 44, borderRadius: 24, overflow: "hidden", border: "1px solid rgba(255,255,255,0.08)", background: "rgba(5,6,7,0.36)"}}>
          <BiteLayer title="before" lines={oldLines} color={RED} />
          <div style={{position: "absolute", inset: 0, clipPath: `inset(0 ${100 - reveal * 100}% 0 0)`}}>
            <BiteLayer title="after" lines={newLines} color={color} />
          </div>
          <div
            style={{
              position: "absolute",
              left: shutterX - 88,
              top: 0,
              bottom: 0,
              width: 176,
              opacity: reveal > 0 && reveal < 1 ? 1 : 0.3,
              background: `linear-gradient(90deg, transparent, ${alpha(color, 0.16)}, rgba(255,255,255,0.18), ${alpha(color, 0.16)}, transparent)`,
              backdropFilter: "blur(14px)",
              WebkitBackdropFilter: "blur(14px)",
            }}
          />
          <div style={{position: "absolute", left: shutterX, top: 0, bottom: 0, width: 2, background: color, boxShadow: `0 0 12px ${alpha(color, 0.3)}`}} />
        </div>
      </FocusCard>
    </div>
  );
};

const BiteLayer = ({title, lines, color}: {title: string; lines: BiteLine[]; color: string}) => (
  <div style={{position: "absolute", inset: 0, padding: "38px 46px", background: `linear-gradient(135deg, ${alpha(color, 0.08)}, rgba(255,255,255,0.01) 58%), #07080a`}}>
    <div style={{fontFamily: FONT_MONO, color, fontSize: 18, marginBottom: 28}}>{title}</div>
    <div style={{display: "grid", gap: 18}}>
      {lines.map((line, index) => (
        <div key={`${title}-${line.text}-${index}`} style={{fontFamily: FONT_MONO, color: line.tone ?? TEXT, fontSize: 31, lineHeight: 1.1, whiteSpace: "pre"}}>
          {line.text}
        </div>
      ))}
    </div>
  </div>
);

const LedFocus = ({local, color}: {local: number; color: string}) => {
  const button = pulse(local, 2.4, 1.2);
  const signal = draw(local, 3.8, 11);
  const bits = Array.from({length: 54}, (_, index) => index);

  return (
    <div style={{position: "absolute", inset: 0}}>
      <div style={{position: "absolute", left: 60, top: 90, width: 1030, height: 300}}>
        <FocusCode color={color} style={{height: 132, display: "flex", alignItems: "center", padding: "0 38px", fontSize: 44}}>
          <span style={{color}}>total</span>
          <span style={{color: TEXT}}>&nbsp;=&nbsp;</span>
          <span style={{color: YELLOW}}>price</span>
          <span style={{color: TEXT}}>&nbsp;*&nbsp;</span>
          <span style={{color: YELLOW}}>quantity</span>
          <span style={{color: TEXT}}>&nbsp;+&nbsp;</span>
          <span style={{color: YELLOW}}>tax</span>
          <span style={{color: TEXT}}>;</span>
        </FocusCode>
        <div
          style={{
            marginTop: 44,
            width: 156,
            height: 68,
            borderRadius: 14,
            display: "grid",
            placeItems: "center",
            background: color,
            color: BG,
            fontSize: 30,
            fontWeight: 950,
            transform: `scale(${1 + button * 0.08})`,
            boxShadow: `0 0 ${18 + button * 50}px ${alpha(color, 0.58)}`,
          }}
        >
          Run
        </div>
      </div>
      <div style={{position: "absolute", left: 1090, top: 220, width: 120, height: 5, borderRadius: 999, background: "rgba(255,255,255,0.08)"}}>
        <div style={{height: "100%", width: `${signal * 100}%`, background: `linear-gradient(90deg, ${color}, ${RED})`, borderRadius: 999}} />
      </div>
      <FocusCard color={RED} style={{position: "absolute", right: 54, top: 70, width: 500, height: 470}}>
        <div style={{position: "absolute", left: 42, top: 34, fontFamily: FONT_MONO, color: RED, fontSize: 22}}>cpu pins</div>
        <div style={{position: "absolute", left: 56, right: 56, top: 105, bottom: 70, display: "grid", gridTemplateColumns: "repeat(9, 1fr)", gap: 13}}>
          {bits.map((bit) => {
            const live = ((local * 3.3 + bit * 0.7) % 5) > 2.2;
            const visible = signal > bit / bits.length;
            return (
              <div
                key={bit}
                style={{
                  borderRadius: 8,
                  background: visible && live ? RED : "rgba(255,255,255,0.08)",
                  boxShadow: visible && live ? `0 0 22px ${RED}` : "none",
                  opacity: 0.28 + Number(visible) * 0.72,
                }}
              />
            );
          })}
        </div>
      </FocusCard>
    </div>
  );
};

const MachineJourneyFocus = ({local, color}: {local: number; color: string}) => {
  const steps = [
    ["LOAD", "R1, price", CYAN],
    ["MUL", "R1, quantity", ORANGE],
    ["ADD", "R1, tax", YELLOW],
    ["STORE", "total, R1", RED],
  ] as const;
  const active = Math.min(steps.length - 1, Math.floor(draw(local, 4, 34) * steps.length));

  return (
    <div style={{position: "absolute", inset: 0}}>
      <div style={{position: "absolute", left: 90, top: 82, width: 620}}>
        <FocusCode color={CYAN} style={{height: 92, padding: "24px 34px", fontSize: 32}}>total = price * quantity + tax;</FocusCode>
      </div>
      <div style={{position: "absolute", left: 190, top: 230, width: 760, display: "grid", gap: 22}}>
        {steps.map(([op, arg, stepColor], index) => {
          const p = fade(local, 3 + index * 6, 5 + index * 6);
          return (
            <div key={op} style={{height: 82, borderRadius: 16, display: "grid", gridTemplateColumns: "150px 1fr", alignItems: "center", padding: "0 24px", fontFamily: FONT_MONO, border: `1px solid ${alpha(stepColor, 0.42)}`, background: alpha(stepColor, 0.07), opacity: 0.2 + p * 0.8, boxShadow: index === active ? `0 0 24px ${alpha(stepColor, 0.22)}` : "none"}}>
              <span style={{fontSize: 30, color: stepColor, fontWeight: 900}}>{op}</span>
              <span style={{fontSize: 28, color: TEXT}}>{arg}</span>
            </div>
          );
        })}
      </div>
      <FocusCard color={color} style={{position: "absolute", right: 170, top: 235, width: 360, height: 250}}>
        <div style={{position: "absolute", left: 34, top: 30, fontFamily: FONT_MONO, fontSize: 22, color}}>R1</div>
        <div style={{position: "absolute", left: 34, right: 34, top: 96, height: 82, borderRadius: 16, border: `1px solid ${alpha(color, 0.38)}`, background: alpha(color, 0.08), display: "grid", placeItems: "center", fontFamily: FONT_MONO, fontSize: 34}}>
          {active < 1 ? "price" : active < 2 ? "price*qty" : "total"}
        </div>
      </FocusCard>
    </div>
  );
};

const CompilerFocus = ({local, color}: {local: number; color: string}) => {
  const intoCompiler = draw(local, 2.2, 7.2);
  const outToMachine = draw(local, 15, 20);

  return (
    <div style={{position: "absolute", inset: 0}}>
      <SourceArtifact local={local} color={CYAN} style={{position: "absolute", left: 64, top: 118, width: 500}} />
      <CompilerCore local={local} color={color} style={{position: "absolute", left: 638, top: 86, width: 520}} />
      <MachineArtifact local={local} color={RED} style={{position: "absolute", left: 1246, top: 118, width: 450}} />
      <Beam x1={564} x2={636} y={284} color={CYAN} progress={intoCompiler} />
      <Beam x1={1160} x2={1244} y={284} color={RED} progress={outToMachine} />
    </div>
  );
};

const PerceptionFocus = ({local, color}: {local: number; color: string}) => {
  const scan = draw(local, 1, 6);
  const chunk = draw(local, 5, 11);
  const structure = draw(local, 10, 16);
  const meaning = draw(local, 15, 21);
  const plan = draw(local, 20, 27);
  const machine = draw(local, 26, 33);

  return (
    <div style={{position: "absolute", inset: 0}}>
      <SharedCodeRibbon local={local} scan={scan} />
      <div style={{position: "absolute", left: 86, top: 132, width: 740, height: 490}}>
        <FocusCard color={color} style={{height: "100%"}}>
          <div style={{position: "absolute", left: 34, top: 26, fontFamily: FONT_MONO, color, fontSize: 19}}>human reader</div>
          <EyeScanner progress={scan} />
          <ContextObjects chunk={chunk} structure={structure} meaning={meaning} />
          <OutcomeCard progress={plan} />
        </FocusCard>
      </div>
      <div style={{position: "absolute", right: 86, top: 132, width: 740, height: 490}}>
        <FocusCard color={CYAN} style={{height: "100%"}}>
          <div style={{position: "absolute", left: 34, top: 26, fontFamily: FONT_MONO, color: CYAN, fontSize: 19}}>compiler pipeline</div>
          <CompilerObjects local={local} scan={scan} chunk={chunk} structure={structure} meaning={meaning} machine={machine} />
        </FocusCard>
      </div>
      <div style={{position: "absolute", left: 826, top: 380, width: 112, height: 2, background: "rgba(255,255,255,0.08)"}}>
        <div style={{height: "100%", width: `${Math.max(chunk, structure, meaning, plan) * 100}%`, background: `linear-gradient(90deg, ${GREEN}, ${CYAN})`, borderRadius: 999}} />
      </div>
      <div style={{position: "absolute", left: "50%", top: 642, transform: "translateX(-50%)", fontFamily: FONT_MONO, fontSize: 17, color: alpha(TEXT, 0.68)}}>same code, different engines</div>
    </div>
  );
};

const SharedCodeRibbon = ({local, scan}: {local: number; scan: number}) => (
  <div style={{position: "absolute", left: 392, right: 392, top: 40, height: 78, borderRadius: 18, border: "1px solid rgba(255,255,255,0.16)", background: "rgba(8,9,11,0.88)", overflow: "hidden", boxShadow: "0 24px 60px -36px rgba(0,0,0,0.95)"}}>
    <div style={{position: "absolute", left: `${4 + scan * 89}%`, top: 0, bottom: 0, width: 2, background: GREEN, opacity: 0.85, boxShadow: `0 0 10px ${alpha(GREEN, 0.28)}`}} />
    <div style={{position: "absolute", inset: 0, display: "grid", placeItems: "center", fontFamily: FONT_MONO, fontSize: 25}}>
      <span>
        <span style={{color: CYAN}}>total</span> <span style={{color: PINK}}>=</span> <span style={{color: YELLOW}}>price</span> <span style={{color: ORANGE}}>*</span> <span style={{color: YELLOW}}>quantity</span> <span style={{color: PINK}}>+</span> <span style={{color: YELLOW}}>tax</span><span style={{color: MUTED}}>;</span>
      </span>
    </div>
    <div style={{position: "absolute", left: 22, bottom: 12, width: 112 + Math.sin(local * 0.8) * 18, height: 2, borderRadius: 999, background: alpha(GREEN, 0.38)}} />
  </div>
);

const EyeScanner = ({progress}: {progress: number}) => (
  <div style={{position: "absolute", left: 44, right: 44, top: 82, height: 84, borderRadius: 14, border: `1px solid ${alpha(CYAN, 0.3)}`, background: "rgba(8,9,11,0.76)"}}>
    <div style={{position: "absolute", left: 20, top: 24, width: 34, height: 34, borderRadius: "50% 55% 50% 50%", border: `2px solid ${alpha(CYAN, 0.75)}`}}>
      <div style={{position: "absolute", left: 9, top: 9, width: 12, height: 12, borderRadius: 999, background: CYAN}} />
    </div>
    <div style={{position: "absolute", left: 76, right: 22, top: 34, height: 2, background: "rgba(255,255,255,0.1)", borderRadius: 999}}>
      <div style={{width: `${progress * 100}%`, height: "100%", background: CYAN, borderRadius: 999}} />
      <div style={{position: "absolute", left: `${progress * 100}%`, top: -5, width: 12, height: 12, borderRadius: 999, background: CYAN, transform: "translateX(-50%)"}} />
    </div>
    {["total", "price", "quantity", "tax"].map((name, i) => (
      <div key={name} style={{position: "absolute", left: 84 + i * 132, bottom: 12, height: 20, width: 96, borderRadius: 8, background: alpha([CYAN, YELLOW, YELLOW, YELLOW][i], progress > 0.25 + i * 0.13 ? 0.16 : 0.03), border: `1px solid ${alpha([CYAN, YELLOW, YELLOW, YELLOW][i], progress > 0.25 + i * 0.13 ? 0.5 : 0.12)}`}} />
    ))}
  </div>
);

const ContextObjects = ({chunk, structure, meaning}: {chunk: number; structure: number; meaning: number}) => (
  <div style={{position: "absolute", left: 44, right: 44, top: 184, bottom: 102, borderRadius: 18, border: `1px solid ${alpha(GREEN, 0.26)}`, background: "rgba(10,11,14,0.7)"}}>
    <Magnet label="price" color={CYAN} style={{position: "absolute", left: 44 + chunk * 32, top: 34, height: 50, minWidth: 102, fontSize: 18, opacity: 0.2 + chunk * 0.8}} />
    <Magnet label="qty" color={GREEN} style={{position: "absolute", left: 210 + structure * 22, top: 34, height: 50, minWidth: 86, fontSize: 18, opacity: 0.2 + structure * 0.8}} />
    <Magnet label="tax" color={YELLOW} style={{position: "absolute", left: 338 + structure * 18, top: 34, height: 50, minWidth: 86, fontSize: 18, opacity: 0.2 + structure * 0.8}} />
    <div style={{position: "absolute", left: 136, top: 124, width: 348, height: 114, borderRadius: 24, border: `1px dashed ${alpha(ORANGE, 0.5)}`, background: alpha(ORANGE, 0.05), opacity: 0.2 + structure * 0.8}} />
    <div style={{position: "absolute", left: 170, top: 156, width: 120, height: 54, borderRadius: 12, border: `1px solid ${alpha(ORANGE, 0.6)}`, background: alpha(ORANGE, 0.12), opacity: 0.2 + structure * 0.8}} />
    <div style={{position: "absolute", left: 304, top: 156, width: 146, height: 54, borderRadius: 12, border: `1px solid ${alpha(YELLOW, 0.6)}`, background: alpha(YELLOW, 0.12), opacity: 0.2 + meaning * 0.8}} />
    <div style={{position: "absolute", right: 20, bottom: 18, width: 154, height: 72, borderRadius: 14, border: `1px solid ${alpha(PURPLE, 0.6)}`, background: alpha(PURPLE, 0.08), opacity: 0.22 + meaning * 0.78}}>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{position: "absolute", left: 16, top: 12 + i * 18, width: 110 - i * 20, height: 6, borderRadius: 999, background: alpha(PURPLE, 0.5 + i * 0.1)}} />
      ))}
    </div>
    <div style={{position: "absolute", left: 22, bottom: 22, width: 138, height: 74, borderRadius: 14, border: `1px solid ${alpha(CYAN, 0.55)}`, background: alpha(CYAN, 0.08), opacity: 0.2 + meaning * 0.8}} />
  </div>
);

const OutcomeCard = ({progress}: {progress: number}) => (
  <div style={{position: "absolute", left: 44, right: 44, bottom: 30, height: 58, borderRadius: 12, border: `1px solid ${alpha(PURPLE, 0.44)}`, background: alpha(PURPLE, 0.08), overflow: "hidden"}}>
    <div style={{position: "absolute", left: 16, top: 15, width: 116, height: 28, borderRadius: 8, border: `1px solid ${alpha(PURPLE, 0.62)}`, background: alpha(PURPLE, 0.1)}} />
    <div style={{position: "absolute", left: 164, top: 18, width: `${Math.max(1, progress * 320)}px`, height: 22, borderRadius: 999, background: `linear-gradient(90deg, ${CYAN}, ${PURPLE})`, opacity: 0.2 + progress * 0.8}} />
    <div style={{position: "absolute", right: 16, top: 10, width: 72, height: 38, borderRadius: 10, border: `1px solid ${alpha(CYAN, 0.65)}`, background: alpha(CYAN, 0.12), transform: `translateX(${(1 - progress) * 32}px)`, opacity: 0.2 + progress * 0.8}}>
      <div style={{position: "absolute", left: 10, top: 11, width: 52, height: 16, borderRadius: 999, background: alpha(CYAN, 0.6)}} />
    </div>
    {[0, 1, 2].map((i) => (
      <div key={i} style={{position: "absolute", left: 226 + i * 26 + progress * 10, top: 24, width: 6, height: 6, borderRadius: 999, background: alpha(CYAN, 0.5)}} />
    ))}
  </div>
);

const CompilerObjects = ({local, scan, chunk, structure, meaning, machine}: {local: number; scan: number; chunk: number; structure: number; meaning: number; machine: number}) => (
  <div style={{position: "absolute", left: 44, right: 44, top: 84, bottom: 28}}>
    <div style={{position: "absolute", left: 0, right: 0, top: 0, height: 84, borderRadius: 14, border: `1px solid ${alpha(CYAN, 0.3)}`, background: "rgba(8,9,11,0.76)"}}>
      <div style={{position: "absolute", left: `${6 + scan * 84}%`, top: 14, width: 2, height: 54, background: CYAN}} />
      <div style={{position: "absolute", left: 16, right: 16, bottom: 12, display: "flex", gap: 8}}>
        {"total=price*qty+tax;".split("").slice(0, 14).map((c, i) => (
          <div key={`${c}-${i}`} style={{width: 22, height: 18, borderRadius: 5, background: i / 14 < scan ? alpha(CYAN, 0.2) : "rgba(255,255,255,0.03)"}} />
        ))}
      </div>
    </div>

    <div style={{position: "absolute", left: 0, top: 104, width: 232, height: 182, borderRadius: 16, border: `1px solid ${alpha(GREEN, 0.32)}`, background: "rgba(10,11,14,0.72)"}}>
      {["id", "=", "id", "*", "id"].map((token, i) => (
        <div key={token + i} style={{position: "absolute", left: 16 + (i % 3) * 70, top: 22 + Math.floor(i / 3) * 62, width: 54, height: 42, borderRadius: 10, border: `1px solid ${alpha(GREEN, chunk > i * 0.15 ? 0.6 : 0.12)}`, background: chunk > i * 0.15 ? alpha(GREEN, 0.12) : "rgba(255,255,255,0.03)"}} />
      ))}
    </div>

    <div style={{position: "absolute", left: 252, top: 104, width: 196, height: 182, borderRadius: 16, border: `1px solid ${alpha(ORANGE, 0.32)}`, background: "rgba(10,11,14,0.72)"}}>
      <svg width="196" height="182">
        <line x1="98" y1="32" x2={98 - structure * 42} y2={32 + structure * 68} stroke={alpha(ORANGE, 0.7)} strokeWidth="2.5" />
        <line x1="98" y1="32" x2={98 + structure * 42} y2={32 + structure * 68} stroke={alpha(ORANGE, 0.7)} strokeWidth="2.5" />
        <circle cx="98" cy="32" r="10" fill={alpha(ORANGE, 0.2 + structure * 0.6)} />
        <circle cx={56} cy={100} r="10" fill={alpha(CYAN, 0.2 + structure * 0.6)} />
        <circle cx={140} cy={100} r="10" fill={alpha(YELLOW, 0.2 + structure * 0.6)} />
      </svg>
    </div>

    <div style={{position: "absolute", left: 468, top: 104, width: 200, height: 182, borderRadius: 16, border: `1px solid ${alpha(YELLOW, 0.32)}`, background: "rgba(10,11,14,0.72)"}}>
      {["scope", "type", "bind"].map((k, i) => (
        <div key={k} style={{position: "absolute", left: 18, top: 26 + i * 46, width: 164, height: 34, borderRadius: 10, border: `1px solid ${alpha(YELLOW, meaning > i * 0.2 ? 0.62 : 0.14)}`, background: meaning > i * 0.2 ? alpha(YELLOW, 0.1) : "rgba(255,255,255,0.03)"}} />
      ))}
    </div>

    <div style={{position: "absolute", left: 0, right: 0, bottom: 0, height: 126, borderRadius: 14, border: `1px solid ${alpha(RED, 0.34)}`, background: "rgba(9,10,13,0.82)"}}>
      {["load", "mul", "add", "store"].map((card, i) => (
        <div key={card} style={{position: "absolute", left: 16 + i * 124 + machine * 24, top: 24, width: 100, height: 44, borderRadius: 10, border: `1px solid ${alpha(RED, machine > i * 0.18 ? 0.68 : 0.14)}`, background: machine > i * 0.18 ? alpha(RED, 0.14) : "rgba(255,255,255,0.03)"}} />
      ))}
      <div style={{position: "absolute", right: 16, top: 22, width: 78, height: 82, borderRadius: 12, border: `1px solid ${alpha(RED, 0.5)}`, background: alpha(RED, 0.08)}}>
        {Array.from({length: 9}, (_, i) => (
          <div key={i} style={{position: "absolute", width: 10, height: 10, borderRadius: 3, left: 12 + (i % 3) * 18, top: 12 + Math.floor(i / 3) * 18, background: (Math.floor(local * 7) + i) % 3 === 0 ? RED : "rgba(255,255,255,0.12)"}} />
        ))}
      </div>
    </div>
  </div>
);

const BridgeFocus = ({local, color}: {local: number; color: string}) => {
  const p = draw(local, 3, 22);
  return (
    <div style={{position: "absolute", inset: 0}}>
      <IntentArtifact local={local} color={color} style={{position: "absolute", left: 70, top: 118}} />
      <SourceArtifact local={local - 3} color={CYAN} style={{position: "absolute", left: 585, top: 118}} />
      <MachineArtifact local={local - 9} color={RED} style={{position: "absolute", left: 1200, top: 118}} />
      <Beam x1={500} x2={584} y={284} color={color} progress={Math.min(1, p * 1.45)} />
      <Beam x1={1096} x2={1198} y={284} color={RED} progress={Math.max(0, p * 1.45 - 0.45)} />
    </div>
  );
};

const LanguageFocus = ({local, color}: {local: number; color: string}) => {
  const words = ["price", "*", "quantity", "+", "tax"];
  return (
    <div style={{position: "absolute", inset: 0}}>
      <FocusCard color={color} style={{position: "absolute", left: 130, top: 100, width: 680, height: 440}}>
        <div style={{position: "absolute", left: 42, top: 34, fontFamily: FONT_MONO, color, fontSize: 20}}>magnetic pieces</div>
        <div style={{position: "absolute", left: 54, right: 54, top: 120, display: "flex", gap: 16, flexWrap: "wrap"}}>
          {words.map((word, index) => {
            const p = fade(local, 1 + index * 0.6, 2 + index * 0.6);
            return (
              <Magnet key={`${word}-${index}`} label={word} color={[CYAN, ORANGE, GREEN, PINK, YELLOW][index]} style={{transform: `translateY(${(1 - p) * 50}px) rotate(${(1 - p) * (index % 2 === 0 ? -6 : 6)}deg)`, opacity: 0.2 + p * 0.8}} />
            );
          })}
        </div>
        <div style={{position: "absolute", left: 54, right: 54, bottom: 58, height: 86, borderRadius: 18, border: `1px solid ${alpha(color, 0.34)}`, background: "rgba(7,8,10,0.58)"}}>
          <div style={{position: "absolute", left: 26, top: 24, width: `${draw(local, 6, 13) * 86}%`, height: 4, borderRadius: 999, background: `linear-gradient(90deg, ${CYAN}, ${GREEN}, ${PINK})`}} />
          <div style={{position: "absolute", left: 26, bottom: 18, fontFamily: FONT_MONO, color: MUTED, fontSize: 18}}>the pieces must sit in a pattern</div>
        </div>
      </FocusCard>
      <FocusCard color={GREEN} style={{position: "absolute", right: 150, top: 145, width: 560, height: 360}}>
        <div style={{position: "absolute", left: 38, top: 32, fontFamily: FONT_MONO, color: GREEN, fontSize: 20}}>shape tray</div>
        <div style={{position: "absolute", left: 58, top: 112, right: 58, height: 142, borderRadius: 24, border: `1px dashed ${alpha(GREEN, 0.5)}`, background: alpha(GREEN, 0.04)}}>
          {["name", "action", "value"].map((slot, index) => (
            <div key={slot} style={{position: "absolute", left: 38 + index * 142, top: 42, width: 102, height: 58, borderRadius: 14, border: "1px solid rgba(255,255,255,0.12)", display: "grid", placeItems: "center", fontFamily: FONT_MONO, color: fade(local, 7 + index, 8 + index) > 0.5 ? TEXT : MUTED, fontSize: 17}}>
              {slot}
            </div>
          ))}
        </div>
      </FocusCard>
    </div>
  );
};

const Magnet = ({label, color, style}: {label: string; color: string; style?: CSSProperties}) => (
  <div style={{height: 72, minWidth: 112, padding: "0 22px", borderRadius: 16, border: `1px solid ${alpha(color, 0.52)}`, background: `linear-gradient(180deg, ${alpha(color, 0.09)}, rgba(22,23,26,0.92))`, display: "grid", placeItems: "center", fontFamily: FONT_MONO, fontSize: 24, color: TEXT, boxShadow: `0 10px 24px -18px ${alpha(color, 0.4)}`, ...style}}>
    {label}
  </div>
);

const PrecedenceFocus = ({local, color}: {local: number; color: string}) => {
  const lift = draw(local, 4, 12);
  const total = Math.round(interpolate(lift, [0, 1], [20, 14], clamp));
  return (
    <div style={{position: "absolute", inset: 0}}>
      <FocusCard color={color} style={{position: "absolute", left: 170, top: 92, width: 560, height: 500}}>
        <div style={{position: "absolute", left: 42, top: 34, fontFamily: FONT_MONO, color, fontSize: 20}}>checkout belt</div>
        <div style={{position: "absolute", left: 64, right: 64, top: 170, height: 8, borderRadius: 999, background: "rgba(255,255,255,0.12)"}} />
        {[
          ["2", CYAN, 0],
          ["+", PINK, 1],
          ["3", CYAN, 2],
          ["*", ORANGE, 3],
          ["4", CYAN, 4],
        ].map(([label, itemColor, index]) => (
          <Magnet key={label} label={String(label)} color={String(itemColor)} style={{position: "absolute", left: 72 + Number(index) * 82, top: 112 - (Number(index) >= 2 ? lift * 54 : 0), minWidth: 58, width: 58, height: 58, padding: 0}} />
        ))}
        <div style={{position: "absolute", left: 236, top: 210, width: 180, height: 108, borderRadius: 22, border: `1px solid ${alpha(ORANGE, 0.42)}`, background: alpha(ORANGE, 0.05), opacity: 0.2 + lift * 0.8}}>
          <div style={{position: "absolute", inset: 0, display: "grid", placeItems: "center", fontFamily: FONT_MONO, color: ORANGE, fontSize: 28}}>3 * 4</div>
        </div>
      </FocusCard>
      <FocusCard color={GREEN} style={{position: "absolute", right: 200, top: 152, width: 470, height: 380}}>
        <div style={{position: "absolute", left: 40, top: 34, fontFamily: FONT_MONO, color: GREEN, fontSize: 20}}>receipt</div>
        <div style={{position: "absolute", left: 56, right: 56, top: 104, display: "grid", gap: 20, fontFamily: FONT_MONO, fontSize: 28}}>
          <div style={{color: lift > 0.4 ? TEXT : MUTED}}>3 * 4 = 12</div>
          <div style={{color: lift > 0.7 ? TEXT : MUTED}}>2 + 12 =</div>
        </div>
        <div style={{position: "absolute", left: 56, bottom: 54, fontSize: 92, fontWeight: 950, color: GREEN}}>{total}</div>
      </FocusCard>
    </div>
  );
};

const PipelineFocus = ({local}: {local: number; color: string}) => {
  const labels = ["source", "scan", "fit", "check", "plan", "clean", "build", "machine"];
  const visualKinds = ["source", "lexer", "parser", "meaning", "ir", "opt", "codegen", "machine"];
  const stageColors = [CYAN, CYAN, GREEN, YELLOW, PURPLE, GREEN, RED, RED];
  const p = draw(local, 4, 34);
  return (
    <div style={{position: "absolute", inset: 0}}>
      <div style={{position: "absolute", left: 145, right: 145, top: 315, height: 4, background: "rgba(255,255,255,0.1)", borderRadius: 999}}>
        <div style={{height: "100%", width: `${p * 100}%`, background: `linear-gradient(90deg, ${CYAN}, ${GREEN}, ${YELLOW}, ${PURPLE}, ${RED})`, borderRadius: 999}} />
      </div>
      <div style={{position: "absolute", left: 110, right: 110, top: 182, display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 12}}>
        {labels.map((label, index) => {
          const active = p >= index / (labels.length - 1);
          return (
            <div key={label} style={{display: "grid", justifyItems: "center", gap: 18, opacity: active ? 1 : 0.38, transform: `translateY(${active ? 0 : 10}px)`}}>
              <div style={{width: 148, height: 130, borderRadius: 18, border: `1px solid ${active ? alpha(stageColors[index], 0.45) : "rgba(255,255,255,0.1)"}`, background: active ? `linear-gradient(180deg, ${alpha(stageColors[index], 0.06)}, rgba(18,19,21,0.92)), rgba(18,19,21,0.92)` : "rgba(18,19,21,0.72)", display: "grid", placeItems: "center"}}>
                <MiniStageVisual kind={visualKinds[index]} color={stageColors[index]} local={local - index * 1.7} />
              </div>
              <div style={{fontFamily: FONT_MONO, fontSize: 20, color: active ? TEXT : MUTED}}>{label}</div>
            </div>
          );
        })}
      </div>
      <div style={{position: "absolute", left: 260, right: 260, bottom: 105, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 26}}>
        <SmallPanel color={CYAN} title="read it" detail="understand" active={fade(local, 12, 16)} />
        <SmallPanel color={GREEN} title="tidy it" detail="less work" active={fade(local, 18, 22)} />
        <SmallPanel color={RED} title="run it" detail="machine action" active={fade(local, 24, 28)} />
      </div>
    </div>
  );
};

const MiniStageVisual = ({kind, color, local}: {kind: string; color: string; local: number}) => {
  const phase = draw(local, 0, 4);

  if (kind === "source") {
    return (
      <div style={{width: 92, display: "grid", gap: 8}}>
        {[62, 88, 52].map((width, index) => (
          <div key={width} style={{width, height: 8, borderRadius: 999, background: index === 0 ? color : "rgba(255,255,255,0.24)"}} />
        ))}
      </div>
    );
  }

  if (kind === "lexer") {
    return (
      <div style={{display: "flex", gap: 7}}>
        {["id", "=", "n"].map((token, index) => (
          <div key={token} style={{width: 32, height: 34, borderRadius: 8, display: "grid", placeItems: "center", fontFamily: FONT_MONO, fontSize: 12, color, border: `1px solid ${alpha(color, 0.5)}`, background: alpha(color, 0.06), opacity: phase > index / 3 ? 1 : 0.25}}>
            {token}
          </div>
        ))}
      </div>
    );
  }

  if (kind === "parser") {
    return (
      <div style={{position: "relative", width: 92, height: 76}}>
        <svg width="92" height="76" viewBox="0 0 92 76" style={{position: "absolute", inset: 0}}>
          <line x1="46" y1="20" x2={46 + (22 - 46) * phase} y2={20 + (52 - 20) * phase} stroke="rgba(255,255,255,0.32)" strokeWidth="2" />
          <line x1="46" y1="20" x2={46 + (70 - 46) * phase} y2={20 + (52 - 20) * phase} stroke="rgba(255,255,255,0.32)" strokeWidth="2" />
        </svg>
        {[
          {label: "+", x: 46, y: 4, nodeColor: color},
          {label: "id", x: 22, y: 52, nodeColor: CYAN},
          {label: "*", x: 70, y: 52, nodeColor: ORANGE},
        ].map(({label, x, y, nodeColor}) => (
          <div key={label} style={{position: "absolute", left: x - 17, top: y, width: 34, height: 24, borderRadius: 8, display: "grid", placeItems: "center", fontFamily: FONT_MONO, fontSize: 11, color: TEXT, border: `1px solid ${nodeColor}`, background: "rgba(7,8,10,0.8)"}}>
            {label}
          </div>
        ))}
      </div>
    );
  }

  if (kind === "meaning") {
    return (
      <div style={{display: "grid", gap: 8}}>
        {["type", "scope", "ok"].map((item, index) => (
          <div key={item} style={{display: "grid", gridTemplateColumns: "16px 52px", gap: 8, alignItems: "center", fontFamily: FONT_MONO, fontSize: 12, color: TEXT}}>
            <div style={{width: 14, height: 14, borderRadius: 999, background: phase > index / 3 ? color : "rgba(255,255,255,0.12)"}} />
            <div>{item}</div>
          </div>
        ))}
      </div>
    );
  }

  if (kind === "ir" || kind === "codegen") {
    return (
      <div style={{width: 96, display: "grid", gap: 8, fontFamily: FONT_MONO}}>
        {[0, 1, 2].map((line) => (
          <div key={line} style={{height: 12, width: 86 - line * 16, borderRadius: 999, background: phase > line / 3 ? color : "rgba(255,255,255,0.16)"}} />
        ))}
      </div>
    );
  }

  if (kind === "opt") {
    return (
      <div style={{position: "relative", width: 96, height: 62}}>
        <div style={{position: "absolute", left: 6, top: 10, width: 76, height: 10, borderRadius: 999, background: "rgba(255,255,255,0.2)"}} />
        <div style={{position: "absolute", left: 6, top: 30, width: 48 + phase * 24, height: 10, borderRadius: 999, background: color}} />
        <div style={{position: "absolute", left: 56, top: 6, width: 2, height: 48, background: color, transform: "rotate(28deg)"}} />
      </div>
    );
  }

  return (
    <div style={{position: "relative", width: 84, height: 70, borderRadius: 12, border: `1px solid ${alpha(color, 0.52)}`, background: alpha(color, 0.06)}}>
      {Array.from({length: 12}, (_, index) => (
        <div key={index} style={{position: "absolute", width: 7, height: 7, borderRadius: 2, background: (Math.floor(local * 6) + index) % 3 === 0 ? color : "rgba(255,255,255,0.15)", left: 14 + (index % 4) * 16, top: 15 + Math.floor(index / 4) * 16}} />
      ))}
    </div>
  );
};

const LexerFocus = ({local, color}: {local: number; color: string}) => {
  const chars = "total=price*quantity+tax;".split("");
  const scan = draw(local, 1, 10);
  const sort = draw(local, 7, 22);
  const bins = [
    ["names", CYAN, ["total", "price", "tax"]],
    ["marks", PINK, ["=", "+", ";"]],
    ["actions", ORANGE, ["*"]],
  ] as const;

  return (
    <div style={{position: "absolute", inset: 0}}>
      <FocusCard color={color} style={{position: "absolute", left: 120, right: 120, top: 75, height: 220}}>
        <div style={{position: "absolute", left: 38, top: 28, fontFamily: FONT_MONO, color, fontSize: 20}}>scanner pass</div>
        <div style={{position: "absolute", left: 46, right: 46, top: 102, display: "flex", gap: 8, justifyContent: "center"}}>
          {chars.map((char, index) => {
            const p = fade(local, index * 0.13, 0.9 + index * 0.13);
            return (
              <div key={`${char}-${index}`} style={{width: 42, height: 54, borderRadius: 10, display: "grid", placeItems: "center", fontFamily: FONT_MONO, fontSize: 26, background: "rgba(7,8,10,0.72)", border: "1px solid rgba(255,255,255,0.08)", color: p > 0.8 ? TEXT : DIM, opacity: 0.25 + p * 0.75}}>
                {char}
              </div>
            );
          })}
        </div>
        <div
          style={{
            position: "absolute",
            left: `${4 + scan * 88}%`,
            top: 82,
            width: 4,
            height: 96,
            borderRadius: 999,
            background: color,
            boxShadow: `0 0 18px ${alpha(color, 0.28)}`,
          }}
        />
      </FocusCard>
      <div style={{position: "absolute", left: 170, right: 170, top: 375, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 28}}>
        {bins.map(([title, binColor, items], binIndex) => (
          <FocusCard key={title} color={binColor} style={{height: 240}}>
            <div style={{position: "absolute", left: 30, top: 24, fontFamily: FONT_MONO, color: binColor, fontSize: 20}}>{title}</div>
            <div style={{position: "absolute", left: 30, right: 30, top: 82, display: "flex", flexWrap: "wrap", gap: 12}}>
              {items.map((item, index) => {
                const p = fade(sort, binIndex * 0.2 + index * 0.12, binIndex * 0.2 + index * 0.12 + 0.25);
                return <Magnet key={item} label={item} color={binColor} style={{height: 48, minWidth: 78, padding: "0 14px", fontSize: 17, opacity: 0.2 + p * 0.8, transform: `translateY(${(1 - p) * 22}px)`}} />;
              })}
            </div>
          </FocusCard>
        ))}
      </div>
    </div>
  );
};

const LexerEdgeFocus = ({local, color}: {local: number; color: string}) => {
  const clampMark = draw(local, 2, 7);
  const reject = draw(local, 8, 13);
  return (
    <div style={{position: "absolute", inset: 0}}>
      <FocusCard color={color} style={{position: "absolute", left: 210, top: 120, width: 560, height: 410}}>
        <div style={{position: "absolute", left: 38, top: 32, fontFamily: FONT_MONO, color, fontSize: 20}}>two marks become one sign</div>
        <div style={{position: "absolute", left: 136, top: 140, display: "flex", gap: 18, transform: `translateX(${clampMark * 34}px)`}}>
          <Magnet label="=" color={color} style={{width: 84, minWidth: 84, height: 84, padding: 0, fontSize: 42}} />
          <Magnet label="=" color={color} style={{width: 84, minWidth: 84, height: 84, padding: 0, fontSize: 42, transform: `translateX(${-clampMark * 52}px)`}} />
        </div>
        <div style={{position: "absolute", right: 80, top: 158, fontFamily: FONT_MONO, color: TEXT, fontSize: 38, opacity: clampMark}}>same?</div>
      </FocusCard>
      <FocusCard color={RED} style={{position: "absolute", right: 230, top: 150, width: 500, height: 350}}>
        <div style={{position: "absolute", left: 36, top: 30, fontFamily: FONT_MONO, color: RED, fontSize: 20}}>stray mark</div>
        <Magnet label="@" color={RED} style={{position: "absolute", left: 88 + reject * 170, top: 134, width: 94, minWidth: 94, height: 94, padding: 0, fontSize: 48, transform: `rotate(${reject * 22}deg)`}} />
        <div style={{position: "absolute", right: 70, top: 128, width: 130, height: 108, borderRadius: 20, border: `1px dashed ${alpha(RED, 0.55)}`, display: "grid", placeItems: "center", fontFamily: FONT_MONO, color: RED, fontSize: 18, opacity: reject}}>reject bin</div>
      </FocusCard>
    </div>
  );
};

const GrammarBiteFocus = ({local, color}: {local: number; color: string}) => (
  <div style={{position: "absolute", inset: 0}}>
    <ChangelogBite
      local={local}
      color={color}
      label="Clear"
      title="make the rule visible"
      oldLines={[
        {text: "2 + 3 * 4", tone: TEXT},
        {text: "left first?", tone: RED},
        {text: "result drifts", tone: MUTED},
      ]}
      newLines={[
        {text: "3 * 4", tone: ORANGE},
        {text: "then + 2", tone: GREEN},
        {text: "locks", tone: CYAN},
      ]}
    />
  </div>
);

const ParserFocus = ({local, color}: {local: number; color: string}) => {
  const fit = draw(local, 3, 18);
  return (
    <div style={{position: "absolute", inset: 0}}>
      <FocusCard color={CYAN} style={{position: "absolute", left: 120, top: 118, width: 520, height: 390}}>
        <div style={{position: "absolute", left: 38, top: 34, fontFamily: FONT_MONO, color: CYAN, fontSize: 20}}>loose pieces</div>
        {["total", "=", "price", "*", "quantity", "+", "tax"].map((item, index) => (
          <Magnet key={item} label={item} color={[CYAN, PINK, CYAN, ORANGE, GREEN, PINK, YELLOW][index]} style={{position: "absolute", left: 48 + (index % 3) * 142, top: 110 + Math.floor(index / 3) * 92, height: 56, minWidth: 104, padding: "0 16px", fontSize: 17, transform: `translate(${Math.sin(local * 0.4 + index) * 5}px, ${Math.cos(local * 0.35 + index) * 5}px)`}} />
        ))}
      </FocusCard>
      <FocusCard color={color} style={{position: "absolute", right: 160, top: 88, width: 720, height: 500}}>
        <div style={{position: "absolute", left: 42, top: 34, fontFamily: FONT_MONO, color, fontSize: 20}}>puzzle board</div>
        <div style={{position: "absolute", left: 86, right: 86, top: 118, bottom: 78, borderRadius: 28, border: `1px dashed ${alpha(color, 0.48)}`, background: alpha(color, 0.035)}}>
          {[
            ["total", 78, 42, CYAN],
            ["=", 256, 42, PINK],
            ["price", 134, 164, CYAN],
            ["*", 300, 164, ORANGE],
            ["quantity", 404, 164, GREEN],
            ["+", 286, 258, PINK],
            ["tax", 404, 258, YELLOW],
          ].map(([label, x, y, pieceColor], index) => {
            const p = fade(fit, index * 0.08, index * 0.08 + 0.24);
            return <Magnet key={`${label}-${index}`} label={String(label)} color={String(pieceColor)} style={{position: "absolute", left: Number(x), top: Number(y), height: 54, minWidth: String(label).length > 3 ? 112 : 58, padding: "0 14px", fontSize: 17, opacity: 0.1 + p * 0.9, transform: `scale(${0.92 + p * 0.08})`}} />;
          })}
        </div>
      </FocusCard>
    </div>
  );
};

const SemanticFocus = ({local, color}: {local: number; color: string}) => (
  <div style={{position: "absolute", inset: 0}}>
    <FocusCard color={color} style={{position: "absolute", left: 160, top: 92, width: 640, height: 500}}>
      <div style={{position: "absolute", left: 42, top: 34, fontFamily: FONT_MONO, color, fontSize: 20}}>inspector desk</div>
      {[
        ["price", "$12", CYAN],
        ["quantity", "3x", GREEN],
        ["tax", "$2", YELLOW],
      ].map(([name, value, itemColor], index) => {
        const p = fade(local, 2 + index, 3 + index);
        return (
          <div key={name} style={{position: "absolute", left: 58, top: 112 + index * 82, width: 360, height: 58, borderRadius: 14, border: `1px solid ${alpha(itemColor, 0.38)}`, background: "rgba(7,8,10,0.56)", display: "grid", gridTemplateColumns: "1fr 90px 54px", alignItems: "center", padding: "0 18px", fontFamily: FONT_MONO, fontSize: 22, opacity: 0.25 + p * 0.75}}>
            <span style={{color: itemColor}}>{name}</span>
            <span>{value}</span>
            <span style={{color: p > 0.8 ? GREEN : MUTED}}>ok</span>
          </div>
        );
      })}
      <div style={{position: "absolute", right: 58, top: 128, width: 112, height: 112, borderRadius: 999, border: `2px solid ${alpha(GREEN, 0.6)}`, display: "grid", placeItems: "center", fontFamily: FONT_MONO, color: GREEN, fontSize: 26, transform: `scale(${0.8 + fade(local, 7, 8) * 0.2})`, opacity: fade(local, 7, 8)}}>OK</div>
    </FocusCard>
    <FocusCard color={RED} style={{position: "absolute", right: 190, top: 175, width: 560, height: 330}}>
      <div style={{position: "absolute", left: 38, top: 32, fontFamily: FONT_MONO, color: RED, fontSize: 20}}>bad mix</div>
      <div style={{position: "absolute", left: 58, top: 118, display: "flex", gap: 18}}>
        <Magnet label="$12" color={CYAN} />
        <Magnet label="*" color={ORANGE} style={{minWidth: 70}} />
        <Magnet label={'"free"'} color={RED} />
      </div>
      <div style={{position: "absolute", left: 62, bottom: 54, height: 54, padding: "0 22px", borderRadius: 14, background: alpha(RED, 0.1), border: `1px solid ${alpha(RED, 0.44)}`, display: "grid", placeItems: "center", fontFamily: FONT_MONO, color: RED, fontSize: 22, opacity: fade(local, 9, 11)}}>does not make sense</div>
    </FocusCard>
  </div>
);

const IRFocus = ({local, color}: {local: number; color: string}) => {
  return (
    <div style={{position: "absolute", inset: 0}}>
      <ChangelogBite
        local={local}
        color={color}
        label="Plan"
        title="picture becomes work steps"
        oldLines={[
          {text: "picture", tone: GREEN},
          {text: "price  quantity", tone: TEXT},
          {text: "tax  total", tone: MUTED},
        ]}
        newLines={[
          {text: "multiply", tone: PURPLE},
          {text: "add tax", tone: PURPLE},
          {text: "store total", tone: GREEN},
        ]}
      />
    </div>
  );
};

const OptFocus = ({local, color}: {local: number; color: string}) => {
  return (
    <div style={{position: "absolute", inset: 0}}>
      <ChangelogBite
        local={local}
        color={color}
        label="Clean"
        title="same result, less motion"
        oldLines={[
          {text: "empty box", tone: RED},
          {text: "+ 0", tone: RED},
          {text: "unused slip", tone: MUTED},
        ]}
        newLines={[
          {text: "result", tone: GREEN},
          {text: "less motion", tone: GREEN},
          {text: "same tag", tone: YELLOW},
        ]}
      />
    </div>
  );
};

const CodegenFocus = ({local, color}: {local: number; color: string}) => {
  const move = draw(local, 3, 20);
  const cards = ["multiply", "add tax", "store"];
  return (
    <div style={{position: "absolute", inset: 0}}>
      <FocusCard color={PURPLE} style={{position: "absolute", left: 170, top: 130, width: 520, height: 380}}>
        <div style={{position: "absolute", left: 38, top: 32, fontFamily: FONT_MONO, color: PURPLE, fontSize: 20}}>work cards</div>
        <div style={{position: "absolute", left: 58, right: 58, top: 108, display: "grid", gap: 18}}>
          {cards.map((card, index) => (
            <div key={card} style={{height: 62, borderRadius: 14, border: `1px solid ${alpha(PURPLE, 0.36)}`, background: "rgba(7,8,10,0.58)", display: "flex", alignItems: "center", padding: "0 22px", fontFamily: FONT_MONO, color: move > index / cards.length ? TEXT : MUTED, fontSize: 24}}>
              {card}
            </div>
          ))}
        </div>
      </FocusCard>
      <Beam x1={692} x2={1018} y={318} color={color} progress={move} />
      <div style={{position: "absolute", left: 820 + move * 180, top: 284, width: 64, height: 64, borderRadius: 16, border: `1px solid ${alpha(color, 0.48)}`, background: `linear-gradient(180deg, ${alpha(color, 0.1)}, rgba(7,8,10,0.9))`, display: "grid", placeItems: "center", fontFamily: FONT_MONO, color, fontSize: 18, opacity: move > 0 && move < 1 ? 1 : 0.25}}>job</div>
      <MachineArtifact local={local} color={color} style={{position: "absolute", right: 190, top: 130, width: 500, height: 380}} />
    </div>
  );
};

const RecapFocus = ({local}: {local: number; color: string}) => {
  const items = ["characters", "pieces", "fit", "sense", "plan", "clean", "machine"];
  const visualKinds = ["source", "lexer", "parser", "meaning", "ir", "opt", "machine"];
  return (
    <div style={{position: "absolute", inset: 0}}>
      <div style={{position: "absolute", left: 120, right: 120, top: 215, height: 4, borderRadius: 999, background: "rgba(255,255,255,0.08)"}}>
        <div style={{height: "100%", width: `${draw(local, 2, 16) * 100}%`, borderRadius: 999, background: `linear-gradient(90deg, ${CYAN}, ${GREEN}, ${YELLOW}, ${PURPLE}, ${RED})`}} />
      </div>
      <div style={{position: "absolute", left: 110, right: 110, top: 145, display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 14}}>
        {items.map((item, index) => {
          const p = fade(local, 1 + index * 1.2, 2.2 + index * 1.2);
          return (
            <div key={item} style={{height: 250, borderRadius: 18, border: `1px solid ${alpha([CYAN, CYAN, GREEN, YELLOW, PURPLE, GREEN, RED][index], 0.34)}`, background: `linear-gradient(180deg, ${alpha([CYAN, CYAN, GREEN, YELLOW, PURPLE, GREEN, RED][index], 0.045)}, rgba(18,19,21,0.86)), rgba(18,19,21,0.86)`, display: "grid", gridTemplateRows: "1fr 46px", placeItems: "center", fontFamily: FONT_MONO, fontSize: 18, color: TEXT, opacity: 0.22 + p * 0.78, transform: `translateY(${(1 - p) * 18}px)`}}>
              <MiniStageVisual kind={visualKinds[index]} color={[CYAN, CYAN, GREEN, YELLOW, PURPLE, GREEN, RED][index]} local={local - index * 1.2} />
              <div style={{color: p > 0.5 ? TEXT : MUTED}}>{item}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const Board = ({t, activeIndex}: {t: number; activeIndex: number}) => (
  <>
    <ConnectionLayer t={t} />
    <SourcePanel t={t} active={sectionActive(0, t) + sectionActive(1, t) + sectionActive(2, t)} />
    <TranslatorPanel t={t} active={sectionActive(1, t) + sectionActive(2, t)} />
    <PipelinePanel t={t} activeIndex={activeIndex} active={sectionActive(4, t) + sectionActive(11, t)} />
    <LexerPanel t={t} active={sectionActive(5, t)} />
    <ParserPanel t={t} active={sectionActive(6, t)} />
    <SemanticPanel t={t} active={sectionActive(7, t)} />
    <IRPanel t={t} active={sectionActive(8, t)} />
    <OptimizationPanel t={t} active={sectionActive(9, t)} />
    <MachinePanel t={t} active={sectionActive(10, t)} />
  </>
);

const ConnectionLayer = ({t}: {t: number}) => (
    <svg width="2700" height="1800" style={{position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none"}}>
    <TracePath id="source-translate" d="M 830 315 C 920 315 930 315 980 315" color={GREEN} progress={draw(t, 210, 222)} />
    <TracePath id="translate-pipeline" d="M 1660 315 C 1760 315 1750 315 1805 315" color={PURPLE} progress={draw(t, 870, 882)} />
    <TracePath id="pipeline-lexer" d="M 1950 560 C 1680 660 1080 665 875 720" color={CYAN} progress={draw(t, 1080, 1094)} />
    <TracePath id="lexer-parser" d="M 900 840 C 1000 840 990 840 1045 840" color={GREEN} progress={draw(t, 1350, 1364)} />
    <TracePath id="parser-semantic" d="M 1740 840 C 1860 840 1830 840 1875 840" color={YELLOW} progress={draw(t, 1710, 1724)} />
    <TracePath id="semantic-ir" d="M 2190 1210 C 1880 1570 940 1570 835 1548" color={PURPLE} progress={draw(t, 2010, 2022)} />
    <TracePath id="ir-opt" d="M 840 1548 C 940 1548 930 1548 990 1548" color={GREEN} progress={draw(t, 2190, 2202)} />
    <TracePath id="opt-codegen" d="M 1700 1548 C 1800 1548 1790 1548 1850 1548" color={RED} progress={draw(t, 2400, 2412)} />
  </svg>
);

const TracePath = ({id, d, color, progress}: {id: string; d: string; color: string; progress: number}) => (
  <>
    <defs>
      <marker id={id} viewBox="0 0 12 12" refX="12" refY="6" markerWidth="18" markerHeight="18" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
        <path d="M 0 0 L 12 6 L 0 12 z" fill={color} />
      </marker>
    </defs>
    <path d={d} fill="none" stroke="rgba(255,255,255,0.035)" strokeWidth={10} strokeLinecap="round" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - progress} />
    <path d={d} fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - progress} markerEnd={progress > 0.98 ? `url(#${id})` : undefined} />
  </>
);

const Window = ({x, y, w, h, color, label, active, children}: {x: number; y: number; w: number; h: number; color: string; label: string; active: number; children: ReactNode}) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: w,
      height: h,
      borderRadius: 16,
      overflow: "hidden",
      background: "rgba(23,24,26,0.88)",
      backdropFilter: "blur(18px)",
      WebkitBackdropFilter: "blur(18px)",
      border: `1px solid rgba(255,255,255,${0.08 + Math.min(1, active) * 0.04})`,
      boxShadow: `0 26px 70px -28px rgba(0,0,0,0.95), 0 0 ${3 + Math.min(1, active) * 8}px ${alpha(color, 0.08)}`,
    }}
  >
    <NoiseLayer opacity={0.12} />
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        borderRadius: 16,
        boxShadow: "inset 1.5px 1.5px 0 rgba(255,255,255,0.32)",
        maskImage: "linear-gradient(135deg, black 10%, transparent 60%)",
        WebkitMaskImage: "linear-gradient(135deg, black 10%, transparent 60%)",
      }}
    />
    <div style={{position: "absolute", left: 28, top: 24, fontFamily: FONT_MONO, fontSize: 22, fontWeight: 740, color, textShadow: `0 0 6px ${alpha(color, 0.12)}`}}>{label}</div>
    <div style={{position: "absolute", left: 0, right: 0, top: 64, height: 1, background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent)"}} />
    {children}
  </div>
);

const CodeLine = ({children, y, color = TEXT, glow = 0, size = 30}: {children: ReactNode; y: number; color?: string; glow?: number; size?: number}) => (
  <div
    style={{
      position: "absolute",
      left: 34,
      right: 34,
      top: y,
      minHeight: size + 22,
      borderRadius: 14,
      display: "flex",
      alignItems: "center",
      padding: "0 18px",
      fontFamily: FONT_MONO,
      fontSize: size,
      color,
      background: `rgba(255,255,255,${0.025 + glow * 0.04})`,
      border: `1px solid rgba(255,255,255,${0.05 + glow * 0.13})`,
      boxShadow: glow > 0 ? `0 0 ${5 + glow * 8}px ${alpha(color, 0.1)}` : "none",
      whiteSpace: "pre",
    }}
  >
    {children}
  </div>
);

const SourcePanel = ({t, active}: {t: number; active: number}) => {
  const run = pulse(t, 2.2, 1.1) + pulse(t, sections[2].start + 14, 0.8);
  const cpu = Math.max(fade(t, 4.0, 7.0), fade(t, sections[2].start + 10, sections[2].start + 14));
  const bits = Array.from({length: 30}, (_, index) => index);

  return (
    <Window x={80} y={110} w={760} h={420} color={CYAN} label="source.c" active={active}>
      <CodeLine y={116} color={TEXT} glow={active} size={34}>
        <span style={{color: CYAN}}>total</span> = <span style={{color: YELLOW}}>price</span> * <span style={{color: YELLOW}}>quantity</span> + <span style={{color: YELLOW}}>tax</span>;
      </CodeLine>
      <div
        style={{
          position: "absolute",
          left: 34,
          top: 226,
          width: 132,
          height: 58,
          borderRadius: 12,
          display: "grid",
          placeItems: "center",
          background: CYAN,
          color: BG,
          fontSize: 24,
          fontWeight: 950,
          transform: `scale(${1 + run * 0.08})`,
          boxShadow: `0 0 ${14 + run * 34}px ${alpha(CYAN, 0.55)}`,
        }}
      >
        Run
      </div>
      <div style={{position: "absolute", right: 34, top: 205, width: 368, height: 134, borderRadius: 14, border: `1px solid ${alpha(RED, 0.4)}`, background: "rgba(0,0,0,0.22)", opacity: 0.22 + cpu * 0.78}}>
        {bits.map((bit) => {
          const live = ((t * 2 + bit) % 5) > 2.2;
          return (
            <div
              key={bit}
              style={{
                position: "absolute",
                left: 22 + (bit % 10) * 33,
                top: 22 + Math.floor(bit / 10) * 31,
                width: 18,
                height: 18,
                borderRadius: 4,
                background: live ? RED : "rgba(255,255,255,0.1)",
                boxShadow: live ? `0 0 14px ${RED}` : "none",
              }}
            />
          );
        })}
      </div>
    </Window>
  );
};

const TranslatorPanel = ({t, active}: {t: number; active: number}) => {
  const roles = ["read", "shape", "check", "plan", "improve", "emit"];
  const p = draw(t, sections[1].start + 4, sections[1].start + 18);

  return (
    <Window x={980} y={110} w={720} h={420} color={GREEN} label="compiler" active={active}>
      <div style={{position: "absolute", left: 52, top: 114, width: 168, height: 86, borderRadius: 14, border: `1px solid ${alpha(CYAN, 0.5)}`, background: alpha(CYAN, 0.08), display: "grid", placeItems: "center", fontFamily: FONT_MONO, fontSize: 24, color: CYAN}}>source</div>
      <div style={{position: "absolute", right: 52, top: 114, width: 168, height: 86, borderRadius: 14, border: `1px solid ${alpha(RED, 0.5)}`, background: alpha(RED, 0.08), display: "grid", placeItems: "center", fontFamily: FONT_MONO, fontSize: 24, color: RED}}>machine</div>
      <div style={{position: "absolute", left: 242, top: 151, width: 236, height: 8, borderRadius: 999, background: "rgba(255,255,255,0.08)"}}>
        <div style={{height: "100%", width: `${p * 100}%`, borderRadius: 999, background: `linear-gradient(90deg, ${CYAN}, ${GREEN}, ${RED})`}} />
      </div>
      <div style={{position: "absolute", left: 52, right: 52, bottom: 52, display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 10}}>
        {roles.map((role, index) => (
          <Chip key={role} label={role} color={[CYAN, GREEN, YELLOW, PURPLE, ORANGE, RED][index]} active={p >= (index + 1) / roles.length} />
        ))}
      </div>
    </Window>
  );
};

const PipelinePanel = ({t, activeIndex, active}: {t: number; activeIndex: number; active: number}) => {
  const stageLabels = ["source", "lexer", "parser", "meaning", "ir", "opt", "codegen", "machine"];
  const stageColors = [CYAN, CYAN, GREEN, YELLOW, PURPLE, GREEN, RED, RED];
  const stageFromSection = activeIndex < 5 ? Math.min(1, activeIndex > 0 ? 0 : 0) : activeIndex === 11 ? 7 : Math.min(7, activeIndex - 4);
  const rail = activeIndex === 11 ? draw(t, sections[11].start, sections[11].start + 22) : Math.max(draw(t, sections[4].start + 4, sections[4].start + 24), stageFromSection / 7);

  return (
    <Window x={1810} y={110} w={780} h={420} color={PURPLE} label="pipeline" active={active}>
      <div style={{position: "absolute", left: 48, right: 48, top: 178, height: 4, borderRadius: 999, background: "rgba(255,255,255,0.09)"}}>
        <div style={{height: "100%", width: `${rail * 100}%`, borderRadius: 999, background: `linear-gradient(90deg, ${CYAN}, ${GREEN}, ${YELLOW}, ${PURPLE}, ${RED})`}} />
      </div>
      <div style={{position: "absolute", left: 42, right: 42, top: 142, display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 8}}>
        {stageLabels.map((label, index) => {
          const activeStage = rail >= index / 7 || index === stageFromSection;
          return (
            <div key={label} style={{display: "grid", justifyItems: "center", gap: 18}}>
              <div
                style={{
                  width: 62,
                  height: 62,
                  borderRadius: 999,
                  background: activeStage ? stageColors[index] : "rgba(255,255,255,0.08)",
                  boxShadow: activeStage ? `0 0 18px ${alpha(stageColors[index], 0.36)}` : "none",
                  border: `1px solid ${activeStage ? stageColors[index] : "rgba(255,255,255,0.12)"}`,
                  transform: `scale(${activeStage ? 1 : 0.86})`,
                }}
              />
              <div style={{fontFamily: FONT_MONO, fontSize: 17, color: activeStage ? TEXT : MUTED}}>{label}</div>
            </div>
          );
        })}
      </div>
      <div style={{position: "absolute", left: 48, right: 48, bottom: 46, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14}}>
        <SmallPanel color={CYAN} title="front end" detail="understand" />
        <SmallPanel color={GREEN} title="middle" detail="improve" />
        <SmallPanel color={RED} title="back end" detail="target" />
      </div>
    </Window>
  );
};

const LexerPanel = ({t, active}: {t: number; active: number}) => {
  const local = sectionLocal(5, t);
  const tokens = [
    ["IDENT", "total", CYAN],
    ["=", "assign", PINK],
    ["IDENT", "price", CYAN],
    ["*", "mul", ORANGE],
    ["IDENT", "quantity", CYAN],
    ["+", "add", PINK],
    ["IDENT", "tax", CYAN],
    [";", "end", MUTED],
  ] as const;
  const raw = "total=price*quantity+tax;";
  const count = t < sections[5].start ? 0 : Math.min(tokens.length, Math.floor(draw(local, 4, 24) * tokens.length) + 1);

  return (
    <Window x={80} y={650} w={820} h={520} color={CYAN} label="lexer" active={active}>
      <div style={{position: "absolute", left: 40, top: 116, right: 40, display: "flex", gap: 7}}>
        {raw.split("").map((char, index) => (
          <div key={`${char}-${index}`} style={{width: 29, height: 40, borderRadius: 8, display: "grid", placeItems: "center", fontFamily: FONT_MONO, fontSize: 22, background: "rgba(255,255,255,0.055)", color: index / raw.length < draw(local, 0, 10) ? TEXT : DIM}}>
            {char}
          </div>
        ))}
      </div>
      <div style={{position: "absolute", left: 40, right: 40, top: 228, display: "flex", gap: 12, flexWrap: "wrap"}}>
        {tokens.map(([kind, value, color], index) => (
          <TokenCard key={`${kind}-${value}`} kind={kind} value={value} color={color} active={index < count} />
        ))}
      </div>
      <div style={{position: "absolute", left: 40, bottom: 46, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, width: 724}}>
        <SmallPanel color={CYAN} title="word detection" detail="characters -> tokens" />
        <SmallPanel color={PINK} title="not spaces" detail="'==' is one token" />
      </div>
    </Window>
  );
};

const ParserPanel = ({t, active}: {t: number; active: number}) => {
  const local = sectionLocal(6, t);
  const tree = draw(local, 5, 26);

  return (
    <Window x={980} y={650} w={770} h={700} color={GREEN} label="parser" active={active}>
      <CodeLine y={106} color={TEXT} glow={active} size={30}>
        <span style={{color: CYAN}}>total</span> = <span style={{color: YELLOW}}>price</span> * <span style={{color: YELLOW}}>quantity</span> + <span style={{color: YELLOW}}>tax</span>;
      </CodeLine>
      <div style={{position: "absolute", left: 42, top: 204, width: 284}}>
        <SmallPanel color={GREEN} title="2 + (3 * 4)" detail="14" />
        <div style={{height: 12}} />
        <SmallPanel color={RED} title="(2 + 3) * 4" detail="20" dim />
      </div>
      <TreeCanvas progress={tree} />
    </Window>
  );
};

const TreeCanvas = ({progress: progressValue}: {progress: number}) => (
  <div style={{position: "absolute", right: 34, top: 198, width: 392, height: 438, opacity: progressValue}}>
    <TreeLine x1={196} y1={44} x2={92} y2={136} progress={progressValue} />
    <TreeLine x1={196} y1={44} x2={286} y2={136} progress={progressValue} />
    <TreeLine x1={286} y1={180} x2={218} y2={274} progress={progressValue} />
    <TreeLine x1={286} y1={180} x2={348} y2={274} progress={progressValue} />
    <TreeLine x1={218} y1={318} x2={146} y2={400} progress={progressValue} />
    <TreeLine x1={218} y1={318} x2={290} y2={400} progress={progressValue} />
    <TreeNode label="Assign" x={196} y={22} color={GREEN} />
    <TreeNode label="total" x={92} y={116} color={CYAN} />
    <TreeNode label="Add" x={286} y={116} color={GREEN} />
    <TreeNode label="Mul" x={218} y={254} color={ORANGE} />
    <TreeNode label="tax" x={348} y={254} color={CYAN} />
    <TreeNode label="price" x={146} y={380} color={CYAN} />
    <TreeNode label="quantity" x={290} y={380} color={CYAN} />
  </div>
);

const TreeLine = ({x1, y1, x2, y2, progress: progressValue}: {x1: number; y1: number; x2: number; y2: number; progress: number}) => (
  <svg width="392" height="438" style={{position: "absolute", inset: 0, overflow: "visible"}}>
    <line x1={x1} y1={y1} x2={x1 + (x2 - x1) * progressValue} y2={y1 + (y2 - y1) * progressValue} stroke="rgba(255,255,255,0.28)" strokeWidth={3} />
  </svg>
);

const TreeNode = ({label, x, y, color}: {label: string; x: number; y: number; color: string}) => (
  <div style={{position: "absolute", left: x - 58, top: y, width: 116, height: 48, borderRadius: 14, display: "grid", placeItems: "center", fontFamily: FONT_MONO, fontSize: 19, color: TEXT, background: `linear-gradient(180deg, ${alpha(color, 0.13)}, rgba(255,255,255,0) 72%), ${TERMINAL}`, border: `1.5px solid ${color}`, boxShadow: `0 0 12px ${alpha(color, 0.14)}`}}>
    {label}
  </div>
);

const SemanticPanel = ({t, active}: {t: number; active: number}) => {
  const local = sectionLocal(7, t);
  const checks = [
    ["total", "number", GREEN],
    ["price", "number", CYAN],
    ["quantity", "number", CYAN],
    ["tax", "number", YELLOW],
  ] as const;

  return (
    <Window x={1840} y={650} w={760} h={620} color={YELLOW} label="semantic analyzer" active={active}>
      <div style={{position: "absolute", left: 40, top: 108, width: 318}}>
        <div style={{fontFamily: FONT_MONO, fontSize: 18, color: MUTED, marginBottom: 12}}>symbol table</div>
        {checks.map(([name, type, color], index) => (
          <div key={name} style={{display: "grid", gridTemplateColumns: "1fr 1fr", height: 54, alignItems: "center", padding: "0 16px", borderRadius: 12, marginBottom: 9, background: alpha(color, 0.08), border: `1px solid ${alpha(color, 0.34)}`, opacity: 0.25 + fade(local, 2 + index * 1.4, 3 + index * 1.4) * 0.75}}>
            <span style={{fontFamily: FONT_MONO, fontSize: 21, color: TEXT}}>{name}</span>
            <span style={{fontFamily: FONT_MONO, fontSize: 19, color}}>{type}</span>
          </div>
        ))}
      </div>
      <div style={{position: "absolute", right: 40, top: 108, width: 330}}>
        <TypeCheck label="declared" color={GREEN} progress={fade(local, 6, 8)} />
        <TypeCheck label="in scope" color={CYAN} progress={fade(local, 9, 11)} />
        <TypeCheck label="numeric ops" color={YELLOW} progress={fade(local, 12, 14)} />
        <TypeCheck label="assignable" color={GREEN} progress={fade(local, 15, 17)} />
      </div>
      <div style={{position: "absolute", left: 40, right: 40, bottom: 44, height: 110, borderRadius: 14, border: `1px solid ${alpha(RED, 0.42)}`, background: alpha(RED, 0.07), padding: 22, opacity: 0.35 + fade(local, 18, 21) * 0.65}}>
        <div style={{fontFamily: FONT_MONO, fontSize: 24, color: TEXT}}>total = "free" * quantity;</div>
        <div style={{fontSize: 20, color: RED, marginTop: 12, fontWeight: 820}}>valid shape, invalid meaning</div>
      </div>
    </Window>
  );
};

const TypeCheck = ({label, color, progress: progressValue}: {label: string; color: string; progress: number}) => (
  <div style={{height: 74, display: "grid", gridTemplateColumns: "44px 1fr", gap: 14, alignItems: "center", opacity: 0.28 + progressValue * 0.72}}>
    <div style={{width: 34, height: 34, borderRadius: 999, background: progressValue > 0.75 ? color : "rgba(255,255,255,0.08)", boxShadow: progressValue > 0.75 ? `0 0 16px ${alpha(color, 0.35)}` : "none"}} />
    <div style={{fontFamily: FONT_MONO, fontSize: 23, color: TEXT}}>{label}</div>
  </div>
);

const IRPanel = ({t, active}: {t: number; active: number}) => {
  const local = sectionLocal(8, t);
  const irLines = ["t1 = price * quantity", "t2 = t1 + tax", "total = t2"];

  return (
    <Window x={80} y={1410} w={820} h={330} color={PURPLE} label="ast -> ir" active={active}>
      <div style={{position: "absolute", left: 38, top: 106, width: 310, height: 176, borderRadius: 14, border: `1px solid ${alpha(GREEN, 0.42)}`, background: alpha(GREEN, 0.06), padding: 18, fontFamily: FONT_MONO, fontSize: 20, lineHeight: 1.45}}>
        Assign
        <br />
        target: total
        <br />
        value: Add(Mul, tax)
      </div>
      <div style={{position: "absolute", left: 382, top: 182, width: 70, height: 4, borderRadius: 999, background: PURPLE, transform: `scaleX(${draw(local, 2, 6)})`, transformOrigin: "left center"}} />
      <div style={{position: "absolute", right: 38, top: 104, width: 310, display: "grid", gap: 12}}>
        {irLines.map((line, index) => (
          <div key={line} style={{height: 48, borderRadius: 12, border: `1px solid ${alpha(PURPLE, 0.42)}`, background: alpha(PURPLE, 0.07), display: "flex", alignItems: "center", padding: "0 14px", fontFamily: FONT_MONO, fontSize: 19, color: TEXT, opacity: 0.2 + fade(local, 4 + index * 1.6, 5.2 + index * 1.6) * 0.8}}>
            {line}
          </div>
        ))}
      </div>
    </Window>
  );
};

const OptimizationPanel = ({t, active}: {t: number; active: number}) => {
  const local = sectionLocal(9, t);
  const wipe = draw(local, 4, 11);
  const second = draw(local, 15, 22);

  return (
    <Window x={980} y={1410} w={760} h={330} color={GREEN} label="optimizer" active={active}>
      <DiffWipe before={["x = 2 * 3;", "total = t1 + 0;"]} after={["x = 6;", "total = t1;"]} color={GREEN} progress={wipe} x={38} y={102} w={684} h={140} />
      <div style={{position: "absolute", left: 38, right: 38, bottom: 36, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12}}>
        <SmallPanel color={GREEN} title="fold" detail="constants" active={wipe} />
        <SmallPanel color={CYAN} title="simplify" detail="+ 0" active={second} />
        <SmallPanel color={YELLOW} title="preserve" detail="meaning" active={Math.max(wipe, second)} />
      </div>
    </Window>
  );
};

const MachinePanel = ({t, active}: {t: number; active: number}) => {
  const local = sectionLocal(10, t);
  const lines = ["LOAD R1, price", "MUL  R1, quantity", "ADD  R1, tax", "STORE total, R1"];
  const current = Math.min(lines.length, Math.floor(draw(local, 3, 18) * lines.length) + 1);

  return (
    <Window x={1840} y={1410} w={760} h={330} color={RED} label="code generator" active={active}>
      <div style={{position: "absolute", left: 38, top: 104, width: 380, display: "grid", gap: 9}}>
        {lines.map((line, index) => (
          <div key={line} style={{height: 42, borderRadius: 12, display: "flex", alignItems: "center", padding: "0 14px", fontFamily: FONT_MONO, fontSize: 20, color: index < current ? TEXT : DIM, background: index < current ? alpha(RED, 0.08) : "rgba(255,255,255,0.035)", border: `1px solid ${index < current ? alpha(RED, 0.42) : "rgba(255,255,255,0.06)"}`}}>
            {line}
          </div>
        ))}
      </div>
      <div style={{position: "absolute", right: 46, top: 110, width: 220, display: "grid", gap: 18}}>
        <Register label="R1" value={current < 2 ? "price" : current < 3 ? "price*qty" : "total"} color={RED} active={current > 0} />
        <Register label="MEM" value="total" color={CYAN} active={current > 3} />
      </div>
    </Window>
  );
};

const Register = ({label, value, color, active}: {label: string; value: string; color: string; active: boolean}) => (
  <div style={{height: 80, borderRadius: 14, border: `1px solid ${active ? alpha(color, 0.5) : "rgba(255,255,255,0.08)"}`, background: active ? alpha(color, 0.08) : "rgba(255,255,255,0.035)", padding: "12px 16px"}}>
    <div style={{fontFamily: FONT_MONO, fontSize: 17, color}}>{label}</div>
    <div style={{fontFamily: FONT_MONO, fontSize: 23, color: active ? TEXT : MUTED, marginTop: 8}}>{value}</div>
  </div>
);

const DiffWipe = ({before, after, color, progress: progressValue, x, y, w, h}: {before: string[]; after: string[]; color: string; progress: number; x: number; y: number; w: number; h: number}) => (
  <div style={{position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 14, overflow: "hidden", background: "rgba(0,0,0,0.28)", border: "1px solid rgba(255,255,255,0.08)"}}>
    <DiffLayer lines={after} color={color} label="after" />
    <div style={{position: "absolute", inset: 0, clipPath: `inset(0 ${progressValue * 100}% 0 0)`}}>
      <DiffLayer lines={before} color={RED} label="before" />
    </div>
    <div style={{position: "absolute", top: 0, bottom: 0, left: `${progressValue * 100}%`, width: 2, background: color, boxShadow: `0 0 18px ${alpha(color, 0.45)}`}} />
  </div>
);

const DiffLayer = ({lines, color, label}: {lines: string[]; color: string; label: string}) => (
  <div style={{position: "absolute", inset: 0, padding: "18px 22px", background: alpha(color, 0.045)}}>
    <div style={{fontFamily: FONT_MONO, fontSize: 15, color, marginBottom: 12}}>{label}</div>
    {lines.map((line) => (
      <div key={`${label}-${line}`} style={{fontFamily: FONT_MONO, fontSize: 24, lineHeight: 1.35, color: TEXT}}>
        {line}
      </div>
    ))}
  </div>
);

const Chip = ({label, color, active}: {label: string; color: string; active: boolean}) => (
  <div
    style={{
      height: 48,
      borderRadius: 16,
      display: "grid",
      placeItems: "center",
      fontFamily: FONT_MONO,
      fontSize: 18,
      color: active ? color : MUTED,
      background: active ? `linear-gradient(180deg, ${alpha(color, 0.07)}, rgba(22,23,26,0.86)), rgba(22,23,26,0.86)` : "rgba(22,23,26,0.78)",
      border: `1.5px solid ${active ? alpha(color, 0.72) : "rgba(255,255,255,0.1)"}`,
      boxShadow: active ? `0 0 7px ${alpha(color, 0.08)}` : "none",
    }}
  >
    {label}
  </div>
);

const TokenCard = ({kind, value, color, active}: {kind: string; value: string; color: string; active: boolean}) => (
  <div style={{width: 166, height: 82, borderRadius: 14, border: `1.5px solid ${active ? alpha(color, 0.72) : "rgba(255,255,255,0.1)"}`, background: active ? `linear-gradient(180deg, ${alpha(color, 0.07)}, rgba(22,23,26,0.88)), rgba(22,23,26,0.88)` : "rgba(22,23,26,0.62)", opacity: active ? 1 : 0.34, padding: "12px 14px", boxShadow: active ? `0 0 7px ${alpha(color, 0.08)}` : "none"}}>
    <div style={{fontFamily: FONT_MONO, fontSize: 14, color}}>{kind}</div>
    <div style={{fontFamily: FONT_MONO, fontSize: 22, color: TEXT, marginTop: 8}}>{value}</div>
  </div>
);

const SmallPanel = ({color, title, detail, dim = false, active = 1}: {color: string; title: string; detail: string; dim?: boolean; active?: number}) => (
  <div
    style={{
      borderRadius: 14,
      minHeight: 78,
      padding: "14px 16px",
      border: `1px solid ${dim ? "rgba(255,255,255,0.08)" : alpha(color, 0.4)}`,
      background: dim ? "rgba(22,23,26,0.62)" : `linear-gradient(180deg, ${alpha(color, 0.04 + active * 0.03)}, rgba(22,23,26,0.82)), rgba(22,23,26,0.82)`,
      opacity: dim ? 0.52 : 0.38 + active * 0.62,
    }}
  >
    <div style={{fontFamily: FONT_MONO, fontSize: 19, color: dim ? MUTED : color}}>{title}</div>
    <div style={{fontSize: 19, color: TEXT, marginTop: 9, fontWeight: 760}}>{detail}</div>
  </div>
);
