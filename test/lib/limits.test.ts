import { describe, expect, test } from 'bun:test'
import { LibLimits } from '../../src/lib/limits'
import { collectWarnings, createConfig, inContext } from '../helpers'


describe('LibLimits.text', () => {
  test('keeps text within the limit without warning', () => {
    expect(collectWarnings(() => LibLimits.text('a'.repeat(10), 10, 'x'))).toEqual({ result: 'a'.repeat(10), warnings: [] })
  })

  test('cuts longer text and warns', () => {
    expect(collectWarnings(() => LibLimits.text('a'.repeat(11), 10, 'x'))).toEqual({ result: 'a'.repeat(10), warnings: [ 'truncatedText' ] })
  })

  test('passes undefined and null through', () => {
    expect(LibLimits.text(undefined, 1, 'x')).toBeUndefined()
    expect(LibLimits.text(null, 1, 'x')).toBeNull()
  })
})

describe('LibLimits.list', () => {
  test('cuts longer lists and warns', () => {
    expect(collectWarnings(() => LibLimits.list([ 1, 2, 3 ], 2, 'x'))).toEqual({ result: [ 1, 2 ], warnings: [ 'truncatedList' ] })
    expect(collectWarnings(() => LibLimits.list([ 1, 2 ], 2, 'x')).warnings).toEqual([])
  })
})

describe('LibLimits.clamp', () => {
  test('clamps into the range and warns', () => {
    expect(collectWarnings(() => LibLimits.clamp(-1, 0, 5, 'x'))).toEqual({ result: 0, warnings: [ 'clampedValue' ] })
    expect(collectWarnings(() => LibLimits.clamp(9, 0, 5, 'x'))).toEqual({ result: 5, warnings: [ 'clampedValue' ] })
  })

  test('the range bounds themselves are fine', () => {
    expect(collectWarnings(() => [ LibLimits.clamp(0, 0, 5, 'x'), LibLimits.clamp(5, 0, 5, 'x') ])).toEqual({ result: [ 0, 5 ], warnings: [] })
  })

  test('undefined stays undefined', () => {
    expect(LibLimits.clamp(undefined, 0, 5, 'x')).toBeUndefined()
  })
})

describe('LibLimits.url', () => {
  test('warns about long urls but keeps them whole', () => {
    const url = 'a'.repeat(600)
    expect(collectWarnings(() => LibLimits.url(url, 512, 'x'))).toEqual({ result: url, warnings: [ 'longUrl' ] })
  })
})

describe('LibLimits.url (undefined)', () => {
  test('tolerates a missing url instead of throwing', () => {
    expect(collectWarnings(() => LibLimits.url(undefined, 512, 'x'))).toEqual({ result: undefined, warnings: [] })
  })
})

describe('LibLimits.warn', () => {
  test('warnings listed in omitWarnings are not printed', () => {
    const config = createConfig({ omitWarnings: [ 'truncatedText' ] })
    expect(collectWarnings(() => inContext(() => LibLimits.text('aa', 1, 'x'), { config })).warnings).toEqual([])
    expect(collectWarnings(() => inContext(() => LibLimits.list([ 1, 2 ], 1, 'x'), { config })).warnings).toEqual([ 'truncatedList' ])
  })
})

describe('LibLimits.selectionRange', () => {
  const range = (opts: Partial<Parameters<typeof LibLimits.selectionRange>[0]>) => collectWarnings(() => LibLimits.selectionRange({
    where: 'x',
    min: undefined,
    max: undefined,
    limit: 25,
    defaultMax: 1,
    required: undefined,
    inModal: false,
    ...opts
  }))

  test('leaves unset values unset', () => {
    expect(range({})).toEqual({ result: { min: undefined, max: undefined, required: undefined }, warnings: [] })
  })

  test('\'all\' becomes the limit', () => {
    expect(range({ max: 'all', limit: 7 }).result.max).toBe(7)
  })

  test('clamps min to 0..limit and max to 1..limit', () => {
    expect(range({ min: -1, max: 0 })).toMatchObject({ result: { min: 0, max: 1 }, warnings: [ 'clampedValue', 'clampedValue' ] })
    expect(range({ min: 30, max: 30 })).toMatchObject({ result: { min: 25, max: 25 } })
  })

  test('a limit of 0 (no options) still allows max 1', () => {
    expect(range({ max: 'all', limit: 0 }).result.max).toBe(1)
  })

  test('raises an unset max to min without warning', () => {
    expect(range({ min: 3 })).toEqual({ result: { min: 3, max: 3, required: undefined }, warnings: [] })
  })

  test('lowers min to a set max and warns', () => {
    expect(range({ min: 5, max: 2 })).toEqual({ result: { min: 2, max: 2, required: undefined }, warnings: [ 'clampedValue' ] })
  })

  test('in modals, min 0 makes an unset required false', () => {
    expect(range({ min: 0, inModal: true })).toEqual({ result: { min: 0, max: undefined, required: false }, warnings: [] })
  })

  test('in modals, min 0 with required true raises min to 1', () => {
    expect(range({ min: 0, required: true, inModal: true })).toEqual({ result: { min: 1, max: undefined, required: true }, warnings: [ 'clampedValue' ] })
  })

  test('outside of modals required is not touched', () => {
    expect(range({ min: 0, required: true }).result).toEqual({ min: 0, max: undefined, required: true })
  })
})
