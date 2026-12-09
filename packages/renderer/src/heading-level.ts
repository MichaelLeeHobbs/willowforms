import { str } from './kit-props.js'

export type HeadingLevel = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'

// The list stays in the function body: the mutation run skips module-level code.
function isHeadingLevel(value: string): value is HeadingLevel {
  return ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(value)
}

/**
 * `level` is document data, and `createElement` builds whatever tag it is handed, `script` and
 * `iframe` included, so a kit draws only a level this returns.
 */
export const headingLevel = (value: unknown): HeadingLevel => {
  const asked = str(value)
  return isHeadingLevel(asked) ? asked : 'h2'
}
