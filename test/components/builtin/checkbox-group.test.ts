import { describe, expect, test } from 'bun:test'
import { checkboxGroup } from '../../../src/components'
import { renderComponent } from '../../../src/components/component'
import { inContext } from '../../helpers'


const render = (c: any) => inContext(() => renderComponent(c, null))!
const options = (n: number) => Array.from({ length: n }, (_, i) => ({ label: `o${i}` }))

describe('checkboxGroup()', () => {
  test('caps options at 10', () => {
    expect(render(checkboxGroup().setOptions(options(15))).options).toHaveLength(10)
  })

  test('truncates option labels and descriptions to 100 characters', () => {
    const out = render(checkboxGroup().addOption({ label: 'a'.repeat(150), description: 'b'.repeat(150) }))
    expect(out.options[0].label).toHaveLength(100)
    expect(out.options[0].description).toHaveLength(100)
  })

  test('max_values is clamped to the option count', () => {
    expect(render(checkboxGroup().setOptions(options(3)).max(10)).max_values).toBe(3)
  })

  test('min_values is never negative', () => {
    expect(render(checkboxGroup().setOptions(options(3)).min(-1)).min_values).toBe(0)
  })
})
