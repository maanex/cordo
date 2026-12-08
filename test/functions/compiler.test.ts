import { describe, expect, test } from 'bun:test'
import { FunctCompiler } from '../../src/functions/compiler'
import { FunctInternals, type CordoFunct } from '../../src/functions/funct'
import { goto, run, value } from '../../src/functions'
import { collectWarnings, createConfig, createLockfile, inContext } from '../helpers'


const lockfile = createLockfile({
  routes: [ 'index', 'settings/index', 'settings/theme', 'items/[id]/index', 'items/[id]/edit', 'a/[x]/[y]' ],
  lut: [ 'a-long-registered-constant' ]
})

function roundTrip(functs: Array<CordoFunct | null>, cwd = '') {
  const id = inContext(() => FunctCompiler.toCustomId(functs), { lockfile, cwd })
  const parsed = inContext(() => FunctCompiler.parseCustomId(id), { lockfile })
  return {
    id,
    cwd: parsed.cwd,
    values: parsed.values,
    functs: parsed.functs.map(f => FunctInternals.readFunct(f))
  }
}

describe('custom id round trip', () => {
  test('no functs gives a noop id', () => {
    const { id, functs, cwd } = roundTrip([])
    expect(id.startsWith(FunctCompiler.NoopIndicator)).toBe(true)
    expect(functs).toEqual([])
    expect(cwd).toBeNull()
  })

  test('null entries are ignored', () => {
    expect(roundTrip([ null ]).id.startsWith(FunctCompiler.NoopIndicator)).toBe(true)
  })

  test('goto and run with flags', () => {
    const { functs } = roundTrip([
      goto('settings/theme', { private: true, asReply: true }),
      run('settings', { wait: true })
    ])
    expect(functs).toEqual([
      { type: 'goto', path: 'settings/theme', flags: 0b011 },
      { type: 'run', path: 'settings/index', flags: 0b001 }
    ])
  })

  test('route params are encoded and restored', () => {
    const { functs } = roundTrip([ goto('items/42/edit'), goto('a/one/two') ])
    expect(functs.map(f => f.path)).toEqual([ 'items/42/edit', 'a/one/two' ])
  })

  test('repeated params are referenced instead of repeated', () => {
    const { id, functs } = roundTrip([ goto('items/some-long-id/edit'), goto('items/some-long-id') ])
    expect(id.split('some-long-id')).toHaveLength(2)
    expect(functs.map(f => f.path)).toEqual([ 'items/some-long-id/edit', 'items/some-long-id/index' ])
  })

  test('registered constants are looked up instead of written out', () => {
    const { id, functs } = roundTrip([ goto('items/a-long-registered-constant') ])
    expect(id).not.toContain('a-long-registered-constant')
    expect(functs[0].path).toBe('items/a-long-registered-constant/index')
  })

  test('the current route is encoded as cwd', () => {
    expect(roundTrip([ goto('settings') ], 'items/7/edit').cwd).toBe('items/7/edit')
  })

  test('values are returned separately and do not count as functs', () => {
    const { functs, values } = roundTrip([ goto('settings'), value('v1'), value('v2') ])
    expect(functs).toHaveLength(1)
    expect(values).toEqual([ 'v1', 'v2' ])
  })

  test('values containing argument indicators are escaped and restored', () => {
    const tricky = [ 'a/b', 'a|b', 'a\\b', '/', '|', '\\', '\\/|', 'ends with \\', '' ]
    const { id, values } = roundTrip([ goto('settings'), ...tricky.map(v => value(v)) ])
    expect(values).toEqual(tricky)
    expect(id).toContain('/a\\/b')
  })

  test('escaped values next to empty values, references and constants', () => {
    const { values } = roundTrip([ goto('settings'), value(''), value('|x'), value('a-long-registered-constant'), value('|x'), value('') ])
    expect(values).toEqual([ '', '|x', 'a-long-registered-constant', '|x', '' ])
  })

  test('route params containing argument indicators are escaped and restored', () => {
    const { functs } = roundTrip([ goto('items/a|b/edit'), goto('a/x\\y/z') ])
    expect(functs.map(f => f.path)).toEqual([ 'items/a|b/edit', 'a/x\\y/z' ])
  })

  test('escaping only costs one character per indicator', () => {
    const plain = roundTrip([ goto('settings'), value('ab') ]).id
    const escaped = roundTrip([ goto('settings'), value('a/b') ]).id
    expect(escaped.length).toBe(plain.length + 2)
  })

  test('ids without escapes decode as before', () => {
    // written by hand in the format of earlier versions: constant lookup, plain value, reference
    const settings = lockfile.routes.find(r => r.path === 'settings/index')!.name
    const id = `0$###${settings}\\000/v1|11`
    const parsed = inContext(() => FunctCompiler.parseCustomId(id), { lockfile })
    expect(parsed.values).toEqual([ 'a-long-registered-constant', 'v1', 'v1' ])
  })

  test('relative paths resolve against the current route', () => {
    expect(roundTrip([ goto('./theme') ], 'settings').functs[0].path).toBe('settings/theme')
    // the current route acts like a folder, so '..' from settings/theme lands in settings
    expect(roundTrip([ goto('..') ], 'settings/theme').functs[0].path).toBe('settings/index')
    expect(roundTrip([ goto('../../9') ], 'items/7/edit').functs[0].path).toBe('items/9/index')
  })

  test('ids are unique within one render', () => {
    const ids = inContext(() => [ FunctCompiler.toCustomId([]), FunctCompiler.toCustomId([]), FunctCompiler.toCustomId([ goto('settings') ]), FunctCompiler.toCustomId([ goto('settings') ]) ], { lockfile })
    expect(new Set(ids).size).toBe(4)
  })

  test('ids stay within discord\'s 100 character limit for typical use', () => {
    const { id } = roundTrip([ goto('items/123456789012345678/edit'), run('items/123456789012345678', { wait: true }), value('some-value') ], 'items/123456789012345678')
    expect(id.length).toBeLessThanOrEqual(100)
  })
})

