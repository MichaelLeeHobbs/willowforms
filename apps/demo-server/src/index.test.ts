// Calls the real routes through `app.request`; never re-implement a route here.

import type * as FsPromises from 'node:fs/promises'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ComponentNode, Condition, FormDocument, JsonValue } from '@willowforms/core'
import { MAX_CONDITION_DEPTH, MAX_CONTEXT_VALUES, MAX_TREE_DEPTH } from '@willowforms/core'

import { expectConsoleError } from '../../../test/console-errors.js'

// Set by a test to make the next write stop half way, as a full disk would.
const failNextWrite = vi.hoisted(() => ({ armed: false }))

vi.mock('node:fs/promises', async (importOriginal) => {
  const actual = await importOriginal<typeof FsPromises>()
  return {
    ...actual,
    writeFile: async (...args: Parameters<typeof actual.writeFile>): Promise<void> => {
      if (!failNextWrite.armed) return await actual.writeFile(...args)
      failNextWrite.armed = false
      // The store writes text.
      const text = args[1] as string
      await actual.writeFile(args[0], text.slice(0, text.length / 2), 'utf8')
      throw Object.assign(new Error('ENOSPC: no space left on device, write'), { code: 'ENOSPC' })
    },
  }
})

/*
 * Set before a dynamic import: `index.ts` reads it at module scope, and a static import would be
 * hoisted above this.
 */
const directory = await mkdtemp(join(tmpdir(), 'willowforms-demo-'))
const store = join(directory, 'forms.json')
process.env['WILLOWFORMS_DEMO_STORE'] = store

const FORM: FormDocument = {
  version: '1',
  id: 'deep',
  name: 'Deep',
  root: {
    key: 'root',
    type: 'Screen',
    props: {},
    children: [
      {
        key: 'answers',
        type: 'TextField',
        props: {},
        schema: { type: 'array', validations: [] },
      },
      {
        key: 'name',
        type: 'TextField',
        props: {},
        schema: { type: 'string', validations: [{ key: 'required' }] },
      },
    ],
  },
  actions: {},
  languages: [{ code: 'en', dialect: 'US', name: 'English', bidi: 'ltr' }],
  defaultLanguage: 'en-US',
  translations: {},
  settings: {},
}

await writeFile(store, JSON.stringify({ deep: FORM }), 'utf8')

const { MAX_BODY, MAX_JSON_DEPTH, app, portOf, stopper } = await import('./index.js')

afterAll(async () => {
  await rm(directory, { recursive: true, force: true })
})

const restore = async (): Promise<void> => {
  await writeFile(store, JSON.stringify({ deep: FORM }), 'utf8')
}

const storedIds = async (): Promise<string[]> =>
  Object.keys(JSON.parse(await readFile(store, 'utf8')) as Record<string, unknown>)

const restoreAroundEach = (): void => {
  beforeEach(restore)
  afterEach(restore)
}

const send = async (path: string, method: string, body: string): Promise<Response> =>
  await app.request(path, {
    method,
    headers: { 'content-type': 'application/json' },
    body,
  })

const put = async (id: string, document: unknown): Promise<Response> =>
  await send('/api/forms/' + id, 'PUT', JSON.stringify(document))

const submit = async (body: string): Promise<Response> =>
  await send('/api/forms/deep/submit', 'POST', body)

const deepBody = (n: number): string =>
  '{"answers":' + '['.repeat(n) + '1' + ']'.repeat(n) + ',"name":"Ada"}'

describe('a body nested deeper than anything will walk', () => {
  it('answers rather than throwing, at 200 KB', async () => {
    // V8's `JSON.parse` accepts this depth; a recursive walk or `JSON.stringify` would throw.
    const response = await submit(deepBody(100_000))

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({
      error: 'JSON is nested deeper than this server will read',
    })
  })

  it('refuses past the deepest document core reads, not at the depth V8 stops writing', async () => {
    const tooDeep = await submit(deepBody(MAX_JSON_DEPTH))
    expect(tooDeep.status).toBe(400)
    expect(await tooDeep.json()).toEqual({
      error: 'JSON is nested deeper than this server will read',
    })

    const deepest = await submit(deepBody(MAX_JSON_DEPTH - 1))
    expect(await deepest.json()).not.toEqual({
      error: 'JSON is nested deeper than this server will read',
    })
  })

  it('still takes a body a form would actually send', async () => {
    const response = await submit('{"answers":[[1,2],[3]],"name":"Ada"}')

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      ok: true,
      received: { answers: [[1, 2], [3]], name: 'Ada' },
    })
  })

  it('still reports a missing required answer', async () => {
    const response = await submit('{"answers":[]}')

    expect(response.status).toBe(422)
  })

  it('takes an answer a form cleared to null', async () => {
    const response = await submit('{"answers":null,"name":"Ada"}')

    expect(response.status).toBe(200)
  })
})

