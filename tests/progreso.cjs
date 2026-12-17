const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const render = require('../scripts/progreso.cjs')

test('La barra publicada refleja la hoja de ruta', () => {
  const svg = fs.readFileSync(path.join(__dirname, '../docs/progreso.svg'), 'utf8')
  assert.equal(svg.replaceAll('\r\n', '\n'), render(), 'Ejecuta npm run progreso')
})
