import Alert from '@mui/material/Alert'
import AlertTitle from '@mui/material/AlertTitle'
import Box from '@mui/material/Box'
import Breadcrumbs from '@mui/material/Breadcrumbs'
import CircularProgress from '@mui/material/CircularProgress'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Checkbox from '@mui/material/Checkbox'
import Divider from '@mui/material/Divider'
import FormControl from '@mui/material/FormControl'
import FormControlLabel from '@mui/material/FormControlLabel'
import FormHelperText from '@mui/material/FormHelperText'
import FormLabel from '@mui/material/FormLabel'
import Radio from '@mui/material/Radio'
import RadioGroup, { useRadioGroup } from '@mui/material/RadioGroup'
import Switch from '@mui/material/Switch'
import LinearProgress from '@mui/material/LinearProgress'
import Link from '@mui/material/Link'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import type { TextFieldProps } from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { Children, useId } from 'react'
import type { ReactNode } from 'react'
import type { CSSObject, Theme } from '@mui/material/styles'
import { REPEATER_TEXT, SEVERITY_TEXT, STEP_TEXT, muiKit } from './definitions.js'
import { DensityTheme } from './DensityTheme.js'
import { FormDirection } from './FormDirection.js'
import { RestingTheme } from './RestingTheme.js'
import { hostRings, paletteOf } from './theme-parts.js'

import {
  isRecord,
  isRequired,
  itemLimits,
  jsonToString,
  optionEntry,
  optionValue,
  optionsWithItems,
  selectedOption,
  safeHref,
  safeImageSource,
  backgroundImageStyle,
  safeStyleValue,
} from '@willowforms/core'
import {
  autofillProps,
  bool,
  changed,
  fillText,
  headingLevel,
  inputType,
  num,
  numberAnswer,
  numberInputValue,
  requiredProps,
  str,
  useRowFocus,
} from '@willowforms/renderer'
import type { NodeRenderer, NodeRendererProps, RendererKit } from '@willowforms/renderer'

const px = (value: number): string => String(value) + 'px'

const GAP = 16
const COMPACT_GAP = 12

// MUI wires `aria-describedby` only when the field has an `id` and helper text, so an empty
// helper becomes a non-breaking space. The line also holds the space an error will take, so
// the form does not jump when one appears.
const message = (error: string | undefined, helper: string): string => error ?? (helper || ' ')

// MUI's `required` draws the label's asterisk, and also sets the input's own `required`, which
// would turn on the browser's validation beside the form's.
const requiredInput = (
  required: boolean,
): ReturnType<typeof requiredProps> & { required: false } => ({
  ...requiredProps(required),
  required: false,
})

const alertWhenError = (error: string | undefined): { role?: 'alert' } =>
  error ? { role: 'alert' } : {}

// MUI's own indicators, a ripple at 30% opacity or a primary-coloured border, change no pixel or
// too few to 3:1 against the unfocused control. The theme's text colour holds 3:1 against the
// theme's own surfaces, whatever its brand colours. A host theme that turns on MUI's
// `focusVisible` draws its own ring, so the kit draws none.
const focusText = (theme: Theme): string => paletteOf(theme).text.primary
const focusRing = (theme: Theme, offset: number): CSSObject =>
  hostRings(theme) ? {} : { outline: `2px solid ${focusText(theme)}`, outlineOffset: offset }
// Material UI 7 loops these for as long as they show, and 9 stops them only when the host's theme
// asks it to.
const STILL = '@media (prefers-reduced-motion: reduce)'
const STILL_RIPPLE = {
  [STILL]: { '& .MuiTouchRipple-root .MuiTouchRipple-childPulsate': { animation: 'none' } },
}

const RING_ON_FOCUS = (theme: Theme): CSSObject => ({
  '&.Mui-focusVisible': focusRing(theme, 2),
  ...STILL_RIPPLE,
})
// Inside the control's own box: its label starts at the box's edge.
const RING_INSIDE = (theme: Theme): CSSObject => ({
  '&.Mui-focusVisible': focusRing(theme, -2),
  ...STILL_RIPPLE,
})
// An outline would run through a floating label, so the field darkens its notched border, which
// the label interrupts. An invalid field keeps the error colour.
const FIELD_RING = (theme: Theme): CSSObject =>
  hostRings(theme)
    ? {}
    : {
        '& .MuiOutlinedInput-root.Mui-focused:not(.Mui-error) .MuiOutlinedInput-notchedOutline': {
          borderColor: focusText(theme),
        },
      }

