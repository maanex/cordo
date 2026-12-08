import { describe, expect, test } from 'bun:test'
import { button, collapsible, collapsibleItem, text } from '../../../src/components'
import { ComponentLimits } from '../../../src/components/limits'
import { renderComponent } from '../../../src/components/component'
import { createConfig, inContext, renderWithWarnings } from '../../helpers'


const render = (c: any, config = createConfig()): any => inContext(() => renderComponent(c, null), { config })

describe('collapsible()', () => {
  test('renders its items', () => {
    const out = render(collapsible(
      collapsibleItem(text('a')).label('Details'),
      collapsibleItem(text('b')).label('More').description('d').open()
    ))
    expect(out).toEqual({
      type: 24,
      items: [
        { label: 'Details', description: undefined, expanded: undefined, components: [ { type: 10, content: 'a' } ] },
        { label: 'More', description: 'd', expanded: true, components: [ { type: 10, content: 'b' } ] }
      ]
    })
  })

  test('accepts arrays of items and of components', () => {
    const out = render(collapsible([ collapsibleItem([ text('a'), text('b') ]).label('x') ], collapsibleItem(text('c')).label('y')))
    expect(out.items.map((i: any) => i.components[0].content)).toEqual([ 'a\nb', 'c' ])
  })

  test('loose buttons are packed into rows', () => {
    const out = render(collapsible(collapsibleItem(button().label('a').advanced.overrideCustomId('a'), button().label('b').advanced.overrideCustomId('b')).label('x')))
    expect(out.items[0].components).toHaveLength(1)
    expect(out.items[0].components[0]).toMatchObject({ type: 1, components: [ { type: 2 }, { type: 2 } ] })
  })

  test('drops hidden items and items whose components are all hidden', () => {
    const out = render(collapsible(
      collapsibleItem(text('a').visible(false)).label('Empty'),
      collapsibleItem(text('b')).label('Hidden').visible(false),
      collapsibleItem(text('c')).label('Shown')
    ))
    expect(out.items.map((i: any) => i.label)).toEqual([ 'Shown' ])
  })

  test('is not rendered without any visible items', () => {
    expect(renderWithWarnings(collapsible()).result).toBeNull()
    expect(renderWithWarnings(collapsible(collapsibleItem(text('a')).label('x').visible(false))).result).toBeNull()
  })

  test('labels and descriptions go through transformUserFacingText', () => {
    const config = createConfig({ hooks: { transformUserFacingText: (v: string) => v.toUpperCase() } })
    const out = render(collapsible(collapsibleItem(text('a')).label('label').description('desc')), config)
    expect(out.items[0]).toMatchObject({ label: 'LABEL', description: 'DESC' })
  })

  test('an item without a label gets a placeholder with a warning', () => {
    const { result, warnings } = renderWithWarnings(collapsible(collapsibleItem(text('a'))), { config: { ...createConfig(), omitWarnings: [] } })
    expect(result.items[0].label).toBe('Details')
    expect(warnings).toEqual([ 'placeholderTextAppearance' ])
  })

  test('an item outside of a collapsible is wrapped in one with a warning', () => {
    const { result, warnings } = renderWithWarnings(collapsibleItem(text('a')).label('x'))
    expect(result).toMatchObject({ type: 24, items: [ { label: 'x', components: [ { type: 10, content: 'a' } ] } ] })
    expect(warnings).toEqual([ 'invalidLayout' ])
  })

  test('message limits count and prune components inside items', () => {
    const rendered = {
      type: 24,
      items: [
        { label: 'a', components: Array.from({ length: 30 }, (_, i) => ({ type: 10, content: `a${i}` })) },
        { label: 'b', components: Array.from({ length: 30 }, (_, i) => ({ type: 10, content: `b${i}` })) }
      ]
    }
    const out = inContext(() => ComponentLimits.enforceMessageLimits([ rendered ]))
    const count = out[0].items.reduce((n: number, i: any) => n + i.components.length, 0)
    expect(count).toBe(39)
  })
})
