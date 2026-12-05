import { describe, expect, test } from 'bun:test'
import { button, debugIdToLabel, linkButton, menuItem, overflowMenu } from '../../../src/components'
import { renderComponentList } from '../../../src/components/component'
import { inContext } from '../../helpers'


describe('debugIdToLabel()', () => {
  test('replaces labels of clickable components with their custom_id', () => {
    const out = inContext(() => renderComponentList([
      debugIdToLabel(),
      button().label('a').advanced.overrideCustomId('btn'),
      linkButton('https://x.y').label('link'),
      overflowMenu().group(menuItem().label('b').advanced.overrideCustomId('item')),
    ], null))

    const [ btn, link, menu ] = out[0].components
    expect(btn.label).toBe('btn')
    expect(link.label).toBe('link')
    expect(menu.groups[0].components[0].label).toBe('item')
  })
})
