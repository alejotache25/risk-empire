import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(12000);
  p.on("pageerror", (e) => {
    console.error(e);
    process.exitCode = 1;
  });
  p.on("console", (m) => {
    if (m.type() === "error") {
      console.log(m.text());
      process.exitCode = 1;
    }
  });
  await p.goto(
    process.argv.includes("--offline")
      ? pathToFileURL("dist/Reinos-de-Ceniza.html").href
      : "http://127.0.0.1:5173/",
  );
  const click = (s) => p.getByText(s, { exact: true }).first().click();
  await click("Escaramuza");
  await click("Iniciar escaramuza");
  await p.waitForSelector(".field");
  await p.waitForTimeout(2000);
  await p.screenshot({ path: "skirmish.png" });
  await p.keyboard.press("Period");
  await p.waitForTimeout(500);
  await p.screenshot({ path: "worker.png" });
  await p.locator('button[title^="Casa ·"]').click();
  await p.locator(".field").click({ position: { x: 1115, y: 478 } });
  await p.waitForTimeout(450);
  await p.keyboard.press("F9");
  await p.waitForTimeout(1200);
  await p.screenshot({ path: "debug.png" });
  await p.keyboard.press("F9");
  await click("Menú");
  await click("Guardar y salir");
  const restored = await p.evaluate(
    () => JSON.parse(localStorage.getItem("aravon-tactical-v3")).w,
  );
  if (
    !restored.units.some((e) => !e.owner && e.type === "Casa" && e.progress < 1)
  )
    throw Error("Obra no guardada");
  await click("Cargar partida");
  await click("Continuar batalla");
  await p.waitForSelector(".field");
  await p.locator('[title="Árbol tecnológico"]').click();
  await p.waitForSelector(".branches");
  await p.keyboard.press("Escape");
  await click("Menú");
  await click("Retirada");
  await click("Reintentar");
  await p.waitForSelector(".field");
  console.log("Escaramuza OK");
} finally {
  await b.close();
}
