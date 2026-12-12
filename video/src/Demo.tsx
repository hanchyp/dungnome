// The demo video: one Sequence per scene from timeline.json (built by
// scripts/timeline.mjs). Clip scenes play cut pieces of the Playwright
// recordings; the title, diagram and closing scenes are drawn here.

import { loadFont } from "@remotion/google-fonts/PressStart2P";
import type { CSSProperties, ReactNode } from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  interpolate,
  OffthreadVideo,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import timeline from "./timeline.json";

const { fontFamily: pixel } = loadFont();

const C = {
  night: "#1a1c2c",
  navy: "#29366f",
  stone: "#333c57",
  slate: "#566c86",
  mist: "#94b0c2",
  bone: "#f4f4f4",
  gold: "#ffcd75",
  ember: "#ef7d57",
  moss: "#38b764",
  sky: "#41a6f6",
};

type Piece = { src: string; from: number; to: number; rate: number; at: number };
type Scene = (typeof timeline.scenes)[number];

const FADE = 8;

/** Fades a scene in and out so cuts between scenes are soft. */
function Fade({ duration, children }: { duration: number; children: ReactNode }) {
  const f = useCurrentFrame();
  const opacity = interpolate(f, [0, FADE, duration - FADE, duration], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>;
}

function Caption({ text }: { text: string }) {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const x = spring({ frame: f - 6, fps, config: { damping: 18 } });
  const out = interpolate(f, [4 * fps, 4 * fps + 12], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div
      style={{
        position: "absolute",
        left: 48,
        bottom: 56,
        transform: `translateX(${(1 - x) * -60}px)`,
        opacity: x * out,
        fontFamily: pixel,
        fontSize: 26,
        color: C.gold,
        background: "rgba(26,28,44,0.88)",
        border: `4px solid ${C.gold}`,
        padding: "16px 22px",
        boxShadow: `6px 6px 0 ${C.night}`,
      }}
    >
      {text}
    </div>
  );
}

function Clips({ pieces }: { pieces: Piece[] }) {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: C.night }}>
      {pieces.map((p, i) => {
        const len = Math.round(((p.to - p.from) / p.rate) * fps);
        // The last piece holds its final frame if the narration runs longer.
        const hold = i === pieces.length - 1 ? 600 : 0;
        return (
          <Sequence key={i} from={p.at} durationInFrames={len + hold} layout="none">
            <AbsoluteFill>
              <OffthreadVideo
                src={staticFile(p.src)}
                startFrom={Math.round(p.from * fps)}
                endAt={Math.round(p.to * fps)}
                playbackRate={p.rate}
                muted
                style={{ width: "100%", height: "100%" }}
              />
            </AbsoluteFill>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
}

const nightSky: CSSProperties = {
  background: `linear-gradient(180deg, ${C.night} 0%, ${C.navy} 100%)`,
  alignItems: "center",
  justifyContent: "center",
};

/** Deterministic pixel stars for the night-sky cards. */
function Stars() {
  const f = useCurrentFrame();
  const stars = Array.from({ length: 70 }, (_, i) => ({
    x: (i * 733) % 1920,
    y: (i * 397) % 1080,
    s: i % 3 === 0 ? 6 : 4,
    c: i % 5 === 0 ? C.gold : C.mist,
    p: i * 0.7,
  }));
  return (
    <AbsoluteFill>
      {stars.map((st, i) => (
        <div key={i} style={{ position: "absolute", left: st.x, top: st.y, width: st.s, height: st.s, background: st.c, opacity: 0.35 + 0.35 * Math.sin(f / 12 + st.p) }} />
      ))}
    </AbsoluteFill>
  );
}

function Title() {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const drop = spring({ frame: f - 4, fps, config: { damping: 11, mass: 0.8 } });
  const tag = interpolate(f, [28, 44], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={nightSky}>
      <Stars />
      <Img
        src={staticFile("logo-full.png")}
        style={{ width: 1100, imageRendering: "pixelated", transform: `translateY(${(1 - drop) * -260}px)`, opacity: Math.min(1, drop * 1.4) }}
      />
      <div style={{ marginTop: 48, fontFamily: pixel, fontSize: 34, color: C.gold, opacity: tag, letterSpacing: 2 }}>
        Every floor is a realm you deploy
      </div>
    </AbsoluteFill>
  );
}

function Placeholder({ text }: { text: string }) {
  return (
    <AbsoluteFill style={nightSky}>
      <div style={{ fontFamily: pixel, fontSize: 36, color: C.mist }}>{text}</div>
      <div style={{ marginTop: 24, fontFamily: pixel, fontSize: 18, color: C.slate }}>footage pending</div>
    </AbsoluteFill>
  );
}

function Box({ x, y, w, h, title, sub, color, delay }: { x: number; y: number; w: number; h: number; title: string; sub: string; color: string; delay: number }) {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - delay, fps, config: { damping: 14 } });
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: h,
        transform: `scale(${0.6 + 0.4 * s})`,
        opacity: s,
        background: C.night,
        border: `6px solid ${color}`,
        boxShadow: `8px 8px 0 ${C.stone}`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 16,
      }}
    >
      <div style={{ fontFamily: pixel, fontSize: 26, color }}>{title}</div>
      <div style={{ fontFamily: "monospace", fontSize: 22, color: C.mist }}>{sub}</div>
    </div>
  );
}

