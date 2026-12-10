import { describe, expect, test } from 'bun:test'
import { button, image, menuItem, overflowMenu, section, text } from '../../../src/components'
import { renderComponent } from '../../../src/components/component'
import { inContext, renderWithWarnings } from '../../helpers'


const render = (c: any): any => inContext(() => renderComponent(c, null))!

describe('section()', () => {
  test('without accessory it renders as plain text with a warning', () => {
    const { result, warnings } = renderWithWarnings(section(text('a'), text('b')))
    expect(result).toEqual({ type: 10, content: 'a\nb' })
    expect(warnings).toEqual([ 'invalidLayout' ])
  })

  test('with a hidden accessory it renders as plain text too', () => {
    expect(renderWithWarnings(section(text('a')).decorate(button().visible(false))).result).toEqual({ type: 10, content: 'a' })
  })

  test('without visible text it is not rendered', () => {
    expect(renderWithWarnings(section(text('a').visible(false)).decorate(button())).result).toBeNull()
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

  test('more than 3 texts are cut with a warning', () => {
    // texts only stay apart when merging them would exceed 4000 characters
    const long = (c: string) => text(c.repeat(3000))
    const { result, warnings } = renderWithWarnings(section(long('a'), long('b'), long('c'), long('d')).decorate(button()))
    expect(result.components).toHaveLength(3)
    expect(warnings).toEqual([ 'truncatedList' ])
  })
})
