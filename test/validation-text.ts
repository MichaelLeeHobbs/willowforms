/**
 * Core's validators, reporting each error's message alone, for tests about which answers fail
 * and what a respondent reads. A test about codes, limits or compared fields calls core's own.
 */

import * as core from '@willowforms/core'
import type { FormErrors, ValidationKey } from '@willowforms/core'

/** A rule's default message as a respondent reads it, with its limit written in. */
export const defaultText = (key: ValidationKey, limit: number): string =>
  core.DEFAULT_MESSAGES[key].replace('{limit}', String(limit))

const textOf = (errors: FormErrors): Record<string, string> =>
  Object.fromEntries(Object.entries(errors).map(([address, error]) => [address, error.message]))

export const applyRule = (...args: Parameters<typeof core.applyRule>): string | undefined =>
  core.applyRule(...args)?.message

export const validateField = (...args: Parameters<typeof core.validateField>): string | undefined =>
  core.validateField(...args)?.message

export const validateForm = (
  ...args: Parameters<typeof core.validateForm>
): Record<string, string> => textOf(core.validateForm(...args))

export const validateAcross = (
  ...args: Parameters<typeof core.validateAcross>
): Record<string, string> => textOf(core.validateAcross(...args))
