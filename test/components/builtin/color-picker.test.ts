import { describe, expect, test } from 'bun:test'
import { colorPicker, modal } from '../../../src/components'
import { renderWithWarnings } from '../../helpers'


describe('colorPicker()', () => {
  test('renders with an overridden custom_id', () => {
    expect(renderWithWarnings(colorPicker().advanced.overrideCustomId('c')).result).toMatchObject({ type: 28, custom_id: 'c', required: false })
  })

  test('the default color is read like accent colors, null removes it', () => {
    expect(renderWithWarnings(colorPicker().default('#f80')).result.default).toBe(0xff8800)
    expect(renderWithWarnings(colorPicker().default(0x123456)).result.default).toBe(0x123456)
    expect(renderWithWarnings(colorPicker().default(1).default(null)).result.default).toBeUndefined()
    expect(renderWithWarnings(colorPicker().default('red'))).toMatchObject({ result: { default: undefined }, warnings: [ 'invalidColor' ] })
  })

  test('is wrapped in a label inside a modal', () => {
    const out = renderWithWarnings(modal(colorPicker().withLabel('Color').withDescription('d').required().advanced.overrideCustomId('c')).title('t')).result
    expect(out.components[0]).toEqual({
      type: 18,
      label: 'Color',
      id: undefined,
      description: 'd',
      component: { type: 28, required: true, default: undefined, custom_id: 'c', 'modal:label': undefined, 'modal:id': undefined, 'modal:description': undefined }
    })
  })
})