function fieldLayout(
  props: NodeRendererProps['props'],
  error: string | undefined,
  required: boolean,
  defaultWidth: number,
): Pick<TextFieldProps, 'sx' | 'slotProps' | 'helperText' | 'required'> {
  const inline = bool(props['inlineLabel'])
  return {
    required,
    helperText: inline
      ? (error ?? str(props['helperText']))
      : message(error, str(props['helperText'])),
    sx: [
      FIELD_RING,
      inline && {
        display: 'grid',
        gridTemplateColumns: `minmax(0, 1fr) minmax(0, ${px(Math.max(40, num(props['inputWidth'], defaultWidth)))})`,
        alignItems: 'center',
        columnGap: '8px',
      },
    ],
    slotProps: {
      htmlInput: requiredInput(required),
      formHelperText: {
        ...alertWhenError(error),
        ...(inline ? { sx: { gridColumn: '1 / -1', marginLeft: 0 } } : {}),
      },
      ...(inline
        ? {
            input: { notched: false },
            inputLabel: {
              shrink: true,
              sx: {
                position: 'static',
                transform: 'none',
                fontSize: '13px',
                lineHeight: 1.25,
                whiteSpace: 'normal',
                maxWidth: 'none',
                overflow: 'visible',
              },
            },
          }
        : {}),
    },
  }
}

// Through `applyStyles`, because under a host's CSS variables theme `palette.mode` stays at the
// default scheme whichever one is showing.
const NATIVE_SCHEME = (theme: Theme): CSSObject => ({
  ...theme.applyStyles('light', { colorScheme: 'light' }),
  ...theme.applyStyles('dark', { colorScheme: 'dark' }),
})

function Screen({ props, nodeProps, children }: NodeRendererProps): ReactNode {
  return (
    <Box
      {...nodeProps}
      style={backgroundImageStyle(props)}
      sx={[
        {
          maxWidth: px(num(props['maxWidth'], 640)),
          mx: 'auto',
          p: 2,
          color: 'text.primary',
          bgcolor: 'background.default',
        },
        NATIVE_SCHEME,
      ]}
    >
      <Stack sx={{ gap: px(num(props['gap'], GAP)) }}>{children}</Stack>
    </Box>
  )
}

function StackNode({ props, nodeProps, children }: NodeRendererProps): ReactNode {
  const direction = props['direction'] === 'row' ? 'row' : 'column'
  return (
    <Stack
      {...nodeProps}
      style={backgroundImageStyle(props)}
      direction={direction}
      sx={{ gap: px(num(props['gap'], GAP)) }}
    >
      {children}
    </Stack>
  )
}