describe('a submit that is not a JSON object of answers', () => {
  it.each(['[1,2]', '"Ada"', '5', 'null'])('is a 400: %s', async (body) => {
    const response = await submit(body)

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'Send a JSON object of answers' })
  })

  it('is a 400, not a failure, when there is no body at all', async () => {
    const response = await app.request('/api/forms/deep/submit', { method: 'POST' })

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'Body is not valid JSON' })
  })
})

describe('the PORT the server is started on', () => {
  it('is 5181 when none is named', () => {
    expect(portOf(undefined)).toBe(5181)
  })

  it.each(['1', '8080', '65535'])('takes %s', (raw) => {
    expect(portOf(raw)).toBe(Number(raw))
  })

  it.each(['0', '65536', '80.5', 'http', '', '-1'])('refuses %j by name', (raw) => {
    expect(() => portOf(raw)).toThrow(
      'PORT is ' + JSON.stringify(raw) + ', which is not a port number.',
    )
  })

  it('is read from the environment when the server loads', async () => {
    vi.stubEnv('PORT', 'http')
    vi.resetModules()
    try {
      await expect(import('./index.js')).rejects.toThrow('PORT is "http"')
    } finally {
      vi.unstubAllEnvs()
      vi.resetModules()
    }
  })
})

describe('a document nested as deep as core reads', () => {
  const guard = (depth: number): Condition =>
    depth === 0
      ? { op: 'eq', left: { kind: 'literal', value: 1 }, right: { kind: 'literal', value: 1 } }
      : { op: 'and', conditions: [guard(depth - 1)] }

  // The leaf sits at `treeDepth` and carries the deepest condition core reads, as a rule's guard.
  const nested = (treeDepth: number): FormDocument => {
    let node: ComponentNode = {
      key: 'leaf',
      type: 'TextField',
      props: {},
      schema: {
        type: 'string',
        validations: [
          { key: 'required', when: { kind: 'condition', condition: guard(MAX_CONDITION_DEPTH) } },
        ],
      },
    }
    for (let depth = treeDepth - 1; depth >= 1; depth -= 1) {
      node = { key: 'box' + String(depth), type: 'Box', props: {}, children: [node] }
    }
    return {
      ...FORM,
      id: 'nested',
      root: { key: 'root', type: 'Screen', props: {}, children: [node] },
    }
  }

  restoreAroundEach()

  it('is stored and served at the tree limit', async () => {
    expect((await put('nested', nested(MAX_TREE_DEPTH))).status).toBe(200)

    const read = await app.request('/api/forms/nested')
    expect(read.status).toBe(200)
    expect(await read.json()).toEqual(nested(MAX_TREE_DEPTH))
  })

  it('takes about as much room in the store as it did in the request', async () => {
    const body = JSON.stringify(nested(MAX_TREE_DEPTH))
    expect((await send('/api/forms/nested', 'PUT', body)).status).toBe(200)

    const held = await readFile(store, 'utf8')
    expect(held.length).toBeLessThan(2 * body.length)
  })

  it('is refused by core, not by its JSON depth, one level past the tree limit', async () => {
    const response = await put('nested', nested(MAX_TREE_DEPTH + 1))

    expect(response.status).toBe(422)
    const body = (await response.json()) as { errors: { message: string }[] }
    expect(body.errors.map((e) => e.message)).toContain(
      'root' +
        '.children[0]'.repeat(MAX_TREE_DEPTH + 1) +
        ' is nested deeper than this library will walk.',
    )
  })
})

describe('localized validation messages', () => {
  restoreAroundEach()

  it('uses the document default-language bundle on submit', async () => {
    const localized: FormDocument = {
      ...FORM,
      id: 'localized',
      root: {
        ...FORM.root,
        children: [
          {
            key: 'name',
            type: 'TextField',
            props: {},
            schema: {
              type: 'string',
              validations: [{ key: 'required', message: { kind: 'i18n', key: 'name_required' } }],
            },
          },
        ],
      },
      translations: { 'en-US': { name_required: 'Please enter your name.' } },
    }
    const saved = await app.request('/api/forms/localized', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(localized),
    })
    expect(saved.status).toBe(200)

    const response = await app.request('/api/forms/localized/submit', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{}',
    })

    expect(response.status).toBe(422)
    expect(await response.json()).toEqual({
      ok: false,
      errors: { name: { code: 'required', message: 'Please enter your name.' } },
    })
  })
})

