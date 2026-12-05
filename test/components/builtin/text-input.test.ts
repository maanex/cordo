import { describe, expect, test } from 'bun:test'
import { textInput } from '../../../src/components'
import { renderComponent } from '../../../src/components/component'
import { collectWarnings, inContext, renderWithWarnings } from '../../helpers'


const render = (c: any): any => inContext(() => renderComponent(c, null))!
/** builds and renders inside collectWarnings, since min() and max() warn when they are called */
const build = (fn: () => any) => collectWarnings((): any => inContext(() => renderComponent(fn(), null))!)

describe('textInput()', () => {
  test('lengths within 0..4000 / 1..4000 are kept', () => {
    expect(build(() => textInput().min(0).max(4000))).toMatchObject({ result: { min_length: 0, max_length: 4000 }, warnings: [] })
  })

  test('min and max length are clamped to discord limits with warnings', () => {
    expect(build(() => textInput().min(-5).max(99999))).toMatchObject({ result: { min_length: 0, max_length: 4000 }, warnings: [ 'clampedValue', 'clampedValue' ] })
    expect(build(() => textInput().max(0)).result.max_length).toBe(1)
    expect(build(() => textInput().min(5000)).result.min_length).toBe(4000)
  })

  test('a min above max is lowered with a warning', () => {
    expect(build(() => textInput().min(50).max(10))).toMatchObject({ result: { min_length: 10, max_length: 10 }, warnings: [ 'clampedValue' ] })
  })

  test('placeholders are cut to 100 characters with a warning', () => {
    const { result, warnings } = renderWithWarnings(textInput().placeholder('p'.repeat(150)))
    expect(result.placeholder).toHaveLength(100)
    expect(warnings).toEqual([ 'truncatedText' ])
  })

  test('prefilled values are cut to 4000 characters with a warning', () => {
    const { result, warnings } = renderWithWarnings(textInput().current('v'.repeat(5000)))
    expect(result.value).toHaveLength(4000)
    expect(warnings).toEqual([ 'truncatedText' ])
  })

  test('sizes map to styles', () => {
    expect(render(textInput()).style).toBe(1)
    expect(render(textInput().size('multi')).style).toBe(2)
  })

  test('label and description are only rendered inside modals', () => {
    expect(render(textInput().withLabel('x'))['modal:label']).toBeUndefined()
  })
})
