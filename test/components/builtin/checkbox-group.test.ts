import { describe, expect, test } from 'bun:test'
import { checkboxGroup } from '../../../src/components'
import { renderWithWarnings } from '../../helpers'


const options = (n: number) => Array.from({ length: n }, (_, i) => ({ label: `o${i}` }))

describe('checkboxGroup()', () => {
  test('1 to 10 options are fine', () => {
    expect(renderWithWarnings(checkboxGroup().setOptions(options(1))).warnings).toEqual([])
    expect(renderWithWarnings(checkboxGroup().setOptions(options(10))).warnings).toEqual([])
  })

  test('more than 10 options are cut with a warning', () => {
    const { result, warnings } = renderWithWarnings(checkboxGroup().setOptions(options(15)))
    expect(result.options).toHaveLength(10)
    expect(warnings).toEqual([ 'truncatedList' ])
  })

  test('no options warns, Discord requires at least one', () => {
    expect(renderWithWarnings(checkboxGroup()).warnings).toContain('invalidComponent')
  })

  test('option labels and descriptions are cut to 100 characters with warnings', () => {
    const { result, warnings } = renderWithWarnings(checkboxGroup().addOption({ label: 'a'.repeat(150), description: 'b'.repeat(150) }))
    expect(result.options[0].label).toHaveLength(100)
    expect(result.options[0].description).toHaveLength(100)
    expect(warnings).toEqual([ 'truncatedText', 'truncatedText' ])
  })

  test('defaults to min 1 and max 1', () => {
    expect(renderWithWarnings(checkboxGroup().setOptions(options(3))).result).toMatchObject({ min_values: 1, max_values: 1 })
  })

  test('max() without a number allows all options, but at most 10', () => {
    expect(renderWithWarnings(checkboxGroup().setOptions(options(3)).max()).result.max_values).toBe(3)
    expect(renderWithWarnings(checkboxGroup().setOptions(options(15)).max()).result.max_values).toBe(10)
  })

  test('max_values is clamped to the option count with a warning', () => {
    expect(renderWithWarnings(checkboxGroup().setOptions(options(3)).max(5))).toMatchObject({ result: { max_values: 3 }, warnings: [ 'clampedValue' ] })
  })

  test('max_values is at most 10, even with more options', () => {
    expect(renderWithWarnings(checkboxGroup().setOptions(options(15)).max(15)).result.max_values).toBe(10)
  })

  test('min_values is clamped to 0..options', () => {
    expect(renderWithWarnings(checkboxGroup().setOptions(options(3)).min(-1)).result.min_values).toBe(0)
    expect(renderWithWarnings(checkboxGroup().setOptions(options(3)).min(5).max()).result.min_values).toBe(3)
  })

  test('a min above an unset max raises max', () => {
    expect(renderWithWarnings(checkboxGroup().setOptions(options(5)).min(3))).toMatchObject({ result: { min_values: 3, max_values: 3 }, warnings: [] })
  })

  test('a min above a set max is lowered with a warning', () => {
    expect(renderWithWarnings(checkboxGroup().setOptions(options(5)).min(4).max(2))).toMatchObject({ result: { min_values: 2, max_values: 2 }, warnings: [ 'clampedValue' ] })
  })

  test('min 0 and required raises min to 1 with a warning', () => {
    expect(renderWithWarnings(checkboxGroup().setOptions(options(3)).min(0).required())).toMatchObject({ result: { min_values: 1, required: true }, warnings: [ 'clampedValue' ] })
  })

  test('overrideCustomId sets the custom_id, rawCustomIds is kept as an alias', () => {
    expect(renderWithWarnings(checkboxGroup().setOptions(options(1)).advanced.overrideCustomId('a')).result.custom_id).toBe('a')
    expect(renderWithWarnings(checkboxGroup().setOptions(options(1)).advanced.rawCustomIds('b')).result.custom_id).toBe('b')
  })
})
