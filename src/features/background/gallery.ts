export type GalleryBackgroundId =
  | 'aurora'
  | 'bokeh'
  | 'mesh'
  | 'waves'
  | 'dots'
  | 'stripes'
  | 'rays'
  | 'confetti'

export interface GalleryBackground {
  id: GalleryBackgroundId
  draw: (context: CanvasRenderingContext2D, width: number, height: number) => void
}

export const DEFAULT_GALLERY_ID: GalleryBackgroundId = 'aurora'

const GALLERY_IDS: readonly GalleryBackgroundId[] = [
  'aurora',
  'bokeh',
  'mesh',
  'waves',
  'dots',
  'stripes',
  'rays',
  'confetti'
]

const GALLERY_ID_SET: ReadonlySet<string> = new Set<string>(GALLERY_IDS)

export function isGalleryBackgroundId(value: unknown): value is GalleryBackgroundId {
  return typeof value === 'string' && GALLERY_ID_SET.has(value)
}

/** 固定種子的 LCG，確保程序化背景可重現（不使用 Math.random） */
function createRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

function fillBase(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  color: string
): void {
  context.fillStyle = color
  context.fillRect(0, 0, width, height)
}

function drawAurora(context: CanvasRenderingContext2D, width: number, height: number): void {
  context.save()
  const base = context.createLinearGradient(0, 0, width, height)
  base.addColorStop(0, '#0f172a')
  base.addColorStop(0.5, '#312e81')
  base.addColorStop(1, '#0f172a')
  context.fillStyle = base
  context.fillRect(0, 0, width, height)

  const bands = [
    { x: 0.25, y: 0.3, r: 0.65, color: '#34d399' },
    { x: 0.75, y: 0.45, r: 0.7, color: '#60a5fa' },
    { x: 0.5, y: 0.8, r: 0.6, color: '#c084fc' }
  ]
  const maxSide = Math.max(width, height)
  context.globalCompositeOperation = 'lighter'
  for (const band of bands) {
    const cx = band.x * width
    const cy = band.y * height
    const radius = band.r * maxSide
    const gradient = context.createRadialGradient(cx, cy, 0, cx, cy, radius)
    gradient.addColorStop(0, band.color)
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)')
    context.globalAlpha = 0.55
    context.fillStyle = gradient
    context.fillRect(0, 0, width, height)
  }
  context.restore()
}

function drawBokeh(context: CanvasRenderingContext2D, width: number, height: number): void {
  context.save()
  fillBase(context, width, height, '#1e1b4b')
  const random = createRandom(0x5eed1234)
  const minSide = Math.min(width, height)
  const count = 26
  for (let index = 0; index < count; index += 1) {
    const x = random() * width
    const y = random() * height
    const radius = (0.04 + random() * 0.12) * minSide
    const hue = Math.floor(random() * 360)
    context.globalAlpha = 0.15 + random() * 0.35
    context.fillStyle = `hsl(${hue}, 70%, 65%)`
    context.beginPath()
    context.arc(x, y, radius, 0, Math.PI * 2)
    context.fill()
  }
  context.restore()
}

function drawMesh(context: CanvasRenderingContext2D, width: number, height: number): void {
  context.save()
  fillBase(context, width, height, '#fdf2f8')
  const points = [
    { x: 0.15, y: 0.2, color: '#f9a8d4' },
    { x: 0.85, y: 0.15, color: '#93c5fd' },
    { x: 0.5, y: 0.5, color: '#fcd34d' },
    { x: 0.2, y: 0.85, color: '#86efac' },
    { x: 0.9, y: 0.8, color: '#c4b5fd' }
  ]
  const radius = Math.max(width, height) * 0.75
  context.globalAlpha = 0.75
  for (const point of points) {
    const cx = point.x * width
    const cy = point.y * height
    const gradient = context.createRadialGradient(cx, cy, 0, cx, cy, radius)
    gradient.addColorStop(0, point.color)
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)')
    context.fillStyle = gradient
    context.fillRect(0, 0, width, height)
  }
  context.restore()
}

function drawWaves(context: CanvasRenderingContext2D, width: number, height: number): void {
  context.save()
  fillBase(context, width, height, '#0ea5e9')
  const layers = [
    { baseline: 0.45, amplitude: 0.06, frequency: 1.6, phase: 0, color: '#38bdf8' },
    { baseline: 0.58, amplitude: 0.05, frequency: 1.2, phase: 1.1, color: '#7dd3fc' },
    { baseline: 0.7, amplitude: 0.045, frequency: 0.9, phase: 2.3, color: '#bae6fd' }
  ]
  const steps = 48
  for (const layer of layers) {
    context.fillStyle = layer.color
    context.beginPath()
    context.moveTo(0, height)
    for (let step = 0; step <= steps; step += 1) {
      const t = step / steps
      const x = t * width
      const y =
        (layer.baseline +
          Math.sin(t * Math.PI * 2 * layer.frequency + layer.phase) * layer.amplitude) *
        height
      context.lineTo(x, y)
    }
    context.lineTo(width, height)
    context.closePath()
    context.fill()
  }
  context.restore()
}

