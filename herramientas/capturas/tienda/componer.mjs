export default async function run(page) {
  const base = 'file:///C:/Users/tobia/AppData/Local/Temp/claude/s/812775369247/scratchpad/tienda/';
  const L = [
    ['s1-inicio','noche','Tus pasos <em>valen</em>','Cada 1.000 pasos sumas una Pata, solo con llevar tu teléfono.'],
    ['s2-ficha','crema','Canjea en tu <em>barrio</em>','Cafés, heladerías y locales de bienestar cerca de ti.'],
    ['s3-canje','noche','Muestra tu código <em>y listo</em>','El local lo valida en segundos y tu premio es tuyo.'],
    ['s4-desafio','crema','Camina junto a tu <em>comuna</em>','Desafíos mensuales con premios extra para quienes aportan.'],
    ['s5-historial','noche','Cada Pata, <em>a la vista</em>','Revisa lo que ganas, lo que canjeas y lo que está por vencer.'],
    ['s6-perfil','crema','Tus datos, <em>bajo control</em>','Solo leemos tus pasos. Puedes eliminar tu cuenta cuando quieras.'],
  ];
  const out = [];
  for (const [fmt, w, h, tw] of [['ios', 1290, 2796, 0.78], ['android', 1080, 1920, 0.62]]) {
    await page.setViewportSize({ width: w, height: h });
    for (const [img, tema, t, s] of L) {
      const u = `${base}marco.html?w=${w}&h=${h}&tw=${tw}&tema=${tema}&t=${encodeURIComponent(t)}&s=${encodeURIComponent(s)}&img=${encodeURIComponent(base + img + '.png')}`;
      await page.goto(u); await page.waitForTimeout(700);
      const f = `${process.env.D}/final/${fmt}-${img}.png`;
      await page.screenshot({ path: f }); out.push(f.split('/').pop());
    }
  }
  await page.setViewportSize({ width: 1024, height: 500 }); await page.goto(base + "destacado.html"); await page.waitForTimeout(700); await page.screenshot({ path: process.env.D + "/final/play-grafico-destacado-1024x500.png" }); out.push("destacado");
  return out;
}
export async function destacado(page) {}
