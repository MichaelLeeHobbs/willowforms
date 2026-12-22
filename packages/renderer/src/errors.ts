import type { FormError } from '@willowforms/core'
import { isRecord } from '@willowforms/core'

/** `FormErrors`, whose entries a host may also give as plain text. */
export type ShownErrors = Readonly<Record<string, string | Pick<FormError, 'message'>>>

export function errorAt(errors: ShownErrors, address: string): string | undefined {
  const error: unknown = Object.hasOwn(errors, address) ? errors[address] : undefined
  const text = isRecord(error) ? error['message'] : error
  return typeof text === 'string' ? text : undefined
}