// `children` is already expanded: one entry per row up to the renderer's `MAX_ROWS`, or one
// placeholder row for an empty list on the canvas. Add or remove a row by writing the whole list.
function RepeaterNode({
  node,
  required = isRequired(node),
  itemLimits: limits = itemLimits(node),
  props,
  nodeProps,
  value,
  onChange,
  children,
  error,
}: NodeRendererProps): ReactNode {
  const id = useId()
  const messageId = id + '-message'
  const title = str(props['label'])
  const name = str(props['label'], node.dataKey ?? node.key)
  const rows = Array.isArray(value) ? value : []
  const renderedRows = Children.toArray(children)
  const { list, addButton, removing } = useRowFocus(rows.length)
  return (
    <Stack
      {...nodeProps}
      style={backgroundImageStyle(props)}
      direction="column"
      sx={{ gap: px(num(props['gap'], GAP)) }}
    >
      <Stack
        ref={list}
        role="group"
        {...(title ? { 'aria-labelledby': id + '-label' } : { 'aria-label': name })}
        direction="column"
        sx={{ gap: px(num(props['gap'], GAP)) }}
        aria-describedby={messageId}
      >
        {title && (
          <FormLabel component="div" id={id + '-label'} required={required}>
            {title}
          </FormLabel>
        )}
        {renderedRows.map((row, index) => (
          <Stack
            key={index}
            {...(index < rows.length && {
              role: 'group',
              'aria-label': fillText(str(props['rowName'], REPEATER_TEXT.rowName), {
                label: name,
                number: String(index + 1),
              }),
            })}
            sx={{ gap: 1, p: 1.5, border: 1, borderColor: 'divider', borderRadius: 1 }}
          >
            {row}
            {index < rows.length && (
              <Button
                type="button"
                size="small"
                sx={[{ alignSelf: 'flex-start' }, RING_ON_FOCUS]}
                disabled={rows.length <= limits.min}
                aria-label={fillText(str(props['removeName'], REPEATER_TEXT.removeName), {
                  label: name,
                  number: String(index + 1),
                })}
                onClick={(event) => {
                  removing(event.currentTarget)
                  onChange(rows.filter((_, other) => other !== index))
                }}
              >
                {str(props['removeText'], REPEATER_TEXT.removeText)}
              </Button>
            )}
          </Stack>
        ))}
      </Stack>
      <Button
        ref={addButton}
        type="button"
        size="small"
        sx={RING_ON_FOCUS}
        disabled={rows.length >= limits.max}
        onClick={() => onChange([...rows, {}])}
      >
        {fillText(str(props['addText'], REPEATER_TEXT.addText), { label: name })}
      </Button>
      <FormHelperText id={messageId} error={Boolean(error)} {...alertWhenError(error)}>
        {message(error, str(props['helperText']))}
      </FormHelperText>
    </Stack>
  )
}

function StepNode({ props, nodeProps, children, navigation }: NodeRendererProps): ReactNode {
  const positionId = useId()
  return (
    <Stack
      {...nodeProps}
      {...(navigation ? { role: 'group', 'aria-labelledby': positionId } : {})}
      style={backgroundImageStyle(props)}
      direction="column"
      sx={{ gap: px(num(props['gap'], GAP)) }}
    >
      {children}
      {navigation && (
        <Stack
          direction="row"
          sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}
        >
          <Button
            type="button"
            size="small"
            sx={RING_ON_FOCUS}
            disabled={!navigation.back}
            onClick={navigation.back}
          >
            {str(props['backText'], STEP_TEXT.backText)}
          </Button>
          <Typography id={positionId} component="span" variant="body2" aria-live="polite">
            {fillText(str(props['positionText'], STEP_TEXT.positionText), {
              number: String(navigation.position),
            })}
          </Typography>
          <Button
            type="button"
            size="small"
            variant="outlined"
            sx={RING_ON_FOCUS}
            disabled={!navigation.next}
            onClick={navigation.next}
          >
            {str(props['nextText'], STEP_TEXT.nextText)}
          </Button>
        </Stack>
      )}
    </Stack>
  )
}

function Heading({ props, nodeProps }: NodeRendererProps): ReactNode {
  return (
    <Typography {...nodeProps} variant={headingLevel(props['level'])}>
      {str(props['text'])}
    </Typography>
  )
}

// MUI draws a placeholder in the text colour at 0.42 opacity, about 2.6:1 on a light field.
const READABLE_PLACEHOLDER = {
  '& .MuiInputBase-input::placeholder': { color: 'text.secondary', opacity: 1 },
} as const

function TextFieldNode({
  node,
  required = isRequired(node),
  props,
  nodeProps,
  value,
  error,
  onChange,
  events,
}: NodeRendererProps): ReactNode {
  const id = useId()
  return (
    <TextField
      {...nodeProps}
      id={id}
      fullWidth
      label={str(props['label'])}
      placeholder={str(props['placeholder'])}
      {...autofillProps(props['autocomplete'])}
      sx={[READABLE_PLACEHOLDER, FIELD_RING]}
      multiline={bool(props['multiline'])}
      required={required}
      disabled={bool(props['disabled'])}
      value={jsonToString(value)}
      error={Boolean(error)}
      helperText={message(error, str(props['helperText']))}
      slotProps={{ formHelperText: alertWhenError(error), htmlInput: requiredInput(required) }}
      onBlur={() => events?.onBlur?.()}
      onFocus={() => events?.onFocus?.()}
      onChange={(e) => changed(onChange, events, e.target.value)}
    />
  )
}

