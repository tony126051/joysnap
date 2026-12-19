import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { clampToFrame, useBrushKeyboard } from './useBrushKeyboard'

function keyEvent(key: string, options: { shiftKey?: boolean } = {}) {
  return {
    key,
    shiftKey: options.shiftKey ?? false,
    preventDefault: vi.fn()
  } as unknown as React.KeyboardEvent<HTMLElement>
}

function renderBrushKeyboard(overrides: Partial<Parameters<typeof useBrushKeyboard>[0]> = {}) {
  return renderHook(() =>
    useBrushKeyboard({
      frameWidth: 100,
      frameHeight: 100,
      enabled: true,
      onStamp: vi.fn(),
      onSizeChange: vi.fn(),
      ...overrides
    })
  )
}

describe('clampToFrame', () => {
  it('clamps a point to the frame bounds', () => {
    expect(clampToFrame({ x: -10, y: 120 }, 100, 100)).toEqual({ x: 0, y: 100 })
  })
})

describe('useBrushKeyboard', () => {
  it('starts at the frame center', () => {
    const { result } = renderBrushKeyboard()
    expect(result.current.cursor).toEqual({ x: 50, y: 50 })
  })

  it('moves the cursor with arrow keys and clamps to the frame', () => {
    const { result } = renderBrushKeyboard()

    act(() => result.current.handleKeyDown(keyEvent('ArrowRight')))
    expect(result.current.cursor).toEqual({ x: 55, y: 50 })

    act(() => result.current.handleKeyDown(keyEvent('ArrowUp', { shiftKey: true })))
    expect(result.current.cursor).toEqual({ x: 55, y: 30 })

    for (let index = 0; index < 20; index += 1) {
      act(() => result.current.handleKeyDown(keyEvent('ArrowLeft')))
    }
    expect(result.current.cursor).toEqual({ x: 0, y: 30 })
  })

  it('stamps at the cursor on Enter and Space', () => {
    const onStamp = vi.fn()
    const { result } = renderBrushKeyboard({ onStamp })

    act(() => result.current.handleKeyDown(keyEvent('ArrowRight')))
    act(() => result.current.handleKeyDown(keyEvent('Enter')))
    expect(onStamp).toHaveBeenLastCalledWith({ x: 55, y: 50 })

    act(() => result.current.handleKeyDown(keyEvent(' ')))
    expect(onStamp).toHaveBeenLastCalledWith({ x: 55, y: 50 })
  })

  it('adjusts the brush size with brackets', () => {
    const onSizeChange = vi.fn()
    const { result } = renderBrushKeyboard({ onSizeChange })

    act(() => result.current.handleKeyDown(keyEvent(']')))
    expect(onSizeChange).toHaveBeenLastCalledWith(5)

    act(() => result.current.handleKeyDown(keyEvent('[')))
    expect(onSizeChange).toHaveBeenLastCalledWith(-5)
  })

  it('ignores keys when disabled', () => {
    const onStamp = vi.fn()
    const { result } = renderBrushKeyboard({ enabled: false, onStamp })

    act(() => result.current.handleKeyDown(keyEvent('Enter')))
    expect(onStamp).not.toHaveBeenCalled()
  })
})
