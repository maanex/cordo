import { describe, expect, test } from 'bun:test'
import { container, text } from '../../../src/components'
import { parseColor } from '../../../src/components/builtin/container'
import { renderComponent } from '../../../src/components/component'
import { collectWarnings, inContext, renderWithWarnings } from '../../helpers'


const render = (c: any): any => inContext(() => renderComponent(c, null))!
const color = (c: any) => collectWarnings(() => parseColor(c))

describe('container()', () => {
  test('passes the accent color through parseColor and null removes it', () => {
    expect(render(container(text('a')).accentColor('#ff0000')).accent_color).toBe(0xff0000)
    expect(render(container(text('a')).accentColor(123).accentColor(null)).accent_color).toBeUndefined()
  })

  test('flattens nested component arrays', () => {
    const out = render(container([ text('a'), text('b') ], text('c')).spoiler())
    expect(out.components).toEqual([ { type: 10, content: 'a\nb\nc' } ])
    expect(out.spoiler).toBe(true)
  })

  test('a container without visible components is not rendered', () => {
    expect(renderWithWarnings(container()).result).toBeNull()
    expect(renderWithWarnings(container(text('a').visible(false))).result).toBeNull()
  })

  test('is iterable over its flattened children', () => {
    const a = text('a')
    const b = text('b')
    const c = text('c')
    expect([ ...container([ a, b ], c) ]).toEqual([ a, b, c ])
  })
})

describe('parseColor', () => {
  test('reads #rrggbb and #rgb, with or without #, any case', () => {
    expect(color('#ff8000')).toEqual({ result: 0xff8000, warnings: [] })
    expect(color('FF8000')).toEqual({ result: 0xff8000, warnings: [] })
    expect(color('#fff')).toEqual({ result: 0xffffff, warnings: [] })
    expect(color('#f80')).toEqual({ result: 0xff8800, warnings: [] })
  })

  test('numbers from 0 to 0xFFFFFF are fine', () => {
    expect(color(0)).toEqual({ result: 0, warnings: [] })
    expect(color(0xffffff)).toEqual({ result: 0xffffff, warnings: [] })
  })

  test('invalid colors are left out with a warning', () => {
    for (const bad of [ 'red', '#ff', '#ff00001', '#gggggg', '', -1, 0x1000000, 1.5, NaN ])
      expect(color(bad)).toEqual({ result: undefined, warnings: [ 'invalidColor' ] })
  })

  test('undefined stays undefined', () => {
    expect(color(undefined)).toEqual({ result: undefined, warnings: [] })
  })
})
