export const TICK_RATE = 20,
  FIXED_DT = 1 / TICK_RATE;
export class GameLoop {
  acc = 0;
  advance(delta: number, speed: number, run: () => void) {
    this.acc += Math.max(0, Math.min(delta, 0.05)) * speed;
    while (this.acc + 1e-10 >= FIXED_DT) {
      run();
      this.acc -= FIXED_DT;
    }
    return this.acc / FIXED_DT;
  }
}