function Diagram() {
  const f = useCurrentFrame();
  const packs = ["f1", "f2", "f3", "f4", "p2", "f5", "f6", "f7", "p3"];
  const line = (delay: number) => interpolate(f, [delay, delay + 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: C.night }}>
      <div style={{ position: "absolute", top: 70, width: "100%", textAlign: "center", fontFamily: pixel, fontSize: 34, color: C.gold }}>How it's built</div>
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        {packs.map((p, i) => {
          const x = 180 + i * 180 + 70;
          return <line key={p} x1={x} y1={300} x2={960} y2={300 + 160 * line(30 + i * 4)} stroke={C.slate} strokeWidth={4} strokeDasharray="10 8" />;
        })}
        <line x1={960} y1={640} x2={960} y2={640 + 120 * line(80)} stroke={C.slate} strokeWidth={4} strokeDasharray="10 8" />
      </svg>
      {packs.map((p, i) => (
        <Box key={p} x={180 + i * 180} y={180} w={140} h={120} title={p.toUpperCase()} sub="pack" color={p.startsWith("p") ? C.ember : C.sky} delay={24 + i * 4} />
      ))}
      <Box x={660} y={460} w={600} h={180} title="dungnome/v2" sub="heroes · XP · tower" color={C.gold} delay={6} />
      <Box x={710} y={760} w={500} h={150} title="certs" sub="soulbound GRC721" color={C.moss} delay={76} />
      <div style={{ position: "absolute", bottom: 60, width: "100%", textAlign: "center", fontFamily: "monospace", fontSize: 26, color: C.mist, opacity: line(110) }}>
        Each floor is its own realm and registers itself with the core.
      </div>
    </AbsoluteFill>
  );
}

function Close() {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - 4, fps, config: { damping: 14 } });
  const rows = [
    ["Play", "dungnome (web game)"],
    ["Code", "github.com/hanchyp/dungnome"],
    ["Realm", "gno.land/r/g1cm582…a9e5zd/dungnome/v2"],
  ];
  return (
    <AbsoluteFill style={nightSky}>
      <Stars />
      <Img src={staticFile("logo-full.png")} style={{ width: 900, imageRendering: "pixelated", transform: `scale(${0.85 + 0.15 * s})`, opacity: s }} />
      <div style={{ marginTop: 40, fontFamily: pixel, fontSize: 30, color: C.gold }}>Learn Gno by building it.</div>
      <div style={{ marginTop: 50, display: "grid", gridTemplateColumns: "auto auto", gap: "14px 28px" }}>
        {rows.map(([k, v], i) => (
          <div key={k} style={{ display: "contents", opacity: interpolate(f, [16 + i * 6, 26 + i * 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
            <div style={{ fontFamily: pixel, fontSize: 20, color: C.slate, textAlign: "right" }}>{k}</div>
            <div style={{ fontFamily: "monospace", fontSize: 26, color: C.bone }}>{v}</div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
}

function SceneView({ scene }: { scene: Scene }) {
  let body: ReactNode;
  if (scene.kind === "title") body = <Title />;
  else if (scene.kind === "diagram") body = <Diagram />;
  else if (scene.kind === "close") body = <Close />;
  else if (scene.kind === "clips") body = <Clips pieces={scene.pieces} />;
  else body = <Placeholder text={scene.caption ?? scene.id} />;
  return (
    <Fade duration={scene.duration}>
      {body}
      {scene.caption && scene.kind === "clips" && <Caption text={scene.caption} />}
    </Fade>
  );
}

// Per-sound gain so every effect sits about 10 dB under the narration.
// Measured: narration ~-23 dB active; the raw effects range from -6 to -29 dB.
const SFX_GAIN: Record<string, number> = {
  certificate: 0.65, coin: 1, correct: 0.13, deploy: 0.073, "floor-cleared": 0.078,
  footsteps: 0.5, "gate-open": 0.088, "level-up": 0.076, "lich-fade": 0.14, owl: 0.047,
  "trial-fail": 0.1, "ui-click": 0.12, whoosh: 0.11, wrong: 0.09,
};
const sfxGain = (src: string) => SFX_GAIN[src.replace(/^.*\/(sfx-)?/, "").replace(/\.mp3$/, "")] ?? 0.1;

export const Demo = () => {
  const { durationInFrames, fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: C.night }}>
      <Audio
        src={staticFile("audio/theme.mp3")}
        volume={(f) =>
          0.1 * interpolate(f, [0, fps, durationInFrames - 2 * fps, durationInFrames], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
        }
      />
      {timeline.scenes.map((s) => (
        <Sequence key={s.id} from={s.start} durationInFrames={s.duration}>
          <SceneView scene={s} />
          <Sequence from={s.voAt} layout="none">
            <Audio src={staticFile(s.vo)} />
          </Sequence>
          {s.sfx.map((x, i) => (
            <Sequence key={i} from={x.at} layout="none">
              <Audio src={staticFile(x.src)} volume={sfxGain(x.src)} />
            </Sequence>
          ))}
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