describe('two documents stored at once', () => {
  const formNamed = (id: string): FormDocument => ({ ...FORM, id, name: id })

  const save = (id: string): Promise<Response> => put(id, formNamed(id))

  restoreAroundEach()

  it('keeps both', async () => {
    const [first, second] = await Promise.all([save('one'), save('two')])

    expect(first.status).toBe(200)
    expect(second.status).toBe(200)

    const listed = (await (await app.request('/api/forms')).json()) as { id: string }[]
    const held = new Set(listed.map((row) => row.id))
    expect(
      ['one', 'two'].filter((id) => !held.has(id)),
      'one write replaced the other',
    ).toEqual([])
  })

  it('keeps all of a larger burst', async () => {
    // Ten, because two requests can pass by luck when their reads happen to be ordered.
    const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j']
    await Promise.all(ids.map(save))

    const listed = (await (await app.request('/api/forms')).json()) as { id: string }[]
    const held = new Set(listed.map((row) => row.id))
    expect(
      ids.filter((id) => !held.has(id)),
      'writes were lost',
    ).toEqual([])
  }, 15_000)

  it('still refuses to delete an id nobody holds', async () => {
    const response = await app.request('/api/forms/nothing-here', { method: 'DELETE' })
    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ error: 'Not found' })
  })
})

describe('what a client reads back from each route', () => {
  restoreAroundEach()

  it('is { ok: true } from a PUT that stored the document', async () => {
    const response = await put('saved', { ...FORM, id: 'saved' })

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: true })
  })

  it('is { ok: true } from a DELETE that removed the document', async () => {
    const response = await app.request('/api/forms/deep', { method: 'DELETE' })

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: true })
    expect(await storedIds()).toEqual([])
  })

  it('is Not found from a GET for an id nobody holds', async () => {
    const response = await app.request('/api/forms/nothing-here')

    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ error: 'Not found' })
  })
})

describe('the name a request is addressed to', () => {
  restoreAroundEach()

  const at = (host: string, method = 'GET'): Response | Promise<Response> =>
    app.request(new Request('http://' + host + '/api/forms/deep', { method }))

  it.each(['localhost', '127.0.0.1', 'localhost:5181', '127.0.0.1:9000'])(
    'is answered at %s',
    async (host) => {
      expect((await at(host)).status).toBe(200)
    },
  )

  it.each(['forms.example', 'localhost.example:5181', '127.0.0.1.example'])(
    'is refused at %s, and nothing is changed',
    async (host) => {
      const response = await at(host, 'DELETE')

      expect(response.status).toBe(403)
      expect(await response.json()).toEqual({
        error: 'This server answers only at localhost or 127.0.0.1',
      })
      expect(await storedIds()).toEqual(['deep'])
    },
  )
})

describe('a body larger than the limit', () => {
  const chunk = new TextEncoder().encode('x'.repeat(64 * 1024))
  const total = 64

  // A high-water mark of 0, so a chunk is pulled only when the server reads one.
  const submitStreamed = async (
    headers: Record<string, string>,
  ): Promise<{ response: Response; pulled: number; cancelled: boolean }> => {
    let pulled = 0
    let cancelled = false
    const body = new ReadableStream<Uint8Array>(
      {
        pull(controller) {
          if (pulled >= total) {
            controller.close()
            return
          }
          pulled += 1
          controller.enqueue(chunk)
        },
        cancel() {
          cancelled = true
        },
      },
      { highWaterMark: 0 },
    )

    const response = await app.request(
      new Request('http://localhost/api/forms/deep/submit', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body,
        // Required by undici for a streaming request body.
        duplex: 'half',
      } as RequestInit & { duplex: 'half' }),
    )
    return { response, pulled, cancelled }
  }

  it('is refused on the declared length, before it is read', async () => {
    const { response, pulled } = await submitStreamed({
      'content-length': String(chunk.byteLength * total),
    })

    expect(response.status).toBe(413)
    expect(pulled, 'the body was read although its declared length is over the limit').toBe(0)
  })

  it('stops reading the stream rather than buffering it and then declining', async () => {
    const { response, pulled, cancelled } = await submitStreamed({})

    expect(response.status).toBe(413)
    expect(pulled, 'the whole body was read before it was declined').toBeLessThan(total)
    expect(cancelled, 'the sender was left to keep sending').toBe(true)
  })

  it('still takes a body of an ordinary size', async () => {
    const response = await submit('{"answers":[],"name":"Ada"}')
    expect(response.status).toBe(200)
  })
})

