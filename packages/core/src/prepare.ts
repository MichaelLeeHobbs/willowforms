import { MAX_CONTEXT_VALUES, contextValues, evaluatorKeys, missingContext } from './context.js'
import { loadDocument } from './document.js'
import { isRecord } from './guards.js'
import { rulesOf } from './nodes.js'
import { walk } from './tree.js'
import type { StructuralError } from './tree.js'
import type {
  ComponentNode,
  Condition,
  FormContext,
  FormData,
  FormDocument,
  FormErrors,
  JsonValue,
  Operand,
  PropValue,
} from './types.js'
import { submittedAcross, validateAcross } from './validation.js'
import type { EvalOptions, Evaluator } from './validation.js'

export interface PrepareOptions {
  /** From the server's own session, never from the request. `step` is filled in per step. */
  context?: FormContext | undefined
  /**
   * The one the browser is given. Without it, a document that needs one is refused. An expression
   * it throws on hides its component here too, so have it record a limit it hit, and refuse the
   * submission: see docs/spec/08-validation.md, "One call".
   */
  evaluate?: Evaluator | undefined
  /** Whose messages, and translated limits, to use. The document's default if it has no such one. */
  language?: string | undefined
}

/** Why a server cannot check every answer this document asks for. */
export type DocumentRefusal =
  | { reason: 'invalid'; errors: StructuralError[] }
  | { reason: 'too-many-steps'; limit: number }
  | { reason: 'unlisted-steps'; components: string[] }
  | { reason: 'missing-context'; paths: string[] }
  | { reason: 'needs-evaluator'; components: string[] }

export type SubmitResult = { ok: true; data: FormData } | { ok: false; errors: FormErrors }

export type PreparedDocument =
  | {
      ok: true
      document: FormDocument
      /**
       * Checks the answers on every step, then gives only the ones the form asked for. Anything
       * but an object reads as no answers at all.
       */
      submit: (answers: unknown) => SubmitResult
    }
  | { ok: false; refusal: DocumentRefusal }

/**
 * The whole server-side gate: loads a stored or received document, refuses one this server cannot
 * check in full, and otherwise checks submissions against it. Prepare it per request with that
 * respondent's context, and once when the document arrives, so nobody fills in a form whose submit
 * would be refused. See docs/spec/08-validation.md, "Server parity".
 */
export function prepareDocument(value: unknown, options: PrepareOptions = {}): PreparedDocument {
  const loaded = loadDocument(value)
  if (!loaded.ok) return refused({ reason: 'invalid', errors: loaded.errors })
  const { document } = loaded
  const { root } = document

  // `contextValues` stops at the limit, so a list that long may leave out steps nobody would check.
  const steps = contextValues(root, 'step')
  if (steps.length >= MAX_CONTEXT_VALUES) {
    return refused({ reason: 'too-many-steps', limit: MAX_CONTEXT_VALUES })
  }

  const unlisted = componentsOnUnlistedSteps(root)
  if (unlisted.length > 0) return refused({ reason: 'unlisted-steps', components: unlisted })

  const contexts: FormContext[] = steps.length
    ? [...steps, stepBeyond(steps)].map((step) => ({ ...options.context, step }))
    : [options.context ?? {}]
  const paths = [...new Set(contexts.flatMap((context) => missingContext(root, context)))]
  if (paths.length > 0) return refused({ reason: 'missing-context', paths })

  if (!options.evaluate) {
    const components = evaluatorKeys(root)
    if (components.length > 0) return refused({ reason: 'needs-evaluator', components })
  }

  const bundleOf = (language: string): Record<string, string> | undefined =>
    Object.hasOwn(document.translations, language) ? document.translations[language] : undefined
  const messages =
    bundleOf(options.language ?? document.defaultLanguage) ?? bundleOf(document.defaultLanguage)

  const submit = (answers: unknown): SubmitResult => {
    const data = isRecord(answers) ? (answers as FormData) : {}
    const { evaluate, assertSynchronous } = watched(options.evaluate)
    const scopes: EvalOptions[] = contexts.map((context) => ({ context, evaluate, messages }))

    const errors = validateAcross(root, data, scopes)
    const kept = Object.keys(errors).length > 0 ? undefined : submittedAcross(root, data, scopes)
    assertSynchronous()
    return kept ? { ok: true, data: kept } : { ok: false, errors }
  }
  return { ok: true, document, submit }
}

/** Stands for every step the document does not list, such as the ones a "step is not" rule shows. */
function stepBeyond(steps: JsonValue[]): string {
  // Stryker disable next-line StringLiteral: any name will do that the document does not list.
  let name = 'another step'
  while (steps.includes(name)) name += '.'
  return name
}

const readsInsideStep = (operand: Operand): boolean =>
  operand.kind === 'context' && operand.path.startsWith('step.')

const readsStep = (operand: Operand): boolean =>
  readsInsideStep(operand) || (operand.kind === 'context' && operand.path === 'step')

/** Whether the listed steps and one more cannot stand for every step this condition tells apart. */
function tellsUnlistedStepsApart(condition: Condition): boolean {
  switch (condition.op) {
    case 'and':
    case 'or':
      return condition.conditions.some(tellsUnlistedStepsApart)
    case 'not':
      return tellsUnlistedStepsApart(condition.condition)
    case 'in':
    case 'notIn':
      return readsInsideStep(condition.value)
    case 'eq':
    case 'ne': {
      const sides = [condition.left, condition.right]
      const againstLiteral = sides.some((operand) => operand.kind === 'literal')
      return sides.some(againstLiteral ? readsInsideStep : readsStep)
    }
    case 'gt':
    case 'gte':
    case 'lt':
    case 'lte':
      return readsStep(condition.left) || readsStep(condition.right)
    case 'empty':
    case 'notEmpty':
    case 'truthy':
    case 'falsy':
      return readsStep(condition.value)
  }
}

function componentsOnUnlistedSteps(root: ComponentNode): string[] {
  const found = (guard: PropValue | undefined): boolean =>
    guard?.kind === 'condition' && tellsUnlistedStepsApart(guard.condition)

  const keys: string[] = []
  walk(root, (node) => {
    if (found(node.renderWhen) || rulesOf(node).some((rule) => found(rule.when))) {
      keys.push(node.key)
    }
  })
  return keys
}

const refused = (refusal: DocumentRefusal): PreparedDocument => ({ ok: false, refusal })

/**
 * A promise is truthy, so an evaluator returning one would pass every custom rule. Core catches what
 * an evaluator throws, so this is noted on the way through and thrown once the walk is over.
 */
function watched(evaluate: Evaluator | undefined): {
  evaluate: Evaluator | undefined
  assertSynchronous: () => void
} {
  let promised = false
  return {
    evaluate:
      evaluate &&
      ((...call) => {
        const result: unknown = evaluate(...call)
        if (typeof (result as PromiseLike<unknown> | null | undefined)?.then === 'function') {
          promised = true
        }
        return result as ReturnType<Evaluator>
      }),
    assertSynchronous: () => {
      if (promised) throw new TypeError('The evaluator returned a promise; it must be synchronous.')
    },
  }
}
