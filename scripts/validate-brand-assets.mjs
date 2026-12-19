import assert from 'node:assert/strict'
import {readFileSync, statSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'

const publicRoot = fileURLToPath(new URL('../public/', import.meta.url))
const read = path => readFileSync(resolve(publicRoot, path))
const manifest = JSON.parse(read('avatars/catalog.json').toString())
assert.equal(manifest.version, 1)
assert.equal(manifest.avatars.length, 12)
const ids = new Set()
for (const avatar of manifest.avatars) {
  assert.match(avatar.id, /^avatar-\d{2}$/)
  assert(!ids.has(avatar.id))
  ids.add(avatar.id)
  assert.equal(avatar.src, `/avatars/${avatar.id}.webp`)
  assert(avatar.active && avatar.label.en && avatar.label.ar)
  const data = read(avatar.src.slice(1))
  assert(data.length > 30 && data.length < 35000)
  assert.equal(data.toString('ascii', 0, 4), 'RIFF')
  assert.equal(data.toString('ascii', 8, 16), 'WEBPVP8X')
  assert(data[20] & 0x10, 'Expected WebP alpha')
  assert.equal(data.readUIntLE(24, 3) + 1, 256)
  assert.equal(data.readUIntLE(27, 3) + 1, 256)
}
for (const name of ['logo-amber.svg','logo-white.svg','logo-black.svg','logo-color.svg']) {
  const content = read(`identity/${name}`).toString()
  assert(content.includes('<svg') && content.includes('<path'))
  assert(!/<(?:script|foreignObject|image)\b|\son\w+\s*=|\b(?:href|src)\s*=/i.test(content))
  assert(!/https?:\/\//i.test(content.replace('http://www.w3.org/2000/svg', '')))
}
for (const name of ['about-sam.webp','behind-work.webp','studio-portrait.webp','glass-emblem.webp']) {
  const path = `identity/${name}`
  const data = read(path)
  assert.equal(data.toString('ascii', 0, 4), 'RIFF')
  assert.equal(data.toString('ascii', 8, 12), 'WEBP')
  assert(statSync(resolve(publicRoot, path)).size < 200000)
}
console.log('PASS: 12 avatar images and catalog, 8 identity assets')
