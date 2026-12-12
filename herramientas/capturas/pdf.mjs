export default async function run(page) {
  const D = process.env.D;
  await page.goto('file:///' + D + '/informe.html', { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500);
  await page.pdf({ path: D + '/APATAPO-Informe-Hito-1.pdf', format: 'A4', printBackground: true, preferCSSPageSize: true });


  return 'ok';
}
