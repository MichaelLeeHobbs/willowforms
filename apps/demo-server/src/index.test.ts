// Calls the real routes through `app.request`; never re-implement a route here.

import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ComponentNode, Condition, FormDocument, JsonValue } from '@willowforms/core'
import { MAX_CONDITION_DEPTH, MAX_CONTEXT_VALUES, MAX_TREE_DEPTH } from '@willowforms/core'

import { expectConsoleError } from '../../../test/console-errors.js'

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

const { MAX_JSON_DEPTH, app, stopper } = await import('./index.js')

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
      errors: { name: 'Please enter your name.' },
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
  })
})

describe('a body larger than the limit', () => {
  const chunk = new TextEncoder().encode('x'.repeat(64 * 1024))
  const total = 64

  // A high-water mark of 0, so a chunk is pulled only when the server reads one.
  const submitStreamed = async (
    headers: Record<string, string>,
  ): Promise<{ response: Response; pulled: number }> => {
    let pulled = 0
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
    return { response, pulled }
  }

  it('is refused on the declared length, before it is read', async () => {
    const { response, pulled } = await submitStreamed({
      'content-length': String(chunk.byteLength * total),
    })

    expect(response.status).toBe(413)
    expect(pulled, 'the body was read although its declared length is over the limit').toBe(0)
  })

  it('stops reading the stream rather than buffering it and then declining', async () => {
    const { response, pulled } = await submitStreamed({})

    expect(response.status).toBe(413)
    expect(pulled, 'the whole body was read before it was declined').toBeLessThan(total)
  })

  it('still takes a body of an ordinary size', async () => {
    const response = await submit('{"answers":[],"name":"Ada"}')
    expect(response.status).toBe(200)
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

  const submitToWizard = async (answers: string): Promise<Response> => {
    expect((await put('wizard', wizard)).status, 'the form was not stored').toBe(200)
    return await send('/api/forms/wizard/submit', 'POST', answers)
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

  const submitTo = async (document: FormDocument, answers: string): Promise<Response> => {
    expect((await put('stepped', document)).status, 'the form was not stored').toBe(200)
    return await send('/api/forms/stepped/submit', 'POST', answers)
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

    stopper({ close: (done) => (closed = done) }, exit)('SIGTERM')

    expect(exit).not.toHaveBeenCalled()

    closed?.()
    expect(exit).toHaveBeenCalledTimes(1)
  })

  it('exits anyway when a connection never closes', () => {
    vi.useFakeTimers()
    try {
      const exit = vi.fn()

      stopper({ close: () => {} }, exit)('SIGINT')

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
    const body = (await response.json()) as { errors: { message: string }[] }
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
    expect(response.headers.get('access-control-allow-methods')).toContain('DELETE')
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