describe('a body at the size limit', () => {
  // Valid answers of exactly `bytes` bytes, the name padded to fill them.
  const answersOf = (bytes: number): string => {
    const shell = '{"answers":[],"name":""}'
    return '{"answers":[],"name":"' + 'A'.repeat(bytes - shell.length) + '"}'
  }

  // `app.request` sends no Content-Length of its own, and a client sending a whole body does.
  const submitDeclared = async (body: string): Promise<Response> =>
    await app.request('/api/forms/deep/submit', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'content-length': String(new TextEncoder().encode(body).byteLength),
      },
      body,
    })

  const submitUndeclared = async (body: string): Promise<Response> => {
    const bytes = new TextEncoder().encode(body)
    const size = 64 * 1024
    let at = 0
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (at >= bytes.byteLength) {
          controller.close()
          return
        }
        controller.enqueue(bytes.slice(at, at + size))
        at += size
      },
    })
    return await app.request(
      new Request('http://localhost/api/forms/deep/submit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: stream,
        duplex: 'half',
      } as RequestInit & { duplex: 'half' }),
    )
  }

  it('takes an ordinary body that declares its length', async () => {
    const response = await submitDeclared('{"answers":[],"name":"Ada"}')

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: true, received: { answers: [], name: 'Ada' } })
  })

  it.each([
    ['declared', submitDeclared],
    ['streamed without a declared length', submitUndeclared],
  ])('takes exactly the limit, %s', async (_how, send) => {
    const response = await send(answersOf(MAX_BODY))

    expect(response.status).toBe(200)
  })

  it.each([
    ['declared', submitDeclared],
    ['streamed without a declared length', submitUndeclared],
  ])('refuses one byte past the limit, %s', async (_how, send) => {
    const response = await send(answersOf(MAX_BODY + 1))

    expect(response.status).toBe(413)
    expect(await response.json()).toEqual({ error: 'Body is larger than 1 MB' })
  })
})

describe('a form with two steps', () => {
  const step = (name: string, children: ComponentNode[]): ComponentNode => ({
    key: 'step' + name.charAt(0).toUpperCase() + name.slice(1),
    type: 'Box',
    props: {},
    renderWhen: {
      kind: 'condition',
      condition: {
        op: 'eq',
        left: { kind: 'context', path: 'step' },
        right: { kind: 'literal', value: name },
      },
    },
    children,
  })

  const wizard: FormDocument = {
    ...FORM,
    id: 'wizard',
    root: {
      key: 'root',
      type: 'Screen',
      props: {},
      children: [
        step('who', [
          {
            key: 'name',
            type: 'TextField',
            props: {},
            schema: { type: 'string', validations: [] },
          },
        ]),
        step('where', [
          {
            key: 'city',
            type: 'TextField',
            props: {},
            schema: { type: 'string', validations: [] },
          },
        ]),
      ],
    },
  }

  const submitToWizard = async (body: string): Promise<Response> => {
    expect((await put('wizard', wizard)).status, 'the form was not stored').toBe(200)
    return await send('/api/forms/wizard/submit', 'POST', body)
  }

  restoreAroundEach()

  it('echoes the answers from every step, not only the first', async () => {
    const response = await submitToWizard(JSON.stringify({ name: 'Ada', city: 'Ely' }))

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: true, received: { name: 'Ada', city: 'Ely' } })
  })

  it('still leaves out an answer to a question the form is not asking', async () => {
    const response = await submitToWizard(
      JSON.stringify({ name: 'Ada', city: 'Ely', leftover: 'x' }),
    )

    expect(await response.json()).toEqual({ ok: true, received: { name: 'Ada', city: 'Ely' } })
  })
})

