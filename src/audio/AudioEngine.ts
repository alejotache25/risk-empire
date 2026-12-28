import type { World } from "../sim/ecs";
import { index } from "../sim/mapGen";
import { EventBus } from "../core/EventBus";
export const config = {
  master: 0.6,
  music: 0.32,
  sfx: 0.68,
  voices: 0.5,
  mute: false,
  weather: true,
  edge: true,
  ...JSON.parse(localStorage.getItem("bruma-options") || "{}"),
} as {
  master: number;
  music: number;
  sfx: number;
  voices: number;
  mute: boolean;
  weather: boolean;
  edge: boolean;
};
export function persist() {
  localStorage.setItem("bruma-options", JSON.stringify(config));
}
const files = import.meta.glob("/public/assets/audio/*/*.{mp3,wav}", {
  query: "?url",
  import: "default",
  eager: true,
}) as Record<string, string>;
const tone: Record<string, number[]> = {
  ready: [530, 795],
  create: [311, 415],
  denied: [150, 103],
  dead: [123, 73],
  wood: [168],
  pick: [1100],
  bow: [860],
  hit: [340, 940],
  collapse: [99, 75, 50],
  alarm: [330, 440, 330],
  age: [293, 440, 587],
  coin: [920, 1270],
  click: [170],
  order: [225, 194],
};
export const sounds = new EventBus<string>();
const played = new WeakMap<object, number>();
let ctx: AudioContext | undefined,
  beat = 0,
  next = 0;
const buffer = new Map<string, AudioBuffer>();
export function startAudio() {
  if (!ctx) {
    ctx = new AudioContext();
    for (const [name, url] of Object.entries(files)) {
      const key = name.split("/").pop()!.split(".")[0];
      fetch(url)
        .then((r) => r.arrayBuffer())
        .then((a) => ctx!.decodeAudioData(a))
        .then((b) => buffer.set(key, b))
        .catch(() => buffer.delete(key));
    }
  }
  if (ctx.state === "suspended") void ctx.resume();
}
function note(
  freq: number,
  vol: number,
  len: number,
  pan = 0,
  delay = 0,
  kind: OscillatorType = "triangle",
  drop = 1,
) {
  if (!ctx || config.mute || !vol) return;
  const o = ctx.createOscillator(),
    g = ctx.createGain(),
    p = ctx.createStereoPanner(),
    t = ctx.currentTime + delay;
  o.type = kind;
  p.pan.value = Math.min(1, Math.max(-1, pan));
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(freq * drop, t + len);
  g.gain.setValueAtTime(0.00001, t);
  g.gain.linearRampToValueAtTime(vol * config.master, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.00001, t + len);
  o.connect(g).connect(p).connect(ctx.destination);
  o.start(t);
  o.stop(t + len);
}
function file(key: string, vol: number, pan: number) {
  const b = buffer.get(key);
  if (!ctx || !b || config.mute) return 0;
  const source = ctx.createBufferSource(),
    g = ctx.createGain(),
    p = ctx.createStereoPanner();
  p.pan.value = Math.max(-1, Math.min(1, pan));
  source.buffer = b;
  g.gain.value = vol * config.master;
  source.connect(g).connect(p).connect(ctx.destination);
  source.start();
  return b.duration;
}
function effect(k: string, pan = 0) {
  const vol = k === "order" ? config.voices : config.sfx;
  if (file(k, vol, pan)) return;
  tone[k]?.forEach((f, i) =>
    note(
      f * (1 + (beat % 4) * 0.028),
      vol * 0.15,
      k === "age" || k === "alarm" ? 0.58 : 0.17,
      pan,
      i * 0.09,
      k === "hit" ? "sawtooth" : "triangle",
      ["wood", "click", "bow", "collapse"].includes(k) ? 0.18 : 1,
    ),
  );
}
sounds.on((k) => effect(k));
document.addEventListener("pointerdown", (e) => {
  startAudio();
  if ((e.target as Element).closest("button")) effect("click");
});
export function audio(w: World, x: number) {
  if (!ctx) return;
  let count = 0;
  for (const f of w.effects)
    if (played.get(f) !== f.tick) {
      played.set(f, f.tick);
      if (count++ < 5 && w.fog[index(f)] === 2)
        effect(f.sound, (f.x - f.y - x) / 11);
    }
  if (ctx.currentTime < next) return;
  const battle = w.tick - w.alert < 600,
    v = config.music,
    recording = file(battle ? "combat" : "ambient", v, 0);
  next = ctx.currentTime + (recording || (battle ? 0.27 : 0.43));
  if (recording) return;
  const base =
    (1 + w.sides[0].age * 0.035 + w.sides[0].civ * 0.08) *
    [146.83, 130.81, 110, 130.81][Math.floor(beat / 8) % 4];
  note(
    base * [1, 1.5, 2, 2.25, 1.5, 2.4, 2, 1.5][beat % 8],
    v * 0.17,
    1.25,
    -0.26,
  );
  if (beat % 4 === 0) note(base / 2, v * 0.25, 2.8, 0, 0, "sine");
  if (beat % 8 === 3) note(base * 3, v * 0.09, 1.8, 0.4, 0, "sine");
  if (battle && beat % 2 === 0) note(120, v * 0.46, 0.32, 0, 0, "sine", 0.28);
  beat++;
}
