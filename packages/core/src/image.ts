import type { JsonValue } from './types.js'
import { safeHref } from './json.js'

export const MAX_EMBEDDED_IMAGE_BYTES = 2 * 1024 * 1024
/** What each accepted format's bytes start with, as `atob` reads them. */
const SIGNATURE = /^(?:\x89PNG\r\n|\xff\xd8\xff|GIF8[79]a|RIFF[^]{4}WEBP)/
const RASTER = /^data:image\/(png|jpeg|gif|webp);base64,([A-Za-z0-9+/]*={0,2})$/i

/** Image contexts accept web addresses and bounded embedded rasters, never navigation schemes. */
export function safeImageSource(value: JsonValue | undefined): string | undefined {
  if (typeof value !== 'string') return undefined
  const source = value.trim()
  if (source.includes('\\')) return undefined
  if (/^data:/i.test(source)) {
    if (source.length > Math.ceil(MAX_EMBEDDED_IMAGE_BYTES / 3) * 4 + 40) return undefined
    const match = RASTER.exec(source)
    const data = match?.[2]
    if (!data || data.length % 4 !== 0) return undefined
    // The declared type is only a claim, and a browser draws whatever format the bytes are. Sixteen
    // characters are the twelve bytes the longest signature needs.
    // Stryker disable next-line MethodExpression: decoding all of it gives the same answer, slower.
    if (!SIGNATURE.test(atob(data.slice(0, 16)))) return undefined
    const size = (data.length / 4) * 3 - (data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0)
    return size <= MAX_EMBEDDED_IMAGE_BYTES ? source : undefined
  }
  const safe = safeHref(source)
  return safe && (!/^[a-z][a-z0-9+.-]*:/i.test(safe) || /^https?:/i.test(safe)) ? safe : undefined
}
