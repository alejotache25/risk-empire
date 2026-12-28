import { type World } from "../engine/rts/ecs";
import { index } from "../engine/rts/mapGen";
let ctx: AudioContext | undefined;
export function enable() {
  ctx ??= new AudioContext();
  void ctx.resume();
}
const tones: Record<string, number[]> = {
  hit: [145],
  wood: [210],
  pick: [780],
  coin: [900, 1300],
  collapse: [90, 60, 40],
  bow: [440],
  age: [330, 495, 660, 825],
  alarm: [392, 523],
};
const played = new WeakSet<object>();
export function audio(w: World, x: number, mute: boolean) {
  if (!ctx) return;
  let voices = 0;
  for (const f of w.effects) {
    if (played.has(f)) continue;
    played.add(f);
    if (mute || w.fog[index(f)] !== 2 || voices++ > 4) continue;
    const notes = tones[f.sound];
    if (!notes) continue;
    for (const [i, hz] of notes.entries()) {
      const t = ctx.currentTime + i * 0.105,
        o = ctx.createOscillator(),
        g = ctx.createGain(),
        p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, (f.x - x) / 10));
      o.type = notes.length > 1 ? "triangle" : "sawtooth";
      o.frequency.setValueAtTime(hz, t);
      o.frequency.exponentialRampToValueAtTime(
        notes.length > 1 ? hz : hz * 0.25,
        t + 0.12,
      );
      g.gain.setValueAtTime(0.034, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g).connect(p).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.17);
    }
  }
}
