/**
 * Demonstration server, not built to deploy: no auth and a JSON file for storage, deliberately.
 */

import { readFile, rename, writeFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import type { EvalOptions, FormContext, FormData, FormDocument } from '@willowforms/core'
import {
  MAX_CONDITION_DEPTH,
  MAX_CONTEXT_VALUES,
  MAX_TREE_DEPTH,
  contextValues,
  evaluatorKeys,
  isRecord,
  loadDocument,
  missingContext,
  submittedAcross,
  validateAcross,
} from '@willowforms/core'

const storePath = process.env['WILLOWFORMS_DEMO_STORE']
// Stryker disable next-line StringLiteral: tests name their own store, so they never touch this one.
const STORE = storePath ? pathToFileURL(storePath) : new URL('../forms.json', import.meta.url)

// Refuses a malformed PORT by name; Node's own `listen` error does not say where the value came from.
export function portOf(raw: string | undefined): number {
  if (raw === undefined) return 5181
  const port = Number(raw)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT is ' + JSON.stringify(raw) + ', which is not a port number.')
  }
  return port
}

const PORT = portOf(process.env['PORT'])

type Store = Record<string, unknown>

/**
 * Only a missing file is an empty store. A corrupt one is refused, or the next write would erase
 * every form.
 */
async function readStore(): Promise<Store> {
  let text: string
  try {
    // Stryker disable next-line StringLiteral: without it a Buffer comes back, which `JSON.parse` reads as UTF-8 too.
    text = await readFile(STORE, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return {}
    throw error
  }

  try {
    const parsed: unknown = JSON.parse(text)
    if (!isRecord(parsed)) {
      throw new Error('the store is not an object')
    }
    return parsed
  } catch (error) {
    throw new Error(
      'Refusing to read ' +
        fileURLToPath(STORE) +
        ': ' +
        (error instanceof Error ? error.message : String(error)) +
        '. Move it aside to start fresh.',
      { cause: error },
    )
  }
}

// In-process only: one server per store file, or writes are lost.
let working: Promise<unknown> = Promise.resolve()

/** Callers must already be inside `withStore`. */
async function writeStoreNow(store: Store): Promise<void> {
  /*
   * Temporary file and rename, because `writeFile` truncates first. Beside the store, because
   * `rename` is only atomic within one filesystem.
   */
  const temporary = new URL(STORE.href + '.tmp')
  // Compact: indentation grows with nesting depth, so a deep document would grow with its square.
  // Stryker disable next-line StringLiteral: a string is written as UTF-8 with or without the name.
  await writeFile(temporary, JSON.stringify(store), 'utf8')
  await rename(temporary, STORE)
}

/**
 * The read runs inside the chain too: chaining only the write lets overlapping requests read the
 * same version and lose one write. Decisions that depend on the store, such as a 404, belong in
 * `change` so they see the version about to be written.
 */
async function withStore<T>(
  change: (store: Store) => { next?: Store; result: T } | Promise<{ next?: Store; result: T }>,
): Promise<T> {
  const run = working.then(async () => {
    const store = await readStore()
    const { next, result } = await change(store)
    if (next) await writeStoreNow(next)
    return result
  })
  working = run.catch(() => undefined)
  return run
}

/** Host context comes from the server, never from the request. */
const contextFor = (): FormContext => ({ user: { role: 'guest' } })

type Refusal =
  | { error: string; limit: number }
  | { error: string; missing: string[] }
  | { error: string; components: string[] }

type Checked = { scopes: EvalOptions[]; refused?: never } | { refused: Refusal; scopes?: never }

/**
 * `docs/spec/08-validation.md` "Server parity": the scopes a submit is validated under, or why this
 * server cannot validate the document in full. Asked when a document is taken in, so nobody fills
 * in a form whose submit would be refused, and again on read for a store edited by hand.
 */
function checked(document: FormDocument): Checked {
  const context = contextFor()

  // From the document, never the request, so a client cannot skip a step.
  const steps = contextValues(document.root, 'step')

  // `contextValues` stops at the limit, so a document that reaches it may name steps never checked.
  if (steps.length >= MAX_CONTEXT_VALUES) {
    return {
      refused: {
        error: 'This form names more steps than this server will check',
        limit: MAX_CONTEXT_VALUES,
      },
    }
  }

  const messages = document.translations[document.defaultLanguage]
  const scopes = steps.length
    ? steps.map((step) => ({ context: { ...context, step }, messages }))
    : [{ context, messages }]

  // Per scope: the server fills in `step`, so the base context alone would refuse every wizard.
  const missing = [
    ...new Set(scopes.flatMap((scope) => missingContext(document.root, scope.context))),
  ]
  if (missing.length > 0) {
    return { refused: { error: 'This form reads context this server does not supply', missing } }
  }

  /*
   * No evaluator here, deliberately: a sandbox is the host's choice. Without one `isVisible` treats
   * a `computed` rule as hidden, which would skip fields the browser validated.
   */
  const needsEvaluator = evaluatorKeys(document.root)
  if (needsEvaluator.length > 0) {
    return {
      refused: {
        error: 'This form needs an expression evaluator and this server has none',
        components: needsEvaluator,
      },
    }
  }

  return { scopes }
}

interface Held {
  document: FormDocument
  scopes: EvalOptions[]
}

function loadedDocument(value: unknown): FormDocument | undefined {
  const loaded = loadDocument(value)
  // The store needs one thing loadDocument does not check: an id to key it by.
  if (!loaded.ok || loaded.document.id === '') return undefined
  return loaded.document
}

function storedDocument(value: unknown): Held | undefined {
  const document = loadedDocument(value)
  if (!document) return undefined
  const { scopes } = checked(document)
  return scopes && { document, scopes }
}

// Own properties only: `store[id]` would find inherited members such as `constructor`.
function ownValue(store: Store, id: string): unknown {
  return Object.hasOwn(store, id) ? store[id] : undefined
}

function held(store: Store, id: string): Held | undefined {
  return storedDocument(ownValue(store, id))
}

const app = new Hono()

/*
 * Answers only to this machine's own names. A browser judges an origin by the name in the address,
 * and any name can point at this address, so neither the loopback binding nor `cors` checks it.
 */
const OWN_NAMES = new Set(['localhost', '127.0.0.1'])

app.use(async (c, next) => {
  if (!OWN_NAMES.has(new URL(c.req.url).hostname)) {
    return c.json({ error: 'This server answers only at localhost or 127.0.0.1' }, 403)
  }
  return next()
})

/*
 * Named origins only. These routes have no authentication, and `cors()` defaults to `origin: '*'`,
 * which would let any page a developer visits change or delete their forms.
 */
app.use(
  '/api/*',
  cors({
    origin: ['http://localhost:5180', 'http://127.0.0.1:5180'],
    allowMethods: ['GET', 'PUT', 'DELETE', 'POST', 'OPTIONS'],
  }),
)

export const MAX_BODY = 1_000_000

/*
 * The deepest structure core walks: each level of the tree, and of an `and` or `or`, is two levels
 * of JSON (an object and its list), and a few more lead from a node to its deepest condition and a
 * literal in it. `JSON.parse` takes far deeper input than `JSON.stringify` can always write back.
 */
export const MAX_JSON_DEPTH = 2 * (MAX_TREE_DEPTH + MAX_CONDITION_DEPTH) + 16

export type BodyRefusal = 'too-large' | 'not-json' | 'too-deep'

export type BodyResult =
  { refused: BodyRefusal; value?: never } | { refused?: never; value: unknown }

async function bodyOf(c: {
  req: { text: () => Promise<string>; header: (name: string) => string | undefined; raw: Request }
}): Promise<BodyResult> {
  const text = await textOf(c)
  if (text === undefined) return { refused: 'too-large' }
  let parsed: unknown
  try {
    parsed = JSON.parse(text) as unknown
  } catch {
    return { refused: 'not-json' }
  }
  if (deeperThan(parsed, MAX_JSON_DEPTH)) return { refused: 'too-deep' }
  return { value: parsed }
}

function refusalOf(refused: BodyRefusal): { message: string; status: 400 | 413 } {
  if (refused === 'too-large') {
    return { message: 'Body is larger than 1 MB', status: 413 }
  }
  if (refused === 'too-deep') {
    return { message: 'JSON is nested deeper than this server will read', status: 400 }
  }
  return { message: 'Body is not valid JSON', status: 400 }
}

/**
 * Undefined past `MAX_BODY` bytes, stopping the stream there: `c.req.text()` would buffer the
 * whole body first.
 */
async function textOf(c: {
  req: { text: () => Promise<string>; header: (name: string) => string | undefined; raw: Request }
}): Promise<string | undefined> {
  // No header is NaN, which is never over the limit.
  if (Number(c.req.header('content-length')) > MAX_BODY) return undefined

  const stream = c.req.raw.body
  // No stream means an empty body, so this cannot exceed the limit.
  if (!stream) return await c.req.text()

  const chunks: Uint8Array[] = []
  let size = 0
  // Returning from inside the loop cancels the stream, so the rest is never pulled.
  for await (const value of stream) {
    size += value.byteLength
    if (size > MAX_BODY) return undefined
    chunks.push(value)
  }

  const joined = new Uint8Array(size)
  let at = 0
  for (const chunk of chunks) {
    joined.set(chunk, at)
    at += chunk.byteLength
  }
  return new TextDecoder().decode(joined)
}

// Iterative, because the input may be nested deeper than a recursive walk can go.
function deeperThan(value: unknown, limit: number): boolean {
  const stack: { value: unknown; depth: number }[] = [{ value, depth: 0 }]

  for (let top = stack.pop(); top !== undefined; top = stack.pop()) {
    if (top.depth > limit) return true

    // `Object.values` lists an array's items too.
    const held = top.value
    if (held !== null && typeof held === 'object') {
      for (const item of Object.values(held)) stack.push({ value: item, depth: top.depth + 1 })
    }
  }

  return false
}

app.get('/api/forms', async (c) => {
  const store = await readStore()

  const rows = Object.values(store).flatMap((value) => {
    const found = storedDocument(value)
    return found ? [{ id: found.document.id, name: found.document.name }] : []
  })

  return c.json(rows)
})

app.get('/api/forms/:id', async (c) => {
  const found = held(await readStore(), c.req.param('id'))
  return found ? c.json(found.document) : c.json({ error: 'Not found' }, 404)
})

app.put('/api/forms/:id', async (c) => {
  const body = await bodyOf(c)
  if (body.refused) {
    const { message, status } = refusalOf(body.refused)
    return c.json({ error: message }, status)
  }

  const loaded = loadDocument(body.value)
  if (!loaded.ok) return c.json({ error: 'Invalid document', errors: loaded.errors }, 422)

  const document = loaded.document

  if (document.id !== c.req.param('id')) {
    return c.json({ error: 'The document id must match the one in the URL' }, 422)
  }

  const { refused } = checked(document)
  if (refused) return c.json(refused, 422)

  await withStore((store) => {
    // External document ids are stored as data keys, never as prototype operations.
    const next: Store = Object.assign(Object.create(null) as Store, store)
    next[c.req.param('id')] = document
    return { next, result: undefined }
  })
  return c.json({ ok: true })
})

app.delete('/api/forms/:id', async (c) => {
  const id = c.req.param('id')

  // A document this server cannot validate is still deleted: deleting it is how it leaves the store.
  const found = await withStore((store) => {
    // Stryker disable next-line ObjectLiteral: an absent `result` is as falsy as `false`.
    if (!loadedDocument(ownValue(store, id))) return { result: false }

    const next: Store = Object.assign(Object.create(null) as Store, store)
    delete next[id]
    return { next, result: true }
  })

  if (!found) return c.json({ error: 'Not found' }, 404)
  return c.json({ ok: true })
})

app.post('/api/forms/:id/submit', async (c) => {
  const found = held(await readStore(), c.req.param('id'))
  if (!found) return c.json({ error: 'Not found' }, 404)
  const { document, scopes } = found

  const body = await bodyOf(c)
  if (body.refused) {
    const { message, status } = refusalOf(body.refused)
    return c.json({ error: message }, status)
  }
  if (!isRecord(body.value)) {
    return c.json({ error: 'Send a JSON object of answers' }, 400)
  }

  const data = body.value as FormData
  const errors = validateAcross(document.root, data, scopes)
  if (Object.keys(errors).length > 0) return c.json({ ok: false, errors }, 422)

  const submitted = submittedAcross(document.root, data, scopes)
  return c.json({ ok: true, received: submitted })
})

export { app }

const SHUTDOWN_GRACE = 5000

export const stopper =
  (server: { close: (done: () => void) => void }, exit: () => void) =>
  (signal: string): void => {
    console.log('WillowForms demo server stopping on ' + signal)
    server.close(exit)

    setTimeout(exit, SHUTDOWN_GRACE).unref()
  }

// Stryker disable all: runs only when started as a process, and tests import `app` instead.
const entry = process.argv[1]
if (entry !== undefined && import.meta.url === pathToFileURL(entry).href) {
  // Loopback only, with `OWN_NAMES`: the store has no authentication.
  const server = serve({ fetch: app.fetch, port: PORT, hostname: '127.0.0.1' })
  console.log('WillowForms demo server on http://localhost:' + String(PORT))

  const stop = stopper(server, () => process.exit(0))

  process.on('SIGTERM', () => stop('SIGTERM'))
  process.on('SIGINT', () => stop('SIGINT'))
}
// Stryker restore all
