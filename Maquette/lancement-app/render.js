// node render.js — capture les deux visuels en PNG, à leur taille réelle
const { chromium } = require('playwright')
;(async () => {
  const b = await chromium.launch()
  for (const [name, h] of [['story', 1920], ['post', 1350]]) {
    const p = await b.newPage({ viewport: { width: 1080, height: h } })
    await p.goto(`file://${__dirname}/app-${name}.html`, { waitUntil: 'networkidle' })
    await p.evaluate(() => document.fonts.ready)
    const bottom = await p.evaluate(() => document.querySelector('.cta').getBoundingClientRect().bottom)
    console.log(name, 'bas du contenu :', Math.round(bottom), '/', h)
    await p.screenshot({ path: `${__dirname}/app-${name}.png` })
  }
  await b.close()
})()