function NumberFieldNode({
  node,
  required = isRequired(node),
  props,
  nodeProps,
  value,
  error,
  onChange,
  events,
}: NodeRendererProps): ReactNode {
  const id = useId()
  const layout = fieldLayout(props, error, required, 80)
  return (
    <TextField
      {...nodeProps}
      id={id}
      fullWidth
      type={inputType('number', value)}
      label={str(props['label'])}
      disabled={bool(props['disabled'])}
      value={numberInputValue(value)}
      error={Boolean(error)}
      {...layout}
      slotProps={{
        ...layout.slotProps,
        // The browser's default step of 1 calls every decimal invalid.
        htmlInput: { ...requiredInput(required), step: 'any' },
      }}
      onBlur={() => events?.onBlur?.()}
      onChange={(e) => changed(onChange, events, numberAnswer(e.target.value))}
    />
  )
}

function CheckboxNode({
  node,
  required = isRequired(node),
  props,
  nodeProps,
  value,
  error,
  onChange,
  events,
}: NodeRendererProps): ReactNode {
  const messageId = useId()
  return (
    <FormControl {...nodeProps} error={Boolean(error)} disabled={bool(props['disabled'])}>
      <FormControlLabel
        label={str(props['label'])}
        required={required}
        control={
          <Checkbox
            checked={bool(value)}
            sx={RING_INSIDE}
            slotProps={{
              input: {
                'aria-describedby': messageId,
                ...(error ? { 'aria-invalid': true } : {}),
                ...requiredInput(required),
              },
            }}
            onChange={(e) => changed(onChange, events, e.target.checked)}
          />
        }
      />
      <FormHelperText id={messageId} {...alertWhenError(error)}>
        {message(error, str(props['helperText']))}
      </FormHelperText>
    </FormControl>
  )
}

function SelectNode({
  node,
  required = isRequired(node),
  props,
  nodeProps,
  value,
  error,
  onChange,
  events,
}: NodeRendererProps): ReactNode {
  const raw = props['options']
  const options = Array.isArray(raw) ? raw : []
  const id = useId()
  const layout = fieldLayout(props, error, required, 120)
  return (
    <TextField
      {...nodeProps}
      id={id}
      select
      fullWidth
      {...autofillProps(props['autocomplete'])}
      label={str(props['label'])}
      disabled={bool(props['disabled'])}

      value={selectedOption(options, value)}
      error={Boolean(error)}
      {...layout}
      slotProps={{
        ...layout.slotProps,
        select: { SelectDisplayProps: requiredProps(required) },
      }}
      onChange={(e) => changed(onChange, events, optionValue(options, e.target.value))}
    >
      {}
      <MenuItem value="">{str(props['placeholder'], 'Choose…')}</MenuItem>
      {options.map((option, i) => {
        const { value: v, label } = optionEntry(option, i, options)
        return (
          <MenuItem key={String(i) + ':' + v} value={v}>
            {label}
          </MenuItem>
        )
      })}
    </TextField>
  )
}

function ButtonNode({ props, nodeProps, events }: NodeRendererProps): ReactNode {
  const variant = str(props['variant'], 'contained')
  const safe =
    variant === 'outlined' || variant === 'outline'
      ? 'outlined'
      : variant === 'text' || variant === 'plain'
        ? 'text'
        : 'contained'
  return (
    <Button
      {...nodeProps}
      variant={safe}
      sx={RING_ON_FOCUS}
      disabled={bool(props['disabled'])}
      onClick={() => events?.onClick?.()}
    >
      {str(props['text'], 'Button')}
    </Button>
  )
}

function Grid({ props, nodeProps, children }: NodeRendererProps): ReactNode {
  const fill = bool(props['fillWidth'])
  const columns = fill
    ? Math.max(1, Math.floor(num(props['columns'], 2)))
    : num(props['columns'], 2)
  const minWidth = fill
    ? Math.max(1, num(props['minColumnWidth'], 200))
    : num(props['minColumnWidth'], 200)
  const gap = fill ? Math.max(0, num(props['gap'], 16)) : num(props['gap'], 16)
  const track = fill
    ? `max(${minWidth}px, calc((100% - ${(columns - 1) * gap}px) / ${columns}))`
    : `${minWidth}px`
  return (
    <Box
      {...nodeProps}
      style={backgroundImageStyle(props)}
      sx={{
        display: 'grid',
        gridTemplateColumns: `repeat(auto-fit, minmax(min(${track}, 100%), 1fr))`,
        gap: px(gap),
        width: fill ? '100%' : undefined,
        minWidth: fill ? 0 : undefined,
        overflowWrap: fill ? 'anywhere' : undefined,
        '& > *': fill ? { minWidth: 0 } : undefined,
        maxWidth: !fill && columns > 0 ? px(columns * (minWidth + gap)) : undefined,
      }}
    >
      {children}
    </Box>
  )
}

