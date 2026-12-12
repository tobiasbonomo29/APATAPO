export default async function run(page) {
  const shots = [['/', 'w01-landing.png', false], ['/', 'w02-landing-completa.png', true], ['/comercios', 'w03-comercios.png', false], ['/ingresar', 'w04-ingresar.png', false], ['/admin', 'w05-admin.png', false]];
  const out = [];
  await page.setViewportSize({ width: 1366, height: 820 });
  for (const [p, f, full] of shots) {
    await page.goto('https://apatapo-sitio.vercel.app' + p, { waitUntil: 'load', timeout: 90000 });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: process.env.D + '/' + f, fullPage: full });
    out.push([p, page.url(), (await page.title())]);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('https://apatapo-sitio.vercel.app/', { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: process.env.D + '/w06-landing-movil.png' });
  return out;
}
