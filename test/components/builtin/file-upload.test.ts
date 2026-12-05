import { describe, expect, test } from 'bun:test'
import { fileUpload } from '../../../src/components'
import { renderComponent } from '../../../src/components/component'
import { inContext } from '../../helpers'


const render = (c: any) => inContext(() => renderComponent(c, null))!

describe('fileUpload()', () => {
  test('max_values is clamped to 10', () => {
    expect(render(fileUpload().max(25)).max_values).toBe(10)
  })

  test('min_values is never negative', () => {
    expect(render(fileUpload().min(-3)).min_values).toBe(0)
  })

  test('max_values defaults to min_values', () => {
    expect(render(fileUpload().min(3)).max_values).toBe(3)
  })
})