function BoxNode({ props, nodeProps, children }: NodeRendererProps): ReactNode {
  return (
    <Box
      {...nodeProps}
      style={backgroundImageStyle(props)}
      sx={{
        padding: px(num(props['padding'], 16)),
        background: safeStyleValue(str(props['background'])),
        borderRadius: px(num(props['radius'], 0)),
      }}
    >
      {children}
    </Box>
  )
}

function CardNode({ props, nodeProps, density, children }: NodeRendererProps): ReactNode {
  const title = str(props['title'])
  const subtitle = str(props['subtitle'])
  const elevated = props['variant'] === 'elevated'
  return (
    <Card
      {...nodeProps}
      style={backgroundImageStyle(props)}
      variant={elevated ? 'elevation' : 'outlined'}
      elevation={elevated ? 2 : 0}
    >
      {(title || subtitle) && (
        <CardHeader
          {...(title ? { title } : {})}
          {...(subtitle ? { subheader: subtitle } : {})}

          slotProps={{ title: { variant: 'h6', component: 'h3' } }}
        />
      )}
      <CardContent>
        <Stack sx={{ gap: px(density === 'compact' ? COMPACT_GAP : GAP) }}>{children}</Stack>
      </CardContent>
    </Card>
  )
}

function TextNode({ props, nodeProps }: NodeRendererProps): ReactNode {
  const raw = props['variant']
  const variant = raw === 'small' ? 'body2' : raw === 'caption' ? 'caption' : 'body1'

  const rawAlign = props['align']
  const align = rawAlign === 'center' || rawAlign === 'end' ? rawAlign : 'start'
  return (
    <Typography {...nodeProps} variant={variant} sx={{ textAlign: align }}>
      {str(props['text'])}
    </Typography>
  )
}

function DividerNode({ props, nodeProps }: NodeRendererProps): ReactNode {
  const vertical = props['orientation'] === 'vertical'
  return (
    <Divider
      {...nodeProps}
      orientation={vertical ? 'vertical' : 'horizontal'}
      {...(vertical ? { flexItem: true } : {})}
    />
  )
}

function ImageNode({ props, nodeProps }: NodeRendererProps): ReactNode {
  const width = num(props['width'], 0)
  const rawFit = props['fit']
  const fit = rawFit === 'contain' || rawFit === 'fill' ? rawFit : 'cover'
  return (
    <Box
      {...nodeProps}
      component="img"
      src={safeImageSource(props['src'])}
      alt={str(props['alt'])}
      sx={{
        objectFit: fit,
        width: width > 0 ? px(width) : '100%',
        height: num(props['height'], 0) > 0 ? px(num(props['height'], 0)) : 'auto',
        maxWidth: '100%',
        minHeight: safeImageSource(props['src']) ? undefined : '80px',
        display: 'block',
      }}
    />
  )
}

function TextAreaNode({
  node,
  required = isRequired(node),
  props,
  nodeProps,
  value,
  error,
  onChange,
  events,
}: NodeRendererProps): ReactNode {
  const id = useId()
  return (
    <TextField
      {...nodeProps}
      id={id}
      fullWidth
      multiline
      rows={num(props['rows'], 4)}
      label={str(props['label'])}
      placeholder={str(props['placeholder'])}
      {...autofillProps(props['autocomplete'])}
      sx={[READABLE_PLACEHOLDER, FIELD_RING]}
      required={required}
      disabled={bool(props['disabled'])}
      value={jsonToString(value)}
      error={Boolean(error)}
      helperText={message(error, str(props['helperText']))}
      slotProps={{ formHelperText: alertWhenError(error), htmlInput: requiredInput(required) }}
      onBlur={() => events?.onBlur?.()}
      onFocus={() => events?.onFocus?.()}
      onChange={(e) => changed(onChange, events, e.target.value)}
    />
  )
}

