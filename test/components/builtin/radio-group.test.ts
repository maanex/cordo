import { describe, expect, test } from 'bun:test'
import { radioGroup } from '../../../src/components'
import { renderComponent } from '../../../src/components/component'
import { inContext } from '../../helpers'


const render = (c: any) => inContext(() => renderComponent(c, null))!

describe('radioGroup()', () => {
  test('truncates option labels and descriptions to 100 characters', () => {
    const out = render(radioGroup().addOption({ label: 'a'.repeat(150), description: 'b'.repeat(150) }))
    expect(out.options[0].label).toHaveLength(100)
    expect(out.options[0].description).toHaveLength(100)
  })
})
