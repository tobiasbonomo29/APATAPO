export default async function run(page) {
  const almacen = await page.evaluate(() => JSON.stringify(localStorage));
  const ctx = await page.context().browser().newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await ctx.addInitScript((a) => { const o = JSON.parse(a); for (const k in o) localStorage.setItem(k, o[k]); }, almacen);
  const p = await ctx.newPage();
  await p.goto('http://localhost:8090/comercio/a0000000-0000-0000-0000-000000000010', { waitUntil: 'commit' });
  await p.waitForTimeout(9000);
  await p.addStyleTag({ content: '::-webkit-scrollbar{display:none} .__expo_fast_refresh{display:none!important}' });
  await p.screenshot({ path: process.env.D + '/s2-ficha.png' });
  const t = (await p.evaluate(() => document.body.innerText)).slice(0, 200);
  await ctx.close();
  return t;
}
