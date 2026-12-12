export default async function run(page, ui) {
  await page.setViewportSize({ width: 390, height: 844 });
  const url = process.env.URL || 'http://localhost:8090/';
  await page.goto(url, { waitUntil: 'commit', timeout: 300000 });
  await page.waitForFunction(() => document.body.innerText.trim().length > 20, null, { timeout: 300000 });
  await page.waitForTimeout(3000);
  if (process.env.OUT) await page.screenshot({ path: process.env.OUT });
  return { url: page.url(), text: (await page.evaluate(() => document.body.innerText)).slice(0, 700), snap: await ui.snapshot() };
}
