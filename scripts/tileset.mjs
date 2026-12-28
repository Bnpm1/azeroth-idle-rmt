import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join, parse } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import sharp from 'sharp'

const root = fileURLToPath(new URL('../', import.meta.url))
const source = join(root, 'public/sprites')
const output = join(source, 'portraits')
const assets = join(root, 'public/assets')
const size = 48
const tolerance = Math.round(255 * 0.15)

function matchSprites(files, heroes) {
  const used = new Set()
  return files.map(original => {
    const { name } = parse(original)
    const matches = heroes.filter(hero => hero.sprite === name || String(hero.id) === name)
    if (matches.length !== 1) throw new Error(`Sem vínculo único no catálogo para ${original}.`)
    const { id } = matches[0]
    if (!Number.isSafeInteger(id) || used.has(id)) throw new Error(`ID inválido ou duplicado: ${id}.`)
    used.add(id)
    return { original, id, file: id + '.png' }
  })
}

// Só remove a cor de (0,0) conectada às bordas, preservando detalhes internos.
function removeBackground(data, width, height) {
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 255) return false
  }
  const [r, g, b] = data
  const queue = new Uint32Array(width * height)
  let end = 0
  function add(pixel) {
    const i = pixel * 4
    if (data[i + 3] && Math.abs(data[i] - r) <= tolerance &&
        Math.abs(data[i + 1] - g) <= tolerance && Math.abs(data[i + 2] - b) <= tolerance) {
      data[i + 3] = 0
      queue[end++] = pixel
    }
  }
  for (let x = 0; x < width; x++) {
    add(x)
    add((height - 1) * width + x)
  }
  for (let y = 0; y < height; y++) {
    add(y * width)
    add((y + 1) * width - 1)
  }
  for (let i = 0; i < end; i++) {
    const p = queue[i]
    if (p % width) add(p - 1)
    if (p % width < width - 1) add(p + 1)
    if (p >= width) add(p - width)
    if (p + width < queue.length) add(p + width)
  }
  return true
}

async function convert(path) {
  const input = await readFile(path)
  const { data, info } = await sharp(input).autoOrient()
    .toColourspace('srgb').ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const removed = removeBackground(data, info.width, info.height)
  if (removed) {
    // A máscara revisada corrige cenários e recupera detalhes da cor do fundo.
    // Uma imagem substituída não deve herdar a silhueta da anterior.
    const key = createHash('sha256').update(input).digest('hex').slice(0, 16)
    const maskPath = join(root, 'scripts/hero-masks', `${parse(path).name}-${key}.png`)
    const mask = await readFile(maskPath).catch(error => {
      if (error.code !== 'ENOENT') throw error
    })
    if (mask) {
      const alpha = await sharp(mask).greyscale().raw().toBuffer()
      if (alpha.length !== info.width * info.height) throw new Error(`Máscara inválida: ${maskPath}`)
      for (let i = 0; i < alpha.length; i++) data[i * 4 + 3] = alpha[i]
    }
  }
  const pixels = await sharp(data, { raw: info }).resize(size, size, {
    fit: 'contain', background: '#00000000', kernel: 'lanczos3'
  }).raw().toBuffer()
  // Impede que a quantização misture fundo transparente com pixels da silhueta.
  if (removed) {
    for (let i = 3; i < pixels.length; i += 4) pixels[i] = pixels[i] < 128 ? 0 : 255
  }
  const raw = { width: size, height: size, channels: 4 }
  const encode = colors => sharp(pixels, { raw }).png({ palette: true, colors, dither: 0 }).toBuffer()
  const png = await encode(24)
  // libvips pode arredondar 24 para 8 bits (256 entradas). 4 bits garantem o limite.
  const paletteBytes = png.readUInt32BE(png.indexOf('PLTE') - 4)
  return paletteBytes <= 24 * 3 ? png : encode(16)
}

async function main() {
  const { heroes } = JSON.parse(await readFile(join(root, 'shared/data/azeroth-catalog.json'), 'utf8'))
  const files = (await readdir(source, { withFileTypes: true }))
    .filter(entry => entry.isFile() && /\.(png|jpe?g|webp|gif|avif|tiff?|svg|heif|jp2)$/i.test(entry.name))
    .map(entry => entry.name).sort()
  if (!files.length) throw new Error('Nenhuma imagem em public/sprites.')
  const sprites = matchSprites(files, heroes)
  const columns = Math.ceil(Math.sqrt(sprites.length))
  const rows = Math.ceil(sprites.length / columns)
  const tiles = sprites.map((sprite, index) => {
    const row = Math.floor(index / columns)
    const column = index % columns
    return { ...sprite, index, row, column, x: column * size, y: row * size }
  })
  // Copia os pixels diretamente para evitar arredondamento do alfa na composição.
  const raw = { width: columns * size, height: rows * size, channels: 4 }
  const pixels = Buffer.alloc(raw.width * raw.height * raw.channels)
  const images = []
  for (const tile of tiles) {
    const png = await convert(join(source, tile.original))
    images.push(png)
    const rgba = await sharp(png).ensureAlpha().raw().toBuffer()
    const stride = size * raw.channels
    for (let y = 0; y < size; y++) {
      const offset = ((tile.y + y) * raw.width + tile.x) * raw.channels
      rgba.copy(pixels, offset, y * stride, (y + 1) * stride)
    }
  }
  const sheet = await sharp(pixels, { raw }).png().toBuffer()
  await mkdir(assets, { recursive: true })
  await mkdir(output, { recursive: true })
  for (const tile of tiles) await writeFile(join(output, tile.file), images[tile.index])
  await writeFile(join(assets, 'tileset.png'), sheet)
  const map = JSON.stringify({ image: 'tileset.png', directory: '../sprites/portraits/', tileSize: size, columns, rows, tiles }, null, 2) + '\n'
  await writeFile(join(assets, 'tileset.json'), map)
  console.log(`${tiles.length} tiles gerados em ${output}. Mapa em public/assets/tileset.json.`)
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