function ButtonGroupNode({ props, nodeProps, children }: NodeRendererProps): ReactNode {
  const vertical = props['orientation'] === 'vertical'
  return (
    <Stack
      {...nodeProps}
      role="group"
      direction={vertical ? 'column' : 'row'}
      sx={{ alignItems: vertical ? 'stretch' : 'center', gap: px(8) }}
    >
      {children}
    </Stack>
  )
}

/*
 * Forced colours repaint every background in the page's own colour. Material UI draws a progress bar
 * with nothing else, and Material UI 7.0 a switch.
 */
const FORCED_SWITCH = {
  '@media (forced-colors: active)': {
    '& .MuiSwitch-thumb': {
      forcedColorAdjust: 'none',
      boxSizing: 'border-box',
      backgroundColor: 'CanvasText',
      border: '2px solid Canvas',
    },
    '& .Mui-disabled .MuiSwitch-thumb': { backgroundColor: 'GrayText' },
    // Doubled to outweigh the opacity Material UI gives a track that is on or disabled.
    '&& .MuiSwitch-switchBase + .MuiSwitch-track': {
      forcedColorAdjust: 'none',
      boxSizing: 'border-box',
      border: '1px solid CanvasText',
      backgroundColor: 'Canvas',
      opacity: 1,
    },
    '&& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { backgroundColor: 'Highlight' },
    '&& .MuiSwitch-switchBase.Mui-disabled + .MuiSwitch-track': { borderColor: 'GrayText' },
  },
}
const FORCED_LINEAR = {
  '@media (forced-colors: active)': {
    outline: '1px solid CanvasText',
    outlineOffset: '-1px',
    '& .MuiLinearProgress-bar': { forcedColorAdjust: 'none', backgroundColor: 'Highlight' },
  },
}

function SwitchNode({
  node,
  required = isRequired(node),
  props,
  nodeProps,
  value,
  error,
  onChange,
  events,
}: NodeRendererProps): ReactNode {
  const messageId = useId()
  return (
    <FormControl {...nodeProps} error={Boolean(error)} disabled={bool(props['disabled'])}>
      <FormControlLabel
        label={str(props['label'])}
        required={required}
        control={
          <Switch
            checked={bool(value)}
            // The focus lands on the thumb, which slides over the track, so the ring goes round
            // the whole switch, inside its box because the label starts at the box's edge.
            sx={(theme) => ({
              '&:has(.Mui-focusVisible)': hostRings(theme)
                ? {}
                : { ...focusRing(theme, -2), borderRadius: 999 },
              ...STILL_RIPPLE,
              ...FORCED_SWITCH,
            })}
            slotProps={{
              input: {
                // The oldest Material UI this kit supports leaves it a checkbox.
                role: 'switch',
                'aria-describedby': messageId,
                ...(error ? { 'aria-invalid': true } : {}),
                ...requiredInput(required),
              },
            }}
            onChange={(e) => changed(onChange, events, e.target.checked)}
          />
        }
      />
      <FormHelperText id={messageId} {...alertWhenError(error)}>
        {message(error, str(props['helperText']))}
      </FormHelperText>
    </FormControl>
  )
}

function RadioGroupNode({
  node,
  required = isRequired(node),
  props,
  nodeProps,
  value,
  error,
  onChange,
  events,
  children,
}: NodeRendererProps): ReactNode {
  const messageId = useId()
  const raw = props['options']
  const options = Array.isArray(raw) ? raw : []
  const listed = optionsWithItems(node, options)
  const selected = selectedOption(listed, value)
  const row = props['direction'] === 'row'

  return (
    <FormControl
      {...nodeProps}
      component="fieldset"
      error={Boolean(error)}
      disabled={bool(props['disabled'])}
    >
      <FormLabel component="legend" id={messageId + '-label'} required={required}>
        {str(props['label'])}
      </FormLabel>
      <RadioGroup
        aria-labelledby={messageId + '-label'}
        row={row}
        value={selected}
        aria-describedby={messageId}
        {...(error ? { 'aria-invalid': true } : {})}
        {...requiredProps(required)}
        onChange={(e) => changed(onChange, events, optionValue(listed, e.target.value))}
      >
        {options.map((option, i) => {
          const { value: v, label } = optionEntry(option, i, listed)
          return (
            <FormControlLabel
              // Index in the key: two options may declare the same value.
              key={String(i) + ':' + v}
              value={v}
              // Never checked for `''`: an unanswered group's value is `''` too.
              checked={v !== '' && selected === v}
              control={<Radio sx={RING_INSIDE} />}
              label={label}
            />
          )
        })}
        {children}
      </RadioGroup>
      <FormHelperText id={messageId} {...alertWhenError(error)}>
        {message(error, str(props['helperText']))}
      </FormHelperText>
    </FormControl>
  )
}

