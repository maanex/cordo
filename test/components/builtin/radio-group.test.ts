import { describe, expect, test } from 'bun:test'
import { radioGroup } from '../../../src/components'
import { renderWithWarnings } from '../../helpers'


const options = (n: number) => Array.from({ length: n }, (_, i) => ({ label: `o${i}` }))

describe('radioGroup()', () => {
  test('2 to 10 options are fine', () => {
    expect(renderWithWarnings(radioGroup().setOptions(options(2))).warnings).toEqual([])
    expect(renderWithWarnings(radioGroup().setOptions(options(10))).warnings).toEqual([])
  })

  test('more than 10 options are cut with a warning', () => {
    const { result, warnings } = renderWithWarnings(radioGroup().setOptions(options(15)))
    expect(result.options).toHaveLength(10)
    expect(warnings).toEqual([ 'truncatedList' ])
  })

  test('fewer than 2 options warns, Discord rejects them', () => {
    expect(renderWithWarnings(radioGroup().setOptions(options(1))).warnings).toEqual([ 'invalidComponent' ])
  })

  test('option labels and descriptions are cut to 100 characters with warnings', () => {
    const { result, warnings } = renderWithWarnings(radioGroup().setOptions([ { label: 'a'.repeat(150), description: 'b'.repeat(150) }, { label: 'x' } ]))
    expect(result.options[0].label).toHaveLength(100)
    expect(result.options[0].description).toHaveLength(100)
    expect(warnings).toEqual([ 'truncatedText', 'truncatedText' ])
  })

  test('with an overridden custom_id, values are cut to 100 characters', () => {
    const { result } = renderWithWarnings(radioGroup().advanced.overrideCustomId('r').setOptions([ { label: 'a', value: 'v'.repeat(120) }, { label: 'b' } ]))
    expect(result.options[0].value).toHaveLength(100)
  })
})
