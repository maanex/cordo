import { describe, expect, test } from 'bun:test'
import { container, text } from '../../../src/components'
import { renderComponent } from '../../../src/components/component'
import { inContext } from '../../helpers'


const render = (c: any) => inContext(() => renderComponent(c, null))!

describe('container()', () => {
  test('parses hex accent colors', () => {
    expect(render(container(text('a')).accentColor('#ff0000')).accent_color).toBe(0xff0000)
  })

  test('passes numeric accent colors through and null removes them', () => {
    expect(render(container(text('a')).accentColor(123)).accent_color).toBe(123)
    expect(render(container(text('a')).accentColor(123).accentColor(null)).accent_color).toBeUndefined()
  })

  test('flattens nested component arrays', () => {
    const out = render(container([ text('a'), text('b') ], text('c')).spoiler())
    expect(out.components).toEqual([ { type: 10, content: 'a\nb\nc' } ])
    expect(out.spoiler).toBe(true)
  })

  test('is iterable over its flattened children', () => {
    const a = text('a')
    const b = text('b')
    const c = text('c')
    expect([ ...container([ a, b ], c) ]).toEqual([ a, b, c ])
  })
})
