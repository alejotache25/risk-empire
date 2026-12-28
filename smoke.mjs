import { chromium } from "@playwright/test";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  p.setDefaultTimeout(5500);
  p.on("pageerror", (e) => {
    console.log("ERROR", e.message);
    process.exitCode = 1;
  });
  p.on("console", (m) => {
    if (m.type() === "error") {
      console.log(m.text());
      process.exitCode = 1;
    }
  });
  await p.goto("http://127.0.0.1:5173/");
  const click = (s) => p.getByText(s, { exact: true }).first().click();
  await p.waitForSelector("h1");
  await p.screenshot({ path: "menu.png" });
  await click("Conquista");
  await click("Reunir el consejo");
  await click("Iniciar campaña");
  const state = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("bruma-campaign-v1")));
  const g = await state(),
    lands = await p.evaluate(
      async () => (await import("/src/data/mapData.ts")).lands,
    );
  const a = lands.find(
    (l) =>
      g.zones[l.id].owner === 0 && l.links.some((j) => g.zones[j].owner !== 0),
  );
  const b = a.links.find((j) => g.zones[j].owner !== 0);
  for (let i = 0; i <= g.reserve; i++) await click(a.name);
  await click(lands[b].name);
  await p.screenshot({ path: "board.png" });
  await click("Batalla táctica");
  await p.waitForTimeout(800);
  await p.screenshot({ path: "battle.png" });
  await p.keyboard.press("p");
  await p.waitForTimeout(350);
  await p.keyboard.press("p");
  await p.keyboard.press("Period");
  await p.waitForTimeout(250);
  await p
    .locator(".field")
    .click({ button: "right", position: { x: 520, y: 180 } });
  await click("Menú");
  await click("Retirada");
  await click("Continuar");
  await click("Terminar turno");
  await p.reload();
  await click("Cargar partida");
  await p.getByText(/Continuar/).click();
  await p.waitForSelector(".atlas");
  console.log("Smoke OK");
} finally {
  await browser.close();
}