function drawDots(context: CanvasRenderingContext2D, width: number, height: number): void {
  context.save()
  fillBase(context, width, height, '#fef3c7')
  const columns = 8
  const rows = Math.max(1, Math.round((columns * height) / width))
  const stepX = width / columns
  const stepY = height / rows
  const radius = Math.min(stepX, stepY) * 0.28
  let index = 0
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const offset = row % 2 === 0 ? 0 : stepX / 2
      const x = (column + 0.5) * stepX + offset
      const y = (row + 0.5) * stepY
      const hue = (index * 61) % 360
      context.fillStyle = `hsl(${hue}, 75%, 70%)`
      context.beginPath()
      context.arc(x, y, radius, 0, Math.PI * 2)
      context.fill()
      index += 1
    }
  }
  context.restore()
}

function drawStripes(context: CanvasRenderingContext2D, width: number, height: number): void {
  context.save()
  fillBase(context, width, height, '#f43f5e')
  const size = Math.max(width, height)
  const total = size * 2
  const stripeWidth = size / 8
  context.translate(width / 2, height / 2)
  context.rotate(-Math.PI / 4)
  for (let index = 0; index < 16; index += 1) {
    const hue = 24 + (index % 2) * 26
    context.fillStyle = `hsl(${hue}, 92%, 60%)`
    context.fillRect(-total / 2 + index * stripeWidth, -total / 2, stripeWidth / 2, total)
  }
  context.restore()
}

function drawRays(context: CanvasRenderingContext2D, width: number, height: number): void {
  context.save()
  fillBase(context, width, height, '#7c3aed')
  const centerX = width / 2
  const centerY = height / 2
  const radius = Math.hypot(width, height)
  const rayCount = 16
  const sweep = (Math.PI * 2) / rayCount / 2
  context.globalAlpha = 0.45
  for (let index = 0; index < rayCount; index += 1) {
    const start = (index / rayCount) * Math.PI * 2
    const hue = (index * 47 + 280) % 360
    context.fillStyle = `hsl(${hue}, 80%, 70%)`
    context.beginPath()
    context.moveTo(centerX, centerY)
    context.lineTo(centerX + Math.cos(start) * radius, centerY + Math.sin(start) * radius)
    context.lineTo(
      centerX + Math.cos(start + sweep) * radius,
      centerY + Math.sin(start + sweep) * radius
    )
    context.closePath()
    context.fill()
  }
  context.restore()
}

function drawConfetti(context: CanvasRenderingContext2D, width: number, height: number): void {
  context.save()
  fillBase(context, width, height, '#fefce8')
  const random = createRandom(0xc0ffee)
  const minSide = Math.min(width, height)
  const pieceCount = 42
  for (let index = 0; index < pieceCount; index += 1) {
    const x = random() * width
    const y = random() * height
    const pieceWidth = (0.03 + random() * 0.03) * minSide
    const pieceHeight = (0.015 + random() * 0.02) * minSide
    const rotation = random() * Math.PI * 2
    const hue = Math.floor(random() * 360)
    context.save()
    context.translate(x, y)
    context.rotate(rotation)
    context.globalAlpha = 0.85
    context.fillStyle = `hsl(${hue}, 85%, 55%)`
    context.fillRect(-pieceWidth / 2, -pieceHeight / 2, pieceWidth, pieceHeight)
    context.restore()
  }
  context.restore()
}

const GALLERY_PRESETS: Record<GalleryBackgroundId, GalleryBackground> = {
  aurora: { id: 'aurora', draw: drawAurora },
  bokeh: { id: 'bokeh', draw: drawBokeh },
  mesh: { id: 'mesh', draw: drawMesh },
  waves: { id: 'waves', draw: drawWaves },
  dots: { id: 'dots', draw: drawDots },
  stripes: { id: 'stripes', draw: drawStripes },
  rays: { id: 'rays', draw: drawRays },
  confetti: { id: 'confetti', draw: drawConfetti }
}

export const GALLERY_BACKGROUNDS: readonly GalleryBackground[] = GALLERY_IDS.map(
  (id) => GALLERY_PRESETS[id]
)

/** 依 id 取得 preset；未知或未設定時回退到預設 preset */
export function getGalleryBackground(id: string | undefined): GalleryBackground {
  const resolved: GalleryBackgroundId = isGalleryBackgroundId(id) ? id : DEFAULT_GALLERY_ID
  return GALLERY_PRESETS[resolved]
}
