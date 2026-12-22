import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import TextField from '@mui/material/TextField'
import type { TextFieldProps } from '@mui/material/TextField'
import { useTheme } from '@mui/material/styles'

/** Takes a label out of MUI's floating position, where it is one line and cut to fit. */
const WRAPPED_LABEL = {
  position: 'static',
  transform: 'none',
  whiteSpace: 'normal',
  maxWidth: 'none',
  overflow: 'visible',
  overflowWrap: 'anywhere',
} as const

const INLINE_LABEL = { ...WRAPPED_LABEL, fontSize: '13px', lineHeight: 1.25 }

// The width adds nothing to what the field asks for: a wider field could fit the label again.
const LABEL_ABOVE = { ...WRAPPED_LABEL, width: 0, minWidth: '100%', mb: 0.5 }

/** The `max-width` MUI's outlined and filled styles give a label, resting or shrunk. */
const roomFor = (field: number, shrunk: boolean): number =>
  shrunk ? field * 1.33 - 32 : field - 24

/** How wide the label's text is on one line, whichever layout it is in. */
function lineWidth(label: HTMLElement): number {
  const before = label.style.cssText
  label.style.whiteSpace = 'nowrap'
  label.style.width = 'max-content'
  label.style.minWidth = '0'
  label.style.maxWidth = 'none'
  const width = label.offsetWidth
  label.style.cssText = before
  return width
}

export interface LabelledFieldProps extends Omit<
  TextFieldProps,
  'label' | 'slotProps' | 'variant'
> {
  label: string
  slotProps: Omit<NonNullable<TextFieldProps['slotProps']>, 'inputLabel'>
  /** Set when the label never rests inside the field. */
  shrink?: true
  /** Set when the label is laid out beside the field, where it wraps and never floats. */
  inline?: boolean
}

/** A TextField whose label moves above it, and wraps, while it is too long to float inside. */
export function LabelledField({
  label,
  slotProps,
  shrink,
  inline = false,
  ...props
}: LabelledFieldProps): ReactNode {
  const field = useRef<HTMLDivElement>(null)
  const text = useRef<HTMLLabelElement>(null)
  const [above, setAbove] = useState(false)
  const themeShrink = useTheme().components?.MuiInputLabel?.defaultProps?.shrink
  const shrunk = shrink ?? themeShrink ?? false

  useEffect(() => {
    const box = field.current
    const element = text.current
    if (inline || !box || !element || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      setAbove(lineWidth(element) >= Math.floor(roomFor(box.clientWidth, shrunk)))
    })
    observer.observe(box)
    // A web font that loads late changes the label and not the field.
    observer.observe(element)
    return () => {
      observer.disconnect()
    }
  }, [label, shrunk, inline])

  return (
    <TextField
      {...props}
      ref={field}
      label={label}
      slotProps={{
        ...slotProps,
        ...(inline || above ? { input: { notched: false } } : {}),
        inputLabel: {
          ref: text,
          ...(shrink || inline || above ? { shrink: true } : {}),
          ...(inline ? { sx: INLINE_LABEL } : above ? { sx: LABEL_ABOVE } : {}),
        },
      }}
    />
  )
}
