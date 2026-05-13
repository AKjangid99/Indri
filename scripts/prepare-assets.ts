import sharp from 'sharp'
import { removeBackground } from '@imgly/background-removal-node'
import { mkdir, copyFile, writeFile } from 'fs/promises'
import { existsSync } from 'fs'
import path from 'path'

const root = path.resolve(new URL('.', import.meta.url).pathname, '..')
const src = (f: string) => path.join(root, f)
const out = (f: string) => path.join(root, 'public/images', f)

async function copy(name: string, to: string) {
  if (!existsSync(src(name))) {
    console.warn(`skip (missing): ${name}`)
    return
  }
  await copyFile(src(name), out(to))
  console.log(`copied ${name} -> ${to}`)
}

async function cutout(input: string, output: string) {
  if (existsSync(output)) {
    console.log(`${path.basename(output)} exists, skipping`)
    return
  }
  const blob = await removeBackground(input, {
    model: 'medium',
    output: { format: 'image/png', quality: 0.9 },
  })
  const buf = Buffer.from(await blob.arrayBuffer())
  const { data, info } = await sharp(buf).raw().toBuffer({ resolveWithObject: true })
  const { width, height, channels } = info
  const total = width * height
  const comp = new Int32Array(total).fill(-1)
  let best = -1
  let bestSize = 0
  let next = 0
  const stack: number[] = []
  for (let s = 0; s < total; s++) {
    if (data[s * channels + 3] < 128 || comp[s] !== -1) continue
    const id = next++
    let size = 0
    stack.push(s)
    comp[s] = id
    while (stack.length) {
      const i = stack.pop()!
      size++
      const x = i % width
      const y = (i / width) | 0
      const nbs = [i - 1, i + 1, i - width, i + width]
      for (let k = 0; k < 4; k++) {
        if (k === 0 && x === 0) continue
        if (k === 1 && x === width - 1) continue
        if (k === 2 && y === 0) continue
        if (k === 3 && y === height - 1) continue
        const j = nbs[k]
        if (comp[j] === -1 && data[j * channels + 3] >= 128) {
          comp[j] = id
          stack.push(j)
        }
      }
    }
    if (size > bestSize) {
      bestSize = size
      best = id
    }
  }
  for (let i = 0; i < total; i++) {
    if (comp[i] !== best) data[i * channels + 3] = 0
  }
  await sharp(Buffer.from(data), { raw: { width, height, channels } }).png().toFile(output)
  console.log(`bg-removed ${path.basename(input)} -> ${path.basename(output)}`)
}

async function main() {
  await mkdir(out(''), { recursive: true })
  await copy('02.webp', 'trini.webp')
  await copy('Indri_Diwali_Collector_s_Edition_Single_Malt_Indian_Whisky_700ml.webp', 'diwali.webp')
  await copy('Diwali-Final-Banner-2025.jpg', 'diwali-festive.jpg')
  await copy('img_5031.webp', 'heritage.webp')
  await copy('elevate.jpg', 'elevate.jpg')
  await copy('trinity-2.jpg', 'hero-fallback.jpg')
  await copy('Indri+Dru-3.webp', 'dru.webp')

  if (!existsSync(out('terroir.jpg'))) {
    await sharp(src('pexels-perfectlyimperfect-2767086.jpg'))
      .resize({ width: 2800 })
      .jpeg({ quality: 82 })
      .toFile(out('terroir.jpg'))
    console.log('resized terroir.jpg (2800w)')
  } else {
    console.log('terroir.jpg exists, skipping')
  }

  await cutout(src('448953-big.jpg'), out('dru.png'))
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
