import { useId } from 'react'
import type { ReactNode } from 'react'
import type { Device } from '@willowforms/core'

import { DraftInput } from './panels/DraftInput.js'
import type { DraftResult } from './panels/DraftInput.js'
import { Say, WordOption, useWording } from './words/Say.js'
import { word } from './words/words.js'

const MIN_SIZE = 100
const MAX_SIZE = 10000

const PAPER_SIZES = {
  letter: { label: word('fixedSize.letter'), width: 816, height: 1056 },
  legal: { label: word('fixedSize.legal'), width: 816, height: 1344 },
  a4: { label: word('fixedSize.a4'), width: 794, height: 1123 },
  a3: { label: word('fixedSize.a3'), width: 1123, height: 1587 },
}

export interface FixedCanvasSize {
  preset: keyof typeof PAPER_SIZES | 'custom'
  landscape: boolean
  width: number
  height: number
}

export const DEFAULT_FIXED_SIZE: FixedCanvasSize = {
  preset: 'letter',
  landscape: false,
  width: 816,
  height: 1056,
}

export function fixedDimensions(size: FixedCanvasSize): { width: number; height: number } {
  if (size.preset === 'custom') return { width: size.width, height: size.height }
  const paper = PAPER_SIZES[size.preset]
  return size.landscape
    ? { width: paper.height, height: paper.width }
    : { width: paper.width, height: paper.height }
}

export const deviceAtWidth = (width: number): Exclude<Device, 'any'> =>
  width < 768 ? 'mobile' : width < 1024 ? 'tablet' : 'desktop'

export function FixedCanvasControls({
  size,
  onChange,
}: {
  size: FixedCanvasSize
  onChange: (size: FixedCanvasSize) => void
}): ReactNode {
  const { say } = useWording()
  const id = useId()
  const dimensions = fixedDimensions(size)
  const commit = (axis: 'width' | 'height', draft: string): DraftResult => {
    const value = Math.round(Number(draft))
    // An empty or unreadable number box reports '', which is 0 here and so out of range.
    if (value < MIN_SIZE || value > MAX_SIZE) {
      return { ok: false, reason: word('fixedSize.outOfRange', { min: MIN_SIZE, max: MAX_SIZE }) }
    }
    onChange({ ...size, [axis]: value })
    return { ok: true }
  }
  return (
    <div className="fs-fixed-canvas" role="group" aria-label={say(word('fixedSize.group'))}>
      <label htmlFor={id + '-paper'}>
        <Say word={word('fixedSize.paper')} />
      </label>
      <select
        id={id + '-paper'}
        value={size.preset}
        onChange={(event) =>
          onChange({
            ...size,
            ...dimensions,
            preset: event.target.value as FixedCanvasSize['preset'],
          })
        }
      >
        {Object.entries(PAPER_SIZES).map(([value, paper]) => (
          <WordOption key={value} value={value} word={paper.label} />
        ))}
        <WordOption value="custom" word={word('fixedSize.custom')} />
      </select>
      {size.preset === 'custom' ? (
        <>
          {(['width', 'height'] as const).map((axis) => (
            <div key={axis} className="fs-fixed-canvas__size">
              <label htmlFor={id + '-' + axis}>
                <Say word={word(axis === 'width' ? 'fixedSize.width' : 'fixedSize.height')} />
              </label>
              <DraftInput
                id={id + '-' + axis}
                type="number"
                min={MIN_SIZE}
                max={MAX_SIZE}
                value={String(size[axis])}
                onCommit={(draft) => commit(axis, draft)}
              />
            </div>
          ))}
        </>
      ) : (
        <>
          <label htmlFor={id + '-orientation'}>
            <Say word={word('fixedSize.orientation')} />
          </label>
          <select
            id={id + '-orientation'}
            value={size.landscape ? 'landscape' : 'portrait'}
            onChange={(event) =>
              onChange({ ...size, landscape: event.target.value === 'landscape' })
            }
          >
            <WordOption value="portrait" word={word('fixedSize.portrait')} />
            <WordOption value="landscape" word={word('fixedSize.landscape')} />
          </select>
        </>
      )}
      <span>
        <Say word={word('fixedSize.dimensions', { ...dimensions })} />
      </span>
      <small>
        <Say word={word('fixedSize.hint')} />
      </small>
    </div>
  )
}
