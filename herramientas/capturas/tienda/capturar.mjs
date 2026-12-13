// Captura pantallas reales a 3x (1290x2796 = 430x932 @3x) copiando la sesión de la página actual.
export default async function run(page) {
  const almacen = await page.evaluate(() => JSON.stringify(localStorage));
  const ctx = await page.context().browser().newContext({
    viewport: { width: 430, height: 932 }, deviceScaleFactor: 3,
    geolocation: { latitude: -33.4560, longitude: -70.5990 }, permissions: ['geolocation'],
  });
  await ctx.addInitScript((a) => { const o = JSON.parse(a); for (const k in o) localStorage.setItem(k, o[k]); }, almacen);
  const p = await ctx.newPage();
  const css = '::-webkit-scrollbar{display:none} .__expo_fast_refresh{display:none!important}';
  const D = process.env.D;
  const log = [];
  const ir = async (ruta, espera = 9000) => { await p.goto('http://localhost:8090' + ruta, { waitUntil: 'commit' }); await p.waitForTimeout(espera); await p.addStyleTag({ content: css }).catch(() => {}); };
  const foto = async (n) => { await p.waitForTimeout(800); await p.screenshot({ path: `${D}/${n}.png` }); log.push(n); };
  await ir('/'); await foto('s1-inicio');
  await ir('/comercio/a0000000-0000-0000-0000-000000000001', 7000); await foto('s2-ficha');
  await ir('/desafios', 7000); await p.mouse.move(215, 500); await p.mouse.wheel(0, 380); await p.waitForTimeout(800); await foto('s4-desafio');
  await ir('/historial-patas', 7000); await foto('s5-historial');
  await ir('/perfil', 6000); await foto('s6-perfil');
  await ir('/comercio/a0000000-0000-0000-0000-000000000002', 7000);
  await p.getByText('Canjear', { exact: true }).first().click(); await p.waitForTimeout(5000);
  await p.addStyleTag({ content: css }).catch(() => {}); await foto('s3-canje');
  await ctx.close();
  return log;
}