describe('the steps a form names', () => {
  const step = (index: number, id: JsonValue, children: ComponentNode[] = []): ComponentNode => ({
    key: 'step' + String(index),
    type: 'Step',
    props: {},
    renderWhen: {
      kind: 'condition',
      condition: {
        op: 'eq',
        left: { kind: 'context', path: 'step' },
        right: { kind: 'literal', value: id },
      },
    },
    children,
  })

  const required = (key: string): ComponentNode => ({
    key,
    type: 'TextField',
    props: {},
    schema: { type: 'string', validations: [{ key: 'required' }] },
  })

  const withSteps = (steps: ComponentNode[]): FormDocument => ({
    ...FORM,
    id: 'stepped',
    root: { key: 'root', type: 'Screen', props: {}, children: steps },
  })

  const submitTo = async (document: FormDocument, body: string): Promise<Response> => {
    expect((await put('stepped', document)).status, 'the form was not stored').toBe(200)
    return await send('/api/forms/stepped/submit', 'POST', body)
  }

  restoreAroundEach()

  it('VAL-SRV-04: checks a step named by a number beside one named by text', async () => {
    const document = withSteps([step(1, 'one', [required('name')]), step(2, 2, [required('city')])])

    const response = await submitTo(document, '{}')

    expect(response.status).toBe(422)
    const body = (await response.json()) as { errors: Record<string, string> }
    expect(Object.keys(body.errors).sort()).toEqual(['city', 'name'])
  })

  it('VAL-SRV-04: echoes the answers given on a step named by a number', async () => {
    const document = withSteps([step(1, 'one', [required('name')]), step(2, 2, [required('city')])])

    const response = await submitTo(document, '{"name":"Ada","city":"Ely"}')

    expect(await response.json()).toEqual({ ok: true, received: { name: 'Ada', city: 'Ely' } })
  })

  const named = (count: number): ComponentNode[] =>
    Array.from({ length: count }, (_unused, index) => step(index, 'step' + String(index)))

  it('VAL-SRV-05: refuses on PUT a form naming more steps than the server lists', async () => {
    const response = await put('stepped', withSteps(named(MAX_CONTEXT_VALUES + 1)))

    expect(response.status).toBe(422)
    expect(await response.json()).toEqual({
      error: 'This form names more steps than this server will check',
      limit: MAX_CONTEXT_VALUES,
    })
    expect(await storedIds()).toEqual(['deep'])
  })

  it('VAL-SRV-11: refuses on PUT a form that asks only whether there is a step', async () => {
    const page: ComponentNode = {
      ...step(1, 'one'),
      renderWhen: {
        kind: 'condition',
        condition: { op: 'truthy', value: { kind: 'context', path: 'step' } },
      },
    }

    const response = await put('stepped', withSteps([page]))

    expect(response.status).toBe(422)
    expect(await response.json()).toEqual({
      error: 'This form reads the step in a way this server cannot check',
      components: ['step1'],
    })
  })

  it('VAL-SRV-05: still takes a form naming one step fewer than the limit', async () => {
    expect((await submitTo(withSteps(named(MAX_CONTEXT_VALUES - 1)), '{}')).status).toBe(200)
  })
})

describe('a form id borrowed from Object.prototype', () => {
  for (const id of ['__proto__', 'toString', 'constructor', 'hasOwnProperty']) {
    it('is not a form: ' + id, async () => {
      const response = await app.request('/api/forms/' + id + '/submit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{"name":"Ada"}',
      })

      expect(response.status).toBe(404)
      expect(await response.json()).toEqual({ error: 'Not found' })
    })
  }

  it('is not a form even when a real one is stored beside it', async () => {
    expect((await submit('{"answers":[],"name":"Ada"}')).status).toBe(200)
  })
})