describe('custom id length', () => {
  test('ids over 100 characters are replaced with a noop id instead of being cut', () => {
    const { result, warnings } = collectWarnings(() => inContext(() => FunctCompiler.toCustomId([ goto(`items/${'x'.repeat(120)}/edit` as any) ]), { lockfile }))
    expect(result.startsWith(FunctCompiler.NoopIndicator)).toBe(true)
    expect(result.length).toBeLessThanOrEqual(100)
    expect(warnings).toEqual([ 'invalidCustomId' ])
  })

  test('ids of exactly 100 characters are kept', () => {
    // find a param length that lands exactly on 100
    const idFor = (n: number) => inContext(() => FunctCompiler.toCustomId([ goto(`items/${'x'.repeat(n)}/edit` as any) ]), { lockfile })
    const base = idFor(1).length
    const { result, warnings } = collectWarnings(() => idFor(1 + 100 - base))
    expect(result).toHaveLength(100)
    expect(warnings).toEqual([])
  })

  test('overridden ids: kept up to 100, cut above, replaced when empty', () => {
    const check = (id: string) => collectWarnings(() => inContext(() => FunctCompiler.checkCustomIdOverride(id)))
    expect(check('a'.repeat(100))).toEqual({ result: 'a'.repeat(100), warnings: [] })
    expect(check('a'.repeat(101))).toEqual({ result: 'a'.repeat(100), warnings: [ 'invalidCustomId' ] })
    expect(check('').result.startsWith(FunctCompiler.NoopIndicator)).toBe(true)
  })
})

describe('parseCustomId', () => {
  test('ignores noop ids, empty ids and ids from other versions', () => {
    const empty = { functs: [], values: [], cwd: null }
    expect(FunctCompiler.parseCustomId('')).toEqual(empty)
    expect(FunctCompiler.parseCustomId('!abc')).toEqual(empty)
    expect(FunctCompiler.parseCustomId('no-version-marker')).toEqual(empty)
  })

  test('stops at routes that no longer exist', () => {
    const id = inContext(() => FunctCompiler.toCustomId([ goto('settings') ]), { lockfile })
    const parsed = inContext(() => FunctCompiler.parseCustomId(id), { lockfile: createLockfile() })
    expect(parsed.functs).toEqual([])
  })
})

describe('headless mode', () => {
  test('creates noop ids without needing a lockfile', () => {
    const id = inContext(() => FunctCompiler.toCustomId([]), {
      lockfile: null,
      config: createConfig({ headless: true })
    })
    expect(id.startsWith(FunctCompiler.NoopIndicator + '_headless_')).toBe(true)
  })
})
