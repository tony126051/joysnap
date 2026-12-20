import type { TemplateState } from './types'

export interface TemplateRenderInput extends TemplateState {
  width: number
  height: number
}

const INK = '#171717'
const PAPER = '#ffffff'
const BURST = '#fde047'
const FONT_FAMILY = "'Noto Sans TC', system-ui, sans-serif"

function drawComicFrame(context: CanvasRenderingContext2D, width: number, height: number): void {
  const thickness = Math.max(4, Math.min(width, height) * 0.025)

  context.strokeStyle = INK
  context.lineWidth = thickness
  context.strokeRect(thickness / 2, thickness / 2, width - thickness, height - thickness)

  context.lineWidth = Math.max(2, thickness / 4)
  const inner = thickness * 2
  context.strokeRect(inner, inner, width - inner * 2, height - inner * 2)

  const tick = thickness * 3
  context.lineWidth = Math.max(2, thickness / 3)
  const corners: Array<[number, number, number, number]> = [
    [thickness, thickness, 1, 1],
    [width - thickness, thickness, -1, 1],
    [thickness, height - thickness, 1, -1],
    [width - thickness, height - thickness, -1, -1]
  ]
  for (const [x, y, dx, dy] of corners) {
    context.beginPath()
    context.moveTo(x + dx * tick, y)
    context.lineTo(x, y)
    context.lineTo(x, y + dy * tick)
    context.stroke()
  }
}

function drawHalftone(context: CanvasRenderingContext2D, width: number, height: number): void {
  const spacing = Math.max(8, Math.min(width, height) / 16)
  context.fillStyle = 'rgba(23, 23, 23, 0.55)'

  for (let y = spacing / 2; y < height; y += spacing) {
    for (let x = spacing / 2; x < width; x += spacing) {
      const normalizedX = (x - width / 2) / (width / 2)
      const normalizedY = (y - height / 2) / (height / 2)
      const distance = Math.min(1, Math.hypot(normalizedX, normalizedY))
      const radius = spacing * 0.45 * distance
      if (radius < 0.5) {
        continue
      }
      context.beginPath()
      context.arc(x, y, radius, 0, Math.PI * 2)
      context.fill()
    }
  }
}

function roundedRectPath(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  const r = Math.min(radius, width / 2, height / 2)
  context.beginPath()
  context.moveTo(x + r, y)
  context.arcTo(x + width, y, x + width, y + height, r)
  context.arcTo(x + width, y + height, x, y + height, r)
  context.arcTo(x, y + height, x, y, r)
  context.arcTo(x, y, x + width, y, r)
  context.closePath()
}

function fitFont(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  initialSize: number
): number {
  let size = initialSize
  while (size > 8) {
    context.font = `700 ${size}px ${FONT_FAMILY}`
    if (context.measureText(text).width <= maxWidth) {
      break
    }
    size -= 2
  }
  return size
}

function drawSpeechBubble(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  text: string
): void {
  const bubbleWidth = width * 0.68
  const bubbleHeight = Math.max(56, height * 0.22)
  const x = (width - bubbleWidth) / 2
  const y = height * 0.06
  const radius = Math.min(bubbleWidth, bubbleHeight) * 0.28
  const lineWidth = Math.max(3, Math.min(width, height) * 0.008)

  context.fillStyle = PAPER
  context.strokeStyle = INK
  context.lineWidth = lineWidth

  roundedRectPath(context, x, y, bubbleWidth, bubbleHeight, radius)
  context.fill()
  context.stroke()

  const tailHeight = bubbleHeight * 0.45
  const tailX = x + bubbleWidth * 0.28
  context.beginPath()
  context.moveTo(tailX, y + bubbleHeight - lineWidth / 2)
  context.lineTo(tailX - bubbleWidth * 0.06, y + bubbleHeight + tailHeight)
  context.lineTo(tailX + bubbleWidth * 0.14, y + bubbleHeight - lineWidth / 2)
  context.closePath()
  context.fill()
  context.stroke()

  const label = text.trim()
  if (label) {
    const fontSize = fitFont(context, label, bubbleWidth * 0.84, bubbleHeight * 0.42)
    context.fillStyle = INK
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.font = `700 ${fontSize}px ${FONT_FAMILY}`
    context.fillText(label, x + bubbleWidth / 2, y + bubbleHeight / 2)
  }
}

function drawBurst(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  text: string
): void {
  const centerX = width / 2
  const centerY = height * 0.18
  const outerRadius = Math.min(width, height) * 0.24
  const innerRadius = outerRadius * 0.62
  const spikes = 12

  context.beginPath()
  for (let index = 0; index < spikes * 2; index += 1) {
    const angle = (index * Math.PI) / spikes - Math.PI / 2
    const radius = index % 2 === 0 ? outerRadius : innerRadius
    const x = centerX + Math.cos(angle) * radius
    const y = centerY + Math.sin(angle) * radius
    if (index === 0) {
      context.moveTo(x, y)
    } else {
      context.lineTo(x, y)
    }
  }
  context.closePath()
  context.fillStyle = BURST
  context.fill()
  context.strokeStyle = INK
  context.lineWidth = Math.max(3, outerRadius * 0.05)
  context.stroke()

  const label = text.trim()
  if (label) {
    const fontSize = fitFont(context, label, innerRadius * 1.4, innerRadius * 0.45)
    context.fillStyle = INK
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.font = `700 ${fontSize}px ${FONT_FAMILY}`
    context.fillText(label, centerX, centerY)
  }
}

/** 在已完成的大頭貼上繪製裝飾樣板（外框、網點、對話框、爆炸框） */
export function drawTemplate(
  context: CanvasRenderingContext2D,
  { id, text, width, height }: TemplateRenderInput
): void {
  if (id === 'none' || width <= 0 || height <= 0) {
    return
  }

  context.save()
  switch (id) {
    case 'comic-frame':
      drawComicFrame(context, width, height)
      break
    case 'halftone':
      drawHalftone(context, width, height)
      break
    case 'speech-bubble':
      drawSpeechBubble(context, width, height, text)
      break
    case 'burst':
      drawBurst(context, width, height, text)
      break
  }
  context.restore()
}
