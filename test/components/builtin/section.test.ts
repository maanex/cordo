import { describe, expect, test } from 'bun:test'
import { button, image, menuItem, overflowMenu, section, text } from '../../../src/components'
import { renderComponent } from '../../../src/components/component'
import { inContext } from '../../helpers'


const render = (c: any) => inContext(() => renderComponent(c, null))!

describe('section()', () => {
  test('without accessory', () => {
    expect(render(section(text('a'), text('b')))).toEqual({
      type: 9,
      components: [ { type: 10, content: 'a\nb' } ],
      accessory: undefined
    })
  })

  test('a button accessory is not wrapped into a row', () => {
    expect(render(section(text('a')).decorate(button().label('b'))).accessory.type).toBe(2)
  })

  test('thumbnail accessory', () => {
    expect(render(section(text('a')).decorate(image('https://x.y/a.png'))).accessory).toMatchObject({
      type: 11,
      media: { url: 'https://x.y/a.png' }
    })
  })

  test('overflow menu accessory', () => {
    const out = render(section(text('a')).decorate(overflowMenu().group(menuItem().label('x'))))
    expect(out.accessory.type).toBe(25)
  })
})