function RadioItemNode({ props, nodeProps }: NodeRendererProps): ReactNode {
  const group = useRadioGroup()
  const value = str(props['value'])

  return (
    <Box {...nodeProps}>
      <FormControlLabel
        value={value}
        checked={group ? value !== '' && group.value === value : false}
        // Never `false`, which would override the disabled state MUI inherits from the group.
        {...(!group || bool(props['disabled']) ? { disabled: true } : {})}
        control={<Radio sx={RING_INSIDE} />}
        label={str(props['label'])}
      />
    </Box>
  )
}

function DatePickerNode({
  node,
  required = isRequired(node),
  props,
  nodeProps,
  value,
  error,
  onChange,
  events,
}: NodeRendererProps): ReactNode {
  const id = useId()
  // A native date input: MUI's DatePicker needs `@mui/x-date-pickers` and a date library.
  return (
    <TextField
      {...nodeProps}
      id={id}
      fullWidth
      sx={FIELD_RING}
      type={inputType('date', value)}
      {...autofillProps(props['autocomplete'])}
      required={required}
      label={str(props['label'])}
      disabled={bool(props['disabled'])}
      value={jsonToString(value)}
      error={Boolean(error)}
      helperText={message(error, str(props['helperText']))}
      slotProps={{
        formHelperText: alertWhenError(error),
        // Without this the label sits on top of the browser's date placeholder.
        inputLabel: { shrink: true },
        htmlInput: {
          ...requiredInput(required),
          ...(str(props['min']) ? { min: str(props['min']) } : {}),
          ...(str(props['max']) ? { max: str(props['max']) } : {}),
        },
      }}
      onBlur={() => events?.onBlur?.()}
      onChange={(e) => changed(onChange, events, e.target.value || null)}
    />
  )
}

const VISUALLY_HIDDEN = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  margin: '-1px',
  padding: 0,
  border: 0,
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
} as const

function AlertNode({ props, nodeProps }: NodeRendererProps): ReactNode {
  const raw = props['severity']
  const severity =
    raw === 'success' || raw === 'warning' || raw === 'error' ? raw : ('info' as const)
  const title = str(props['title'])
  // Only an error is `role="alert"`: an authored alert is on screen from first
  // paint, and announcing them all would read every notice before the form.
  return (
    <Alert {...nodeProps} severity={severity} {...(severity === 'error' ? {} : { role: 'note' })}>
      <Box component="span" sx={VISUALLY_HIDDEN}>
        {str(props['severityText'], SEVERITY_TEXT[severity])}
      </Box>
      {title && <AlertTitle>{title}</AlertTitle>}
      {str(props['text'])}
    </Alert>
  )
}

// The still bar is the one Material UI 9 draws.
const STILL_LINEAR = {
  [STILL]: {
    '& .MuiLinearProgress-bar1': { animation: 'none', left: '30%', width: '40%' },
    '& .MuiLinearProgress-bar2': { animation: 'none', display: 'none' },
  },
}
const STILL_CIRCULAR = {
  [STILL]: { animation: 'none', '& .MuiCircularProgress-circle': { animation: 'none' } },
}

