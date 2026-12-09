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
    expect(render(section(text('a')).decorate(button().label('b'))).trailing_accessory.type).toBe(2)
  })

  test('thumbnail accessory', () => {
    expect(render(section(text('a')).decorate(image('https://x.y/a.png'))).trailing_accessory).toMatchObject({
      type: 11,
      media: { url: 'https://x.y/a.png' }
    })
  })

  test('overflow menu accessory', () => {
    const out = render(section(text('a')).decorate(overflowMenu().group(menuItem().label('x'))))
    expect(out.trailing_accessory.type).toBe(25)
  })

  test('renders as section v2', () => {
    const out = render(section(text('a')).trailing(button().label('b')))
    expect(out.type).toBe(29)
    expect(out.leading_accessory).toBeUndefined()
    expect(out.trailing_accessory.type).toBe(2)
  })

  test('leading thumbnail accessory', () => {
    const out = render(section(text('a')).leading(image('https://x.y/a.png').size('small')))
    expect(out.leading_accessory).toMatchObject({ type: 11, media: { url: 'https://x.y/a.png' }, size: 4 })
    expect(out.trailing_accessory).toBeUndefined()
  })

  test('leading and trailing accessory together', () => {
    const out = render(section(text('a')).leading(image('https://x.y/a.png')).trailing(button().label('b')))
    expect(out.leading_accessory.type).toBe(11)
    expect(out.trailing_accessory.type).toBe(2)
  })

  test('a hidden trailing accessory still renders with the leading one', () => {
    const out = render(section(text('a')).leading(image('https://x.y/a.png')).trailing(button().visible(false)))
    expect(out.type).toBe(29)
    expect(out.trailing_accessory).toBeUndefined()
  })

  test('more than 3 texts are cut with a warning', () => {
    // texts only stay apart when merging them would exceed 4000 characters
    const long = (c: string) => text(c.repeat(3000))
    const { result, warnings } = renderWithWarnings(section(long('a'), long('b'), long('c'), long('d')).decorate(button()))
    expect(result.components).toHaveLength(3)
    expect(warnings).toEqual([ 'truncatedList' ])
  })
})
