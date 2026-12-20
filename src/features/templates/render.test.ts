import { describe, expect, it, vi } from 'vitest'
import { drawTemplate } from './render'

function createContext() {
  const calls: string[] = []
  const context = {
    calls,
    font: '',
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 0,
    textAlign: 'start',
    textBaseline: 'alphabetic',
    save: vi.fn(() => calls.push('save')),
    restore: vi.fn(() => calls.push('restore')),
    beginPath: vi.fn(() => calls.push('beginPath')),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(() => calls.push('arc')),
    arcTo: vi.fn(),
    fill: vi.fn(() => calls.push('fill')),
    stroke: vi.fn(() => calls.push('stroke')),
    fillText: vi.fn((text: string) => calls.push(`text:${text}`)),
    strokeRect: vi.fn(() => calls.push('strokeRect')),
    measureText: vi.fn((text: string) => ({ width: text.length * 10 }))
  }
  return context as unknown as CanvasRenderingContext2D & typeof context
}

describe('drawTemplate', () => {
  it('draws nothing for the none template or empty size', () => {
    const context = createContext()
    drawTemplate(context, { id: 'none', text: '', width: 100, height: 100 })
    drawTemplate(context, { id: 'comic-frame', text: '', width: 0, height: 100 })
    expect(context.calls).toEqual([])
  })

  it('draws the comic frame with borders and corner ticks', () => {
    const context = createContext()
    drawTemplate(context, { id: 'comic-frame', text: '', width: 200, height: 200 })
    expect(context.strokeRect).toHaveBeenCalled()
    expect(context.calls).toContain('save')
    expect(context.calls).toContain('restore')
  })

  it('draws halftone dots', () => {
    const context = createContext()
    drawTemplate(context, { id: 'halftone', text: '', width: 400, height: 400 })
    expect(context.arc).toHaveBeenCalled()
    expect(context.fill).toHaveBeenCalled()
  })

  it('draws a speech bubble with text', () => {
    const context = createContext()
    drawTemplate(context, { id: 'speech-bubble', text: 'Hello', width: 400, height: 400 })
    expect(context.stroke).toHaveBeenCalled()
    expect(context.fillText).toHaveBeenCalledWith('Hello', expect.any(Number), expect.any(Number))
  })

  it('draws a burst with text', () => {
    const context = createContext()
    drawTemplate(context, { id: 'burst', text: 'Wow', width: 400, height: 400 })
    expect(context.fillText).toHaveBeenCalledWith('Wow', expect.any(Number), expect.any(Number))
  })

  it('skips text when the label is empty', () => {
    const context = createContext()
    drawTemplate(context, { id: 'speech-bubble', text: '   ', width: 400, height: 400 })
    expect(context.fillText).not.toHaveBeenCalled()
  })
})