function ProgressNode({ props, nodeProps }: NodeRendererProps): ReactNode {
  const circular = props['variant'] === 'circular'

  const raw = props['value']
  const determinate = typeof raw === 'number' && Number.isFinite(raw)
  const value = determinate ? Math.min(100, Math.max(0, raw)) : 0
  const shared = {
    'aria-label': str(props['label'], 'Progress'),
    // The oldest Material UI this kit supports gives a circular one no bounds of its own.
    ...(determinate
      ? { variant: 'determinate' as const, value, 'aria-valuemin': 0, 'aria-valuemax': 100 }
      : {}),
  }
  return circular ? (
    <Box {...nodeProps}>
      <CircularProgress {...shared} {...(determinate ? {} : { sx: STILL_CIRCULAR })} />
    </Box>
  ) : (
    <Box {...nodeProps}>
      <LinearProgress {...shared} sx={{ ...FORCED_LINEAR, ...(determinate ? {} : STILL_LINEAR) }} />
    </Box>
  )
}

function LinkNode({ props, nodeProps, events }: NodeRendererProps): ReactNode {
  const href = safeHref(props['href'])
  const blank = props['target'] === 'blank'
  if (!href) {
    return (
      <Typography {...nodeProps} component="span">
        {str(props['text'], 'Link')}
      </Typography>
    )
  }
  return (
    <Link
      {...nodeProps}
      href={href}
      {...(blank ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      onClick={() => events?.onClick?.()}
    >
      {str(props['text'], 'Link')}
    </Link>
  )
}

function BreadcrumbsNode({ props, nodeProps }: NodeRendererProps): ReactNode {
  const raw = props['items']
  const items = Array.isArray(raw) ? raw : []
  const last = items.length - 1

  return (
    <Breadcrumbs
      {...nodeProps}
      aria-label={str(props['label'], 'Breadcrumb')}
      // Never collapsed (docs/spec/03-components.md, Breadcrumbs): MUI names its collapse
      // button in English.
      maxItems={Math.max(items.length, 1)}
    >
      {items.map((item, i) => {
        const entry = isRecord(item) ? item : undefined
        const text = typeof entry?.['label'] === 'string' ? entry['label'] : String(i + 1)
        const href = safeHref(entry?.['href'])
        return i === last || !href ? (
          <Typography
            key={text + ':' + String(i)}
            component="span"
            {...(i === last ? { 'aria-current': 'page' as const } : {})}
          >
            {text}
          </Typography>
        ) : (
          <Link key={text + ':' + String(i)} href={href}>
            {text}
          </Link>
        )
      })}
    </Breadcrumbs>
  )
}

const renderers: Record<string, NodeRenderer> = {
  Screen,
  Stack: StackNode,
  Step: StepNode,
  Repeater: RepeaterNode,
  Heading,
  TextField: TextFieldNode,
  NumberField: NumberFieldNode,
  Checkbox: CheckboxNode,
  Select: SelectNode,
  Button: ButtonNode,
  Grid,
  Box: BoxNode,
  Card: CardNode,
  Text: TextNode,
  Divider: DividerNode,
  Image: ImageNode,
  TextArea: TextAreaNode,
  ButtonGroup: ButtonGroupNode,
  Switch: SwitchNode,
  RadioGroup: RadioGroupNode,
  RadioItem: RadioItemNode,
  DatePicker: DatePickerNode,
  Alert: AlertNode,
  Progress: ProgressNode,
  Link: LinkNode,
  Breadcrumbs: BreadcrumbsNode,
}

export const muiRendererKit: RendererKit = {
  id: 'mui',
  renderers: Object.fromEntries(
    muiKit.components.map(({ type, defaultProps }) => {
      const Renderer = renderers[type]!
      return [
        type,
        function WithDefaults(input: NodeRendererProps): ReactNode {
          const props = { ...defaultProps, ...input.props }
          if (
            input.density === 'compact' &&
            input.props['gap'] === undefined &&
            defaultProps['gap'] !== undefined
          )
            props['gap'] = COMPACT_GAP
          const rendered = <Renderer {...input} props={props} />
          const density = input.props['density']
          const sized =
            density === 'compact' || density === 'comfortable' ? (
              <DensityTheme density={density}>{rendered}</DensityTheme>
            ) : (
              rendered
            )
          const dir = input.nodeProps.dir
          return (
            <RestingTheme>
              {dir === undefined ? (
                sized
              ) : (
                <FormDirection rtl={dir === 'rtl'}>{sized}</FormDirection>
              )}
            </RestingTheme>
          )
        },
      ]
    }),
  ),
}
