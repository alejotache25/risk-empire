import { lands } from "../../data/mapData";
const edges = [
  [0, -52],
  [44, -26],
  [44, 26],
  [0, 52],
  [-44, 26],
  [-44, -26],
];
export const borders = lands.map(({ x, y }) => {
  const pts = edges.flatMap(([a, b], i) =>
    Array.from({ length: 10 }, (_, j) => {
      const [c, d] = edges[(i + 1) % 6],
        u = a + ((c - a) * j) / 10,
        v = b + ((d - b) * j) / 10;
      const X = x + u,
        Y = y + v;
      return [
        u +
          7 * Math.cos(X * 0.048 + Y * 0.034) +
          3.4 * Math.cos(Y * 0.28 + X * 0.61),
        v +
          6 * Math.sin(X * 0.039 + Y * 0.056) +
          3 * Math.sin(Y * 0.84 + X * 0.7),
      ];
    }),
  );
  return "M" + pts.join("L") + "Z";
});
export function Atlas() {
  return (
    <>
      <defs>
        <pattern
          id="hills"
          width="69"
          height="54"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M0 33L11 15L16 22L24 9L40 33 M17 29L24 12L29 24 M40 51l5 -14 5 14m-1 0 6 -19 6 19"
            fill="none"
            stroke="#140f0b"
            opacity=".31"
          />
          <path
            d="M13 31L24 9 20 23Z M50 51l5 -19 -2 16Z"
            fill="#fff4b5"
            opacity=".4"
          />
        </pattern>
        <linearGradient id="vellum" x1="0" y1="0" x2=".28" y2="1">
          <stop stopColor="#ffe5a7" />
          <stop offset=".48" stopColor="#dfbe81" />
          <stop offset="1" stopColor="#966538" />
        </linearGradient>
      </defs>
      <g
        opacity=".65"
        transform="translate(1075 455)"
        stroke="#d6af68"
        fill="none"
      >
        <circle r="49" />
        <circle r="54" />
        <circle r="32" />
        {Array.from({ length: 16 }, (_, i) => (
          <g key={i} transform={"rotate(" + i * 22.5 + ")"}>
            <path d="M0 -49V-43" />
            {i % 2 === 0 && (
              <>
                <path d={"M-7 -9L0 " + (i % 4 ? -40 : -67) + " 7 -9Z"} />
                <path
                  fill="#be9858"
                  d={"M0 -9L0 " + (i % 4 ? -40 : -67) + " 7 -9Z"}
                />
              </>
            )}
          </g>
        ))}
        <text textAnchor="middle" y="-75">
          N
        </text>
      </g>
      {lands.map(({ id, x, y }) => (
        <path
          key={id}
          transform={"translate(" + x + " " + y + ")"}
          d={borders[id]}
          stroke="#e0cb9f44"
          strokeWidth={10}
          fill="url(#vellum)"
        />
      ))}
    </>
  );
}
