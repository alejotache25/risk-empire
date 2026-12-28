import { useEffect, useRef } from "react";
import { world, spawn, order } from "../sim/ecs";
import { step } from "../sim/simulation";
import { render, View } from "../render/rtsRenderer";
import { point, index, dist } from "../sim/mapGen";
import { rng } from "../core/RNG";
export function Village() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current!,
      w = world(562, 0),
      c = new View(w),
      random = rng(2984);
    w.nodes.clear();
    w.grid.fill(0);
    w.height.fill(0);
    w.terrain.fill(0);
    w.relics = [];
    w.animals = [];
    for (let i = 0; i < 3136; i++) {
      const p = point(i),
        d = dist(p, { x: 28, y: 27 });
      if (d > 9 && random() < 0.58) {
        w.nodes.set(i, { kind: 1, amount: 100 });
        w.grid[i] = 3;
      }
    }
    w.sides[0].age = 2;
    for (const [type, x, y] of [
      ["Ciudad", 28, 26],
      ["Molino", 31, 32],
      ["Torre", 24, 29],
      ["Cuartel", 23, 23],
      ["Casa", 27, 21],
      ["Casa", 31, 22],
      ["Casa", 33, 26],
      ["Granja", 28, 33],
      ["Granja", 32, 35],
      ["Torre", 36, 28],
      ["Casa", 26, 30],
      ["Faro eterno", 24, 19],
      ["Casa", 20, 27],
      ["Casa", 34, 30],
    ] as const)
      spawn(w, type, 0, y * 56 + x);
    for (let i = 0; i < 14; i++) {
      const x = 23 + (i % 10),
        y = i < 8 ? 29 : 24,
        u = spawn(w, i % 4 ? "Aldeano" : "Guardia", 0, index({ x, y }));
      u.patrol = index(u);
      order(u, "PATROL", index({ x: 35 - (i % 8), y: 30 + (i % 3) }));
    }
    let frame = 0,
      last = 0;
    function loop(now: number) {
      frame = requestAnimationFrame(loop);
      if (now - last < 39) return;
      last = now;
      c.width = el.clientWidth;
      c.height = el.clientHeight;
      c.zoom = Math.min(1.65, Math.max(1, c.width / 1120));
      c.x = 100 - (c.width * 0.2) / c.zoom + Math.sin(now / 17000) * 62;
      c.y = 1315 + Math.sin(now / 14000) * 28;
      for (let i = 0; i < 2; i++) step(w);
      w.fog.fill(2);
      render(el, w, c, 1);
    }
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <>
      <canvas ref={ref} className="village" />
      <div className="dusk" />
      <div className="embers">
        {Array.from({ length: 55 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 53) % 100) + "%",
              animationDuration: 6 + (i % 10) + "s",
              animationDelay: -i * 0.76 + "s",
            }}
          />
        ))}
      </div>
    </>
  );
}