describe('a signal arriving mid-write', () => {
  it('exits once the server reports its connections closed', () => {
    let closed: (() => void) | undefined
    const exit = vi.fn()
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})

    try {
      stopper({ close: (done) => (closed = done) }, exit)('SIGTERM')

      expect(log).toHaveBeenCalledWith('WillowForms demo server stopping on SIGTERM')
    } finally {
      log.mockRestore()
    }
    expect(exit).not.toHaveBeenCalled()

    closed?.()
    expect(exit).toHaveBeenCalledTimes(1)
  })

  it('exits anyway when a connection never closes', () => {
    vi.useFakeTimers()
    try {
      const exit = vi.fn()
      const log = vi.spyOn(console, 'log').mockImplementation(() => {})

      stopper({ close: () => {} }, exit)('SIGINT')
      log.mockRestore()

      vi.advanceTimersByTime(4_999)
      expect(exit).not.toHaveBeenCalled()

      vi.advanceTimersByTime(1)
      expect(exit).toHaveBeenCalledTimes(1)
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('a store holding something that is not a document', () => {
  const JUNK: Record<string, unknown> = {
    aNumber: 5,
    aString: 'not a document',
    aList: [1, 2, 3],
    noId: { root: { key: 'root', type: 'Screen', props: {} } },
    noRoot: { id: 'noRoot', name: 'No root' },
    aNull: null,
    scalarRoot: { id: 'scalarRoot', root: 5 },
    listRoot: { id: 'listRoot', root: [] },
    emptyRoot: { id: 'emptyRoot', root: {} },
    rootWithoutType: { id: 'rootWithoutType', root: { key: 'root', props: {} } },
    // Whole but for the fault each is named after, so no other check can refuse it instead.
    emptyId: { ...FORM, id: '' },
    scalarLanguage: { ...FORM, id: 'scalarLanguage', languages: [...FORM.languages, 5] },
    wrongVersion: { ...FORM, id: 'wrongVersion', version: '2' },
    languageWithoutBidi: {
      version: '1',
      id: 'languageWithoutBidi',
      name: 'No bidi',
      root: { key: 'root', type: 'Screen', props: {}, children: [] },
      actions: {},
      languages: [{ code: 'en', name: 'English' }],
      defaultLanguage: 'en',
      translations: {},
      settings: {},
    },
  }

  const withJunk = async (extra: Record<string, unknown> = {}): Promise<void> => {
    await writeFile(store, JSON.stringify({ ...JUNK, ...extra }), 'utf8')
  }

  it.each(Object.keys(JUNK))('refuses a submit against %s', async (id) => {
    await withJunk()
    try {
      const response = await app.request('/api/forms/' + id + '/submit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{"anything":"at all"}',
      })

      expect(response.status, id + ' was answered as though it were a form').toBe(404)
    } finally {
      await restore()
    }
  })

  it.each(Object.keys(JUNK))('refuses to read %s as a document', async (id) => {
    await withJunk()
    try {
      expect((await app.request('/api/forms/' + id)).status).toBe(404)
    } finally {
      await restore()
    }
  })

  it.each(Object.keys(JUNK))('has no form %s to delete', async (id) => {
    await withJunk()
    try {
      expect((await app.request('/api/forms/' + id, { method: 'DELETE' })).status).toBe(404)
      expect(await readFile(store, 'utf8')).toBe(JSON.stringify(JUNK))
    } finally {
      await restore()
    }
  })

  it('leaves every one of them out of the listing, as it always did', async () => {
    await withJunk()
    try {
      const rows = (await (await app.request('/api/forms')).json()) as { id: string }[]
      expect(rows).toEqual([])
    } finally {
      await restore()
    }
  })

  it('still answers for a real document beside them', async () => {
    await withJunk({ deep: FORM })
    try {
      expect((await app.request('/api/forms/deep')).status).toBe(200)
      expect((await submit('{"name":"Ada"}')).status).toBe(200)
    } finally {
      await restore()
    }
  })
})

describe('a document without settings or actions', () => {
  const thin = (id: string): Record<string, unknown> => {
    const { settings: _settings, actions: _actions, ...rest } = { ...FORM, id, name: 'Thin' }
    return rest
  }

  restoreAroundEach()

  it('DOC-LOAD-05: is stored on PUT, with both filled in', async () => {
    expect((await put('thin', thin('thin'))).status, 'the thin document was refused').toBe(200)

    const held = JSON.parse(await readFile(store, 'utf8')) as Record<string, FormDocument>
    expect(held['thin']?.settings).toEqual({})
    expect(held['thin']?.actions).toEqual({})
  })

  it('DOC-LOAD-05: is served from the store, and takes a submit', async () => {
    await writeFile(store, JSON.stringify({ deep: FORM, thin: thin('thin') }), 'utf8')

    const read = await app.request('/api/forms/thin')
    expect(read.status, 'the stored thin document was refused').toBe(200)
    expect(await read.json()).toMatchObject({ id: 'thin', settings: {}, actions: {} })

    const rows = (await (await app.request('/api/forms')).json()) as { id: string }[]
    expect(rows.map((row) => row.id).sort()).toEqual(['deep', 'thin'])

    expect((await send('/api/forms/thin/submit', 'POST', '{"name":"Ada"}')).status).toBe(200)
  })

  it('is still refused on PUT when loadDocument refuses it, and nothing is stored', async () => {
    const broken = { ...thin('broken'), root: { key: 'root', props: {} } }

    const response = await put('broken', broken)

    expect(response.status).toBe(422)
    const body = (await response.json()) as { error: string; errors: { message: string }[] }
    expect(body.error).toBe('Invalid document')
    expect(body.errors.map((e) => e.message).join(' ')).toContain('type')
    const held = JSON.parse(await readFile(store, 'utf8')) as Record<string, unknown>
    expect(Object.keys(held)).toEqual(['deep'])
  })
})

describe('the origins another page may call from', () => {
  const allowed = async (origin: string): Promise<string | null> =>
    (await app.request('/api/forms', { headers: { origin } })).headers.get(
      'access-control-allow-origin',
    )

  it.each(['http://localhost:5180', 'http://127.0.0.1:5180'])('include %s', async (origin) => {
    expect(await allowed(origin)).toBe(origin)
  })

  // `51800` would pass a prefix match.
  it.each(['http://evil.example', 'http://localhost:5181', 'http://localhost:51800', 'null'])(
    'do not include %s',
    async (origin) => {
      expect(await allowed(origin)).toBeNull()
    },
  )

  it.each([
    ['http://localhost:5180', 'http://localhost:5180'],
    ['http://evil.example', null],
  ])('answer a preflight for DELETE from %s with %s', async (origin, expected) => {
    const response = await app.request('/api/forms/deep', {
      method: 'OPTIONS',
      headers: { origin, 'access-control-request-method': 'DELETE' },
    })

    expect(response.headers.get('access-control-allow-origin')).toBe(expected)
    expect(response.headers.get('access-control-allow-methods')?.split(',')).toEqual([
      'GET',
      'PUT',
      'DELETE',
      'POST',
      'OPTIONS',
    ])
  })
})

describe('an id borrowed from Object.prototype, on the routes that read and write the store', () => {
  const BORROWED = ['__proto__', 'constructor', 'toString', 'hasOwnProperty']

  restoreAroundEach()

  it.each(BORROWED)('holds nothing under %s until something is written there', async (id) => {
    expect((await app.request('/api/forms/' + id)).status).toBe(404)
    expect((await app.request('/api/forms/' + id, { method: 'DELETE' })).status).toBe(404)
  })

  it('does not hold a whole document that the store only inherits', async () => {
    Object.defineProperty(Object.prototype, 'inherited', {
      configurable: true,
      value: { ...FORM, id: 'inherited' },
    })
    try {
      expect((await app.request('/api/forms/inherited')).status).toBe(404)
      expect((await send('/api/forms/inherited/submit', 'POST', '{"name":"Ada"}')).status).toBe(404)
    } finally {
      Reflect.deleteProperty(Object.prototype, 'inherited')
    }
  })

  it.each(BORROWED)('stores a document under %s, lists it, and deletes it', async (id) => {
    expect((await put(id, { ...FORM, id })).status).toBe(200)

    const read = await app.request('/api/forms/' + id)
    expect(read.status, id + ' was written and cannot be read back').toBe(200)
    expect(((await read.json()) as FormDocument).id).toBe(id)
    const rows = (await (await app.request('/api/forms')).json()) as { id: string }[]
    expect(rows.map((row) => row.id).sort()).toEqual(['deep', id].sort())

    expect((await app.request('/api/forms/' + id, { method: 'DELETE' })).status).toBe(200)
    expect((await app.request('/api/forms/' + id)).status).toBe(404)
    expect((await app.request('/api/forms/deep')).status).toBe(200)
  })
})

describe('a body that is not JSON', () => {
  const BAD = ['not json at all', '{"unclosed":', '', '{"trailing":1,}', 'undefined']

  it.each(BAD)('is a 400 on submit: %j', async (body) => {
    const response = await submit(body)

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'Body is not valid JSON' })
  })

  it.each(BAD)('is a 400 on PUT: %j', async (body) => {
    const response = await send('/api/forms/deep', 'PUT', body)

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'Body is not valid JSON' })
  })
})

