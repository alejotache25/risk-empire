export function Landscape() {
  let seed = 4356;
  const rnd = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  const range = (n: number) => Array.from({ length: n }, (_, i) => i);
  return (
    <svg
      className="scenery"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
    >
      <defs>
        {[
          ["sky", "#132439", "#647e8c", "#ffd19a", "#ed935c"],
          ["water", "#eab475", "#6f7980", "#26394b", "#0c1825"],
          ["mist", "#ebc5a500", "#ffca97aa", "#ecceb100", "#ffe3ad00"],
          ["shade", "#080f19", "#091323ed", "#0c142300", "#11132000"],
        ].map(([id, ...colors]) => (
          <linearGradient
            id={id}
            key={id}
            x2={id === "shade" ? 1 : 0}
            y2={id === "shade" ? 0 : 1}
          >
            {colors.map((color, i) => (
              <stop key={i} offset={i / 3} stopColor={color} />
            ))}
          </linearGradient>
        ))}
        <radialGradient id="halo">
          <stop stopColor="#fff1b6" stopOpacity=".94" />
          <stop offset="1" stopColor="#ffab56" stopOpacity="0" />
        </radialGradient>
        <filter id="grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".62"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
        <pattern
          id="masonry"
          patternUnits="userSpaceOnUse"
          width="22"
          height="10"
        >
          <path
            d="M0 0H22M0 5H22M6 0V5M17 5V10"
            stroke="#050d19"
            opacity=".4"
            strokeWidth=".7"
          />
        </pattern>
        <path
          id="pine"
          d="M0 0L-4 20 -2 19 -8 32 -4 31 -11 47 -6 46 -15 60 15 60 6 46 11 47 4 31 8 32 2 19 4 20Z"
        />
      </defs>
      <rect width="1440" height="600" fill="url(#sky)" />
      <circle cx="947" cy="353" r="410" fill="url(#halo)" />
      <circle cx="947" cy="353" r="119" fill="#fff1c0" />
      {range(155).map((i) => (
        <ellipse
          key={i}
          cx={rnd() * 1440}
          cy={100 + rnd() * 330}
          rx={rnd() * 180}
          ry={rnd() * 4}
          fill="#ffe0ba"
          opacity={rnd() * 0.19}
        />
      ))}
      {range(13).map((i) => (
        <path
          key={i}
          transform={
            "translate(" +
            (722 + rnd() * 175) +
            " " +
            (195 + rnd() * 115) +
            ") scale(" +
            (rnd() + 0.25) +
            ")"
          }
          d="M-9 -4Q-3 -4 0 0Q4 -7 11 -6Q4 -4 0 3Z"
          fill="#273344"
        />
      ))}
      {["#948781", "#696c78", "#49576a", "#34445a"].map((color, j) => {
        const pts = range(151).map((i) => [
          i * 10,
          375 +
            j * 60 +
            Math.sin(i * 0.13 + j) * 58 +
            Math.cos(i * 0.31) * 22 +
            rnd() * 22 -
            100 * Math.max(0, (i - 125) / 25),
        ]);
        return (
          <g key={j}>
            <polygon fill={color} points={pts.join(" ") + " 1500,800 0,800"} />
            {pts.map(([x, y], i) => (
              <path
                key={i}
                fill="#ffdbac"
                opacity=".14"
                d={"M" + x + " " + y + "l-50 90 60 -70Z"}
              />
            ))}
            <rect
              y={365 + j * 60}
              width="1440"
              height="245"
              fill="url(#mist)"
            />
          </g>
        );
      })}
      <rect y="603" width="1440" height="300" fill="url(#water)" />
      {range(620).map((i) => (
        <rect
          key={i}
          x={rnd() * 1440}
          y={605 + rnd() * 246}
          width={3 + rnd() * 90}
          height={rnd() * 2}
          fill="#ffe7ac"
          opacity={rnd() * 0.55}
        />
      ))}
      <path
        fill="#202c3d"
        d="M1440 395L1310 497 1160 476 1060 485 981 525 947 602 911 613 866 678 1120 706 1440 780Z"
      />
      {range(95).map((i) => {
        const x = 970 + rnd() * 450,
          y = 475 + rnd() * 65;
        return (
          <path
            key={i}
            d={"M" + x + " " + y + "l-58 142 47 -58 26 -74Z"}
            fill={["#344052", "#4e4950", "#192735", "#263548"][i % 4]}
          />
        );
      })}
      {[
        [1130, 310, 204, 75],
        [1195, 283, 225, 51],
        [1093, 230, 245, 56],
        [1156, 182, 297, 60],
        [1231, 349, 149, 59],
        [1052, 335, 159, 48],
        [1130, 340, 173, 92],
        [1016, 409, 103, 45],
        [1280, 400, 132, 54],
      ].map(([x, y, h, b], i) => (
        <g key={i} transform={"translate(" + x + " " + y + ")"}>
          <path d={"M0 0v" + -b * 1.7} stroke="#27202a" strokeWidth="2" />
          <path
            d={"M0 " + -b * 1.7 + "q-25 -10 -57 8l15 3 -10 9q27 -10 52 -2"}
            fill="#ac3f2a"
            className="pennant"
          />
          <rect x={-b / 2} width={b} height={h} fill="#293141" />
          <rect x={-b / 2} width={b * 0.32} height={h} fill="#9a7061" />
          <rect x={-b / 2} width={b} height={h} fill="url(#masonry)" />
          <path
            d={"M" + -b * 0.65 + " 0L0 " + -b * 1.26 + " " + b * 0.65 + " 0Z"}
            fill="#1b2537"
          />
          <path
            d={"M" + -b * 0.65 + " 0L0 " + -b * 1.26 + " " + -b * 0.23 + " 0Z"}
            fill="#884639"
          />
          {range(12).map((j) => (
            <path
              key={j}
              d={"M0 " + -b * 1.26 + "L" + b * (j - 6) * 0.1 + " 0"}
              stroke="#f6b974"
              strokeOpacity=".18"
              strokeWidth=".8"
            />
          ))}
          {range(Math.floor(h / 39)).map((j) => (
            <g key={j} transform={"translate(0 " + j * 39 + ")"}>
              <rect x={-b * 0.56} width={b * 1.12} height="5" fill="#172233" />
              {[-0.33, 0, 0.25].map((k) => (
                <rect
                  key={k}
                  x={b * k}
                  y="14"
                  width="5"
                  height="13"
                  rx="2"
                  fill={rnd() < 0.38 ? "#ffcb74" : "#0d1928"}
                />
              ))}
            </g>
          ))}
        </g>
      ))}
      <g fill="#263041">
        {range(45).map((i) => (
          <g
            key={i}
            transform={
              "translate(" +
              (976 + i * 8) +
              " " +
              (492 + Math.sin(i * 0.16) * 16) +
              ")"
            }
          >
            <rect width="9" height="34" />
            <rect width="6" y="-8" height="9" />
            <rect
              width="2"
              x="3"
              y="9"
              height="8"
              fill={i % 4 ? "#111522" : "#efae52"}
            />
          </g>
        ))}
      </g>
      {range(3).map((j) => (
        <g key={j} fill={["#1b3040", "#101f2e", "#091422"][j]}>
          {range(175).map((i) => {
            const x = rnd() * 1550,
              y = 670 + j * 116 - (x - 840) ** 2 * 0.00052 - rnd() * 100;
            return (
              <use
                key={i}
                href="#pine"
                transform={
                  "translate(" +
                  x +
                  " " +
                  y +
                  ") scale(" +
                  (1 + rnd() * 2 + j) +
                  ")"
                }
              />
            );
          })}
        </g>
      ))}
      <rect width="1440" height="900" fill="url(#shade)" />
      <rect width="100%" height="100%" filter="url(#grain)" opacity=".065" />
    </svg>
  );
}
