import { build } from 'vite'
import type { Rolldown } from 'vite'

import * as core from '../packages/core/src/index.js'
import type {
  ComponentNode,
  FormContext,
  FormData,
  FormDocument,
} from '../packages/core/src/index.js'
import { expect, test } from './harness.js'

// Unlike the machine that runs the server side, so text cased or formatted by the locale differs.
test.use({ timezoneId: 'Pacific/Kiritimati', locale: 'tr-TR' })

interface Submission {
  document: FormDocument
  data: FormData
  context: FormContext
}

/** Runs as source in the page, so it may use nothing but its arguments. */
function check(
  { loadDocument, submittedData, validateForm }: typeof core,
  { document, data, context }: Submission,
): unknown {
  const loaded = loadDocument(document)
  if (!loaded.ok) return loaded.errors
  const { root, translations } = loaded.document
  const options = {
    context,
    evaluate: (expression: string, { total }: FormData) =>
      expression === 'even' && Number(total) % 2 === 0,
    messages: translations['fr'],
  }
  return {
    errors: validateForm(root, data, options),
    submitted: submittedData(root, data, options),
  }
}

const field = (
  key: string,
  schema: NonNullable<ComponentNode['schema']>,
  rest: Partial<ComponentNode> = {},
): ComponentNode => ({ key, type: 'TextField', props: {}, schema, ...rest })

test('VAL-SRV-01: a browser and a server reach the same result from the same submission', async ({
  page,
}) => {
  const document = core.createDocument('Parity', 'parity')
  document.translations['fr'] = { needed: 'Obligatoire' }
  document.root.children = [
    field('name', {
      type: 'string',
      validations: [{ key: 'required', message: { kind: 'i18n', key: 'needed' } }],
    }),
    field('code', { type: 'string', validations: [{ key: 'pattern', value: '(?i)^istanbul$' }] }),
    field('initial', { type: 'string', validations: [{ key: 'pattern', value: '^[A-Z]$' }] }),
    field(
      'due',
      { type: 'date', validations: [] },
      { type: 'DatePicker', props: { min: core.prop('2026-03-02') } },
    ),
    field('leaves', { type: 'date', validations: [{ key: 'after', field: 'due' }] }),
    field('total', { type: 'number', validations: [{ key: 'custom', expression: 'even' }] }),
    field(
      'approver',
      { type: 'string', validations: [{ key: 'minLength', value: 2 }] },
      {
        renderWhen: {
          kind: 'condition',
          condition: {
            op: 'eq',
            left: { kind: 'context', path: 'role' },
            right: { kind: 'literal', value: 'manager' },
          },
        },
      },
    ),
    {
      key: 'guestList',
      dataKey: 'guests',
      type: 'Repeater',
      props: {},
      schema: { type: 'array', validations: [] },
      children: [field('guest', { type: 'string', validations: [{ key: 'email' }] })],
    },
  ]
  const data: FormData = {
    code: 'ISTANBUL',
    initial: 'ab',
    due: '2026-03-01',
    leaves: '2026-03-01',
    total: 3,
    approver: 'A',
    guests: [{ guest: 'ada@example.com' }, { guest: 'grace' }],
  }

  const { output } = (
    (await build({
      configFile: false,
      logLevel: 'silent',
      build: {
        write: false,
        lib: { entry: 'packages/core/src/index.ts', formats: ['iife'], name: 'core' },
      },
    })) as Rolldown.RolldownOutput[]
  )[0]!
  await page.addScriptTag({ content: output[0].code })
  const inBrowser = (submission: Submission): Promise<unknown> =>
    page.evaluate(`(${String(check)})(core, ${JSON.stringify(submission)})`)

  const failing = ['name', 'initial', 'due', 'leaves', 'total']
  for (const [role, alone] of [
    ['guest', []],
    ['manager', ['approver']],
  ] as const) {
    const submission: Submission = { document, data, context: { role } }
    const onServer = check(core, submission) as { errors: core.FormErrors; submitted: FormData }
    expect(Object.keys(onServer.errors)).toEqual([...failing, ...alone, 'guests[1].guest'])
    expect(onServer.errors['name']?.message).toBe('Obligatoire')
    expect('approver' in onServer.submitted).toBe(role === 'manager')
    expect(await inBrowser(submission)).toEqual(onServer)
  }
})
