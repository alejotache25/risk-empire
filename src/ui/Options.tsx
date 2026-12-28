import { useState } from "react";
import { config, persist } from "../audio/AudioEngine";
export function Options() {
  const [, set] = useState(0);
  function change() {
    persist();
    set((n) => n + 1);
  }
  return (
    <>
      <h2>Opciones</h2>
      {(["master", "music", "sfx", "voices"] as const).map((k, i) => (
        <label key={k}>
          {["Maestro", "Música", "Efectos", "Voces"][i]}{" "}
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={config[k]}
            onChange={(e) => {
              config[k] = +e.target.value;
              change();
            }}
          />
        </label>
      ))}
      {(["mute", "weather", "edge"] as const).map((k, i) => (
        <label key={k}>
          {["Silencio", "Atmósfera", "Desplazar en los bordes"][i]}
          <input
            type="checkbox"
            checked={config[k]}
            onChange={(e) => {
              config[k] = e.target.checked;
              change();
            }}
          />
        </label>
      ))}
    </>
  );
}
