import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  p.setDefaultTimeout(12000);
  p.on("pageerror", (e) => {
    console.error(e);
    process.exitCode = 1;
  });
  await p.goto(pathToFileURL("dist/Reinos-de-Ceniza.html").href);
  const click = (s) => p.getByText(s, { exact: true }).first().click();
  await click("Campaña");
  await p.screenshot({ path: "mission.png" });
  await click("Iniciar misión");
  await p.waitForSelector(".field");
  await p.waitForTimeout(1100);
  console.log(await p.locator(".mission").innerText());
  await click("Menú");
  await click("Retirada");
  await click("Continuar");
  await click("Repeticiones");
  await p.locator(".menuList button").first().click();
  await p.waitForSelector(".results");
  await click("Continuar");
  console.log("Repetición OK");
  await click("Editor de mapas");
  await p.locator(".journey img").click();
  await click("Deshacer · 1");
  await p.locator(".journey img").click();
  await click("Jugar escenario");
  await p.waitForSelector(".field");
  await click("Menú");
  await click("Retirada");
  await click("Continuar");
  console.log("Editor OK");
  await click("Tutorial");
  for (let i = 0; i < 12 && !(await p.locator(".results").count()); i++) {
    await click("Saltar");
    await p.waitForTimeout(1150);
  }
  await p.waitForSelector(".results");
  console.log(await p.locator(".results h2").innerText());
} finally {
  await browser.close();
}
