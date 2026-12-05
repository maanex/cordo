import { describe, expect, test } from 'bun:test'
import { textInput } from '../../../src/components'
import { renderComponent } from '../../../src/components/component'
import { inContext } from '../../helpers'


const render = (c: any) => inContext(() => renderComponent(c, null))!

describe('textInput()', () => {
  test('clamps min and max length to discord limits', () => {
    expect(render(textInput().min(-5).max(99999))).toMatchObject({ min_length: 0, max_length: 4000 })
    expect(render(textInput().min(5000).max(0))).toMatchObject({ min_length: 4000, max_length: 1 })
  })

  test('sizes map to styles', () => {
    expect(render(textInput()).style).toBe(1)
    expect(render(textInput().size('multi')).style).toBe(2)
  })

  test('label and description are only rendered inside modals', () => {
    expect(render(textInput().withLabel('x'))['modal:label']).toBeUndefined()
  })
})
