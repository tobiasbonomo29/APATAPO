// ACTS: JSON list of steps: {click:"text"} | {fill:["placeholder or label", "value"]} | {wait:ms} | {shot:"file"} | {goto:"/path"}
export default async function run(page, ui) {
  const acts = JSON.parse(process.env.ACTS || '[]');
  const log = [];
  await page.setViewportSize({ width: 390, height: 844 }); await page.context().grantPermissions(['geolocation'], { origin: 'http://localhost:8090' }); await page.context().setGeolocation({ latitude: -33.4560, longitude: -70.5990 }); await page.addStyleTag({ content: '::-webkit-scrollbar{display:none} .__expo_fast_refresh{display:none!important}' }).catch(()=>{}); await page.waitForTimeout(800);
  for (const a of acts) {
    if (a.click) { await page.getByText(a.click, { exact: a.exact ?? true }).last().click({ timeout: 20000 }); await page.waitForTimeout(1200); }
    if (a.fill) { const [k, v] = a.fill; let loc = page.getByPlaceholder(k); if (!(await loc.count())) loc = page.getByLabel(k); await loc.first().fill(v); await page.waitForTimeout(400); }
    if (a.type) { await page.keyboard.type(a.type, { delay: 60 }); await page.waitForTimeout(800); }
    if (a.wait) await page.waitForTimeout(a.wait);
    if (a.goto) { await page.goto('http://localhost:8090' + a.goto, { waitUntil: 'commit' }); await page.waitForTimeout(6000); }
    if (a.scroll) { await page.mouse.move(195, 420); await page.mouse.wheel(0, a.scroll); await page.waitForTimeout(800); }
    if (a.shot) { await page.addStyleTag({ content: '::-webkit-scrollbar{display:none} .__expo_fast_refresh{display:none!important}' }).catch(()=>{}); await page.waitForTimeout(1500); await page.screenshot({ path: process.env.D + '/' + a.shot }); log.push('shot ' + a.shot); }
  }
  return { log, url: page.url(), text: (await page.evaluate(() => document.body.innerText)).slice(0, 900), snap: (await ui.snapshot()).slice(0, 1500) };
}
