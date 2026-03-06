import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
await page.goto('http://localhost:5174/test', { waitUntil: 'networkidle' });
await page.waitForTimeout(1000);

for (const v of [1, 6]) {
  // Button text is just the number, and we need exact match
  const btn = page.locator(`button[aria-label*="Variant ${v}:"]`);
  await btn.click();
  await page.waitForTimeout(800);
  
  // Element screenshot of the trigger itself
  const trigger = page.locator('[class*="trigger"][class*="v' + v + 'trigger"]');
  await trigger.screenshot({ path: `scripts/screenshots/v${v}-trigger-new.png` });
  
  const box = await trigger.boundingBox();
  if (box) {
    const pad = 20;
    await page.screenshot({
      path: `scripts/screenshots/v${v}-padded.png`,
      clip: {
        x: Math.max(0, box.x - pad),
        y: Math.max(0, box.y - pad),
        width: box.width + pad * 2,
        height: box.height + pad * 2
      }
    });
    console.log(`V${v} trigger box: x=${box.x}, y=${box.y}, w=${box.width}, h=${box.height}`);
  }
}

await browser.close();
console.log('Done!');
