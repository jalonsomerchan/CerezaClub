import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import sharp from "sharp";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({ hasTouch: true });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.stack?.slice(0, 320));
  });
  p.on("console", (e) => {
    if (e.type() === "error") console.log(e.text().slice(0, 200));
  });
  p.setDefaultTimeout(5000);
  const snap = async (n) => {
    await p.waitForTimeout(500);
    await sharp(await p.screenshot())
      .resize(620)
      .png()
      .toFile("/tmp/cerezaclub-" + n + ".png");
  };
  const click = async (text) =>
    p.getByText(text, { exact: false }).first().click();
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [768, 1024],
    [1366, 768],
  ]) {
    await p.setViewportSize({ width, height });
    await p.goto(process.env.URL || "http://localhost:5173");
    await p.waitForSelector("h1");
    await snap("home" + width);
    await click("Campaña");
    await click("Cerezos");
    await click("Nivel 1");
    await p.waitForSelector(".hint");
    await snap("play" + width);
    if (width === 390) {
      const rect = await p.locator(".field canvas").boundingBox();
      const scale = rect.width / 490;
      const client = await p.context().newCDPSession(p);
      for (const [type, x, y] of [
        ["touchStart", 175, 440],
        ["touchMove", 65, 438],
        ["touchEnd", 0, 0],
      ]) {
        await client.send("Input.dispatchTouchEvent", {
          type,
          touchPoints:
            type === "touchEnd"
              ? []
              : [{ x: rect.x + x * scale, y: rect.y + y * scale }],
        });
        await p.waitForTimeout(70);
      }
      await client.detach();
    } else {
      const rect = await p.locator(".field canvas").boundingBox();
      const a = rect.height / 675;
      await p.mouse.move(rect.x + a * 175, rect.y + 440 * a);
      await p.mouse.down();
      await p.mouse.move(rect.x + 65 * a, rect.y + 438 * a, { steps: 10 });
      await p.mouse.up();
    }

    console.log(
      width,
      await p.evaluate(
        () =>
          new Promise((resolve) => {
            let start = performance.now(),
              n = 0;
            function frame() {
              if (performance.now() - start > 1000) resolve(n);
              else {
                n++;
                requestAnimationFrame(frame);
              }
            }
            frame();
          }),
      ),
    );
    await p.waitForSelector('.hint[data-flight="false"]', { timeout: 11000 });
    await p.waitForTimeout(1100);
    const box = await p.locator(".field canvas").boundingBox();
    const unit = box.height / 675;
    await p.mouse.move(box.x + 175 * unit, box.y + 440 * unit);
    await p.mouse.down();
    await p.mouse.move(box.x + 65 * unit, box.y + 478 * unit, { steps: 10 });
    if (width === 1366) await snap("aim");
    await p.mouse.up();
    await p.getByText("¡Victoria!").waitFor({ timeout: 4000 });
    await snap("shot" + width);
  }

  await p.reload();
  await click("Campaña");
  await click("Cerezos");
  assert.equal(await p.getByText("Nivel 2", { exact: true }).isEnabled(), true);
  await p.reload();
  await click("Editor");
  await click("Validar y guardar");
  await click("Estable y guardado");
  await click("Probar");
  await p.waitForSelector(".hint");
  await p.getByTitle("Pausa").click();
  await click("Continuar");
  await p.getByTitle("Reiniciar").click();
  await p.waitForSelector(".hint");
  for (const mode of [
    "Cereza Basket",
    "Invasión",
    "Dianas",
    "Rebotes",
    "Cereza Golf",
    "Demolición",
    "Tiro de precisión",
  ]) {
    await p.reload();
    await click("Minijuegos");
    await click(mode);
    await click("Normal");
    await p.waitForSelector(".hint");
    await p.keyboard.press("Space");
    await p.waitForTimeout(300);
    assert.ok(await p.locator(".field canvas").isVisible());
  }
  if (process.env.OFFLINE) {
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await p.context().setOffline(true);
    await p.reload();
    await click("Campaña");
    await click("Cerezos");
    await click("Nivel 1");
    await p.waitForSelector(".hint");
    await p.keyboard.press("Space");
    await p.waitForSelector('.hint[data-flight="true"]');
    console.log("Offline OK");
  }
  console.log(errors);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
