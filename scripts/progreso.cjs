const fs = require('node:fs')
const path = require('node:path')
const docs = path.join(__dirname, '..', 'docs')

function render() {
  const plan = fs.readFileSync(path.join(docs, 'hoja-de-ruta.md'), 'utf8')
  const milestones = [...plan.matchAll(/^- \[([ xX])\] \*\*\d+ · /gm)]
  const total = milestones.length
  if (!total) throw new Error('Faltan hitos en la hoja de ruta')
  const done = milestones.filter(m => m[1] !== ' ').length
  const percent = Math.round(done * 100 / total)
  const step = 908 / total
  const bars = milestones.map((_, i) =>
    `  <rect x="${28+i*step}" y="67" width="${step-8}" height="16" rx="8" fill="${i<done?'#ec570a':'#ead8c1'}"/>`
  )
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 956 110" width="956" height="110" role="img">
  <title>${done} de ${total} hitos completados · ${percent} %</title>
  <rect width="956" height="110" rx="20" fill="#fff5e5"/>
  <g font-family="Arial, sans-serif" font-weight="700" fill="#492415">
    <text x="28" y="46" font-size="26">${done} de ${total} hitos completados</text>
    <text x="928" y="47" font-size="34" text-anchor="end">${percent} %</text>
  </g>
${bars.join('\n')}
</svg>
`
}

if (require.main === module) fs.writeFileSync(path.join(docs, 'progreso.svg'), render())
module.exports = render
