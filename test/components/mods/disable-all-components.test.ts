import { describe, expect, test } from 'bun:test'
import { button, container, disableAllComponents, menuItem, modal, overflowMenu, section, selectString, text } from '../../../src/components'
import { renderComponentList } from '../../../src/components/component'
import { inContext, renderWithWarnings } from '../../helpers'


describe('disableAllComponents()', () => {
  test('disables nested buttons, selects and menu items', () => {
    const out = inContext(() => renderComponentList([
      disableAllComponents(),
      button(),
      container(selectString().addOption({ label: 'a' })),
      section(text('a')).decorate(overflowMenu().group(menuItem().label('x'))),
    ], null))

    expect(out[0].components[0].disabled).toBe(true)
    expect(out[1].components[0].components[0].disabled).toBe(true)
    expect(out[2].trailing_accessory.groups[0].components[0].disabled).toBe(true)
  })

  test('does nothing when passed false', () => {
    const out = inContext(() => renderComponentList([ disableAllComponents(false), button() ], null))
    expect(out[0].components[0].disabled).toBeUndefined()
  })

  test('leaves modal components enabled with a warning, Discord does not allow disabling them', () => {
    const { result, warnings } = renderWithWarnings(modal(disableAllComponents(), selectString().addOption({ label: 'a' })).title('t'))
    expect(result.components[0].component.disabled).toBeUndefined()
    expect(warnings).toEqual([ 'unsupportedAttribute' ])
  })
})