describe('a form this server cannot validate in full', () => {
  const gated = (renderWhen: NonNullable<ComponentNode['renderWhen']>): FormDocument => ({
    ...FORM,
    id: 'gated',
    root: {
      ...FORM.root,
      children: [
        ...(FORM.root.children ?? []),
        {
          key: 'extra',
          type: 'TextField',
          props: {},
          schema: { type: 'string', validations: [] },
          renderWhen,
        },
      ],
    },
  })

  const readsContext = (path: string): FormDocument =>
    gated({
      kind: 'condition',
      condition: {
        op: 'eq',
        left: { kind: 'context', path },
        right: { kind: 'literal', value: 'guest' },
      },
    })

  const needsEvaluator = gated({ kind: 'computed', expression: 'name === "Ada"' })

  const submitGated = async (): Promise<Response> =>
    await send('/api/forms/gated/submit', 'POST', '{"name":"Ada"}')

  restoreAroundEach()

  it('is refused on PUT when it needs an evaluator, and nothing is stored', async () => {
    const response = await put('gated', needsEvaluator)

    expect(response.status).toBe(422)
    expect(await response.json()).toEqual({
      error: 'This form needs an expression evaluator and this server has none',
      components: ['extra'],
    })
    expect(await storedIds()).toEqual(['deep'])
  })

  it('is refused on PUT when it reads context the server does not supply, and nothing is stored', async () => {
    const response = await put('gated', readsContext('tenant.plan'))

    expect(response.status).toBe(422)
    expect(await response.json()).toEqual({
      error: 'This form reads context this server does not supply',
      missing: ['tenant.plan'],
    })
    expect(await storedIds()).toEqual(['deep'])
  })

  it.each([
    ['needs an evaluator', needsEvaluator],
    ['reads context the server does not supply', readsContext('tenant.plan')],
  ])(
    'is not served, listed or validated, but is deleted, when the store already holds one that %s',
    async (_what, document) => {
      await writeFile(store, JSON.stringify({ deep: FORM, gated: document }), 'utf8')

      expect((await app.request('/api/forms/gated')).status).toBe(404)
      const rows = (await (await app.request('/api/forms')).json()) as { id: string }[]
      expect(rows.map((row) => row.id)).toEqual(['deep'])
      expect((await submitGated()).status).toBe(404)

      expect((await app.request('/api/forms/gated', { method: 'DELETE' })).status).toBe(200)
      expect(await storedIds()).toEqual(['deep'])
    },
  )

  it('is accepted when it reads only context the server supplies', async () => {
    expect((await put('gated', readsContext('user.role'))).status).toBe(200)
    expect((await submitGated()).status).toBe(200)
  })

  it('validates a field shown only to the role this server supplies', async () => {
    const forGuests = readsContext('user.role')
    const extra = forGuests.root.children?.find((child) => child.key === 'extra')
    if (!extra?.schema) throw new Error('the fixture has no extra field')
    extra.schema.validations = [{ key: 'required' }]
    expect((await put('gated', forGuests)).status).toBe(200)

    const response = await submitGated()

    expect(response.status).toBe(422)
    expect(Object.keys(((await response.json()) as { errors: object }).errors)).toEqual(['extra'])
  })
})

describe('a PUT whose document id is not the one in the URL', () => {
  restoreAroundEach()

  it('is refused and stores nothing under either id', async () => {
    const response = await put('inTheUrl', { ...FORM, id: 'inTheDocument' })

    expect(response.status).toBe(422)
    expect(await response.json()).toEqual({
      error: 'The document id must match the one in the URL',
    })
    const held = JSON.parse(await readFile(store, 'utf8')) as Record<string, unknown>
    expect(Object.keys(held)).toEqual(['deep'])
  })
})

describe('a store file that holds no store', () => {
  restoreAroundEach()

  it.each([
    ['truncated JSON', '{"deep":'],
    ['not JSON', 'this is not json'],
    ['a list', '[1,2,3]'],
    ['a string', '"a string"'],
    ['empty', ''],
  ])(
    'is refused rather than served as empty, or written over, when it is %s',
    async (_what, text) => {
      expectConsoleError(/Refusing to read/)
      await writeFile(store, text, 'utf8')

      expect((await app.request('/api/forms')).status).toBe(500)
      expect((await put('deep', FORM)).status).toBe(500)
      expect(await readFile(store, 'utf8'), 'the write replaced the corrupt store').toBe(text)
    },
  )

  it('tells whoever reads the log what is wrong and what to do about it', async () => {
    expectConsoleError(
      new RegExp(
        'Refusing to read ' +
          // The path as a person types it, not the file URL's percent-encoded one.
          store.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&') +
          ': the store is not an object\\. Move it aside to start fresh\\.[\\s\\S]*\\[cause\\]: Error: the store is not an object',
      ),
    )
    await writeFile(store, '[1,2,3]', 'utf8')

    expect((await app.request('/api/forms')).status).toBe(500)
  })

  it('is left whole when a write fails part way', async () => {
    expectConsoleError(/ENOSPC/)
    const before = await readFile(store, 'utf8')
    failNextWrite.armed = true

    expect((await put('another', { ...FORM, id: 'another' })).status).toBe(500)

    expect(await readFile(store, 'utf8')).toBe(before)
    expect((await app.request('/api/forms/deep')).status).toBe(200)
  })

  it('is refused rather than served as empty when it cannot be read at all', async () => {
    expectConsoleError(/EISDIR/)
    await rm(store)
    await mkdir(store)
    try {
      expect((await app.request('/api/forms')).status).toBe(500)
    } finally {
      await rm(store, { recursive: true })
    }
  })

  it('does not stop the next write once it is repaired', async () => {
    expectConsoleError(/Refusing to read/)
    await writeFile(store, 'this is not json', 'utf8')
    expect((await put('deep', FORM)).status).toBe(500)

    await restore()
    expect((await put('deep', { ...FORM, name: 'Renamed' })).status).toBe(200)
  })

  it('starts empty, and takes a write, when there is no file', async () => {
    await rm(store)

    const listed = await app.request('/api/forms')
    expect(listed.status).toBe(200)
    expect(await listed.json()).toEqual([])

    expect((await put('deep', FORM)).status).toBe(200)
    expect((await app.request('/api/forms/deep')).status).toBe(200)
  })
})
