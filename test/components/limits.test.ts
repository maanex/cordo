import { describe, expect, test } from 'bun:test'
import { ComponentLimits } from '../../src/components/limits'
import { renderComponentList, ComponentType } from '../../src/components/component'
import { button, container, image, menuItem, overflowMenu, section, text } from '../../src/components'
import { FunctCompiler } from '../../src/functions/compiler'
import { collectWarnings, inContext } from '../helpers'


/** renders like a route response does */
const renderMessage = (...list: any[]) => collectWarnings(() => inContext(() => ComponentLimits.enforceMessageLimits(renderComponentList(list, null))))
const renderModal = (components: any[]) => collectWarnings(() => inContext(() => ComponentLimits.enforceModalLimits(components)))

function count(list: any[]): number {
  let n = 0
  for (const c of list) {
    n++
    n += count([
      ...(c.components ?? []),
      ...(c.leading_accessory ? [ c.leading_accessory ] : []),
      ...(c.trailing_accessory ? [ c.trailing_accessory ] : []),
      ...(c.groups ?? []).flatMap((g: any) => g.components),
    ])
  }
  return n
}

const btn = (id: string) => button().label(id).advanced.overrideCustomId(id)

describe('40 component limit', () => {
  test('messages within the limit are untouched', () => {
    const { result, warnings } = renderMessage(...Array.from({ length: 30 }, (_, i) => btn(`b${i}`)))
    expect(count(result)).toBe(36) // 30 buttons + 6 rows
    expect(warnings).toEqual([])
  })

  test('cuts the components at the end and keeps exactly 40', () => {
    const { result, warnings } = renderMessage(...Array.from({ length: 50 }, (_, i) => btn(`b${i}`)))
    expect(count(result)).toBe(40)
    expect(warnings).toEqual([ 'truncatedList' ])
    // rows come first, so the 7th row is cut short: 6 full rows (36) + 1 row with 3 buttons
    expect(result.map(r => r.components.length)).toEqual([ 5, 5, 5, 5, 5, 5, 3 ])
    expect(result[0].components[0].custom_id).toBe('b0')
  })

  test('keeps cutting inside containers', () => {
    const { result } = renderMessage(container(...Array.from({ length: 45 }, (_, i) => [ text(`t${i}`), btn(`b${i}`) ])))
    expect(count(result)).toBe(40)
    expect(result).toHaveLength(1)
  })

  test('a row with no room left for its buttons is removed', () => {
    const sections = Array.from({ length: 13 }, (_, i) => section(text(`s${i}`)).decorate(image(`https://x.y/${i}.png`)))
    // 13 sections use 39 slots, the row would fit but its button would not
    const { result } = renderMessage(...sections, btn('last'))
    expect(count(result)).toBe(39)
    expect(result.every(c => c.type === ComponentType.SectionV2)).toBe(true)
  })

  test('a section whose accessory was cut becomes plain text', () => {
    const parts = Array.from({ length: 14 }, (_, i) => section(text(`s${i}`)).decorate(image(`https://x.y/${i}.png`)))
    const { result } = renderMessage(...parts)
    // 13 sections use 39, the 14th fits its section and text but not its accessory
    expect(result).toHaveLength(14)
    expect(result.at(-1)).toEqual({ type: ComponentType.TextDisplay, content: 's13' })
    expect(count(result)).toBeLessThanOrEqual(40)
  })

  test('a section keeps its leading accessory when the trailing one does not fit', () => {
    const fill = Array.from({ length: 12 }, (_, i) => section(text(`s${i}`)).decorate(image(`https://x.y/${i}.png`)))
    // 12 sections and a text use 37, the last section fits itself, its text and its leading accessory but not its trailing button
    const last = section(text('last')).leading(image('https://x.y/l.png')).trailing(btn('x'))
    const { result } = renderMessage(...fill, text('t'.repeat(10)), last)
    expect(count(result)).toBe(40)
    expect(result.at(-1)!.leading_accessory.type).toBe(ComponentType.Thumbnail)
    expect(result.at(-1)!.trailing_accessory).toBeUndefined()
  })

  test('overflow menu items count towards the limit and empty groups are removed', () => {
    const menu = overflowMenu()
      .group('a', ...Array.from({ length: 30 }, (_, i) => menuItem().label(`a${i}`).advanced.overrideCustomId(`a${i}`)))
      .group('b', ...Array.from({ length: 30 }, (_, i) => menuItem().label(`b${i}`).advanced.overrideCustomId(`b${i}`)))
    const { result } = renderMessage(menu)
    // row + menu + 38 items
    expect(count(result)).toBe(40)
    expect(result[0].components[0].groups.map((g: any) => g.label)).toEqual([ 'a', 'b' ])
    expect(result[0].components[0].groups[1].components).toHaveLength(8)
  })
})

describe('total text limit', () => {
  test('texts within 4000 characters in total are untouched', () => {
    const { result, warnings } = renderMessage(text('a'.repeat(2000)), btn('x'), text('b'.repeat(2000)))
    expect(result.map(c => c.content?.length)).toEqual([ 2000, undefined, 2000 ])
    expect(warnings).toEqual([])
  })

  test('cuts off text at the end and removes texts that end up empty', () => {
    const { result, warnings } = renderMessage(text('a'.repeat(3000)), btn('x'), text('b'.repeat(2000)), btn('y'), text('c'))
    expect(result.map(c => c.type === ComponentType.TextDisplay ? c.content.length : 'row')).toEqual([ 3000, 'row', 1000, 'row' ])
    expect(warnings).toEqual([ 'truncatedText' ])
  })

  test('counts text inside containers and sections', () => {
    const { result } = renderMessage(container(text('a'.repeat(3000))), section(text('b'.repeat(3000))).decorate(btn('x')))
    expect(result[0].components[0].content).toHaveLength(3000)
    expect(result[1].components[0].content).toHaveLength(1000)
  })

  test('sections and containers left without text are removed', () => {
    const { result } = renderMessage(text('a'.repeat(4000)), section(text('b')).decorate(btn('x')), container(text('c')))
    expect(result).toHaveLength(1)
  })

  test('applies to modals too', () => {
    const { result } = renderModal([
      { type: ComponentType.TextDisplay, content: 'a'.repeat(3000) },
      { type: ComponentType.Label, label: 'x', component: { type: ComponentType.TextInput, custom_id: 'i' } },
      { type: ComponentType.TextDisplay, content: 'b'.repeat(3000) },
    ])
    expect(result.map(c => c.content?.length)).toEqual([ 3000, undefined, 1000 ])
  })
})

describe('unique custom ids', () => {
  test('duplicates are replaced with ids that do nothing', () => {
    const { result, warnings } = renderMessage(btn('same'), btn('same'), btn('other'))
    const ids = result[0].components.map((c: any) => c.custom_id)
    expect(ids[0]).toBe('same')
    expect(ids[1].startsWith(FunctCompiler.NoopIndicator)).toBe(true)
    expect(ids[2]).toBe('other')
    expect(warnings).toEqual([ 'invalidCustomId' ])
  })

  test('checks nested components and menu items', () => {
    const { result } = renderMessage(
      container(btn('same')),
      section(text('a')).decorate(overflowMenu().group(menuItem().label('x').advanced.overrideCustomId('same')))
    )
    expect(result[1].trailing_accessory.groups[0].components[0].custom_id.startsWith(FunctCompiler.NoopIndicator)).toBe(true)
  })

  test('checks modals too (duplicates)', () => {
    const { result } = renderModal([
      { type: ComponentType.Label, label: 'x', component: { type: ComponentType.TextInput, custom_id: 'same' } },
      { type: ComponentType.Label, label: 'y', component: { type: ComponentType.TextInput, custom_id: 'same' } },
    ])
    expect(result[1].component.custom_id).not.toBe('same')
  })

  test('generated ids never collide', () => {
    const { warnings } = renderMessage(button(), button(), text('a'), button())
    expect(warnings).toEqual([])
  })
})

describe('modal component count', () => {
  const label = (i: number) => ({ type: ComponentType.Label, label: `l${i}`, component: { type: ComponentType.TextInput, custom_id: `i${i}` } })

  test('1 to 5 components are fine', () => {
    expect(renderModal([ label(0) ]).warnings).toEqual([])
    expect(renderModal([ 0, 1, 2, 3, 4 ].map(label)).warnings).toEqual([])
  })

  test('more than 5 are cut with a warning', () => {
    const { result, warnings } = renderModal([ 0, 1, 2, 3, 4, 5, 6 ].map(label))
    expect(result.map(c => c.label)).toEqual([ 'l0', 'l1', 'l2', 'l3', 'l4' ])
    expect(warnings).toEqual([ 'truncatedList' ])
  })

  test('an empty modal warns, Discord rejects it', () => {
    expect(renderModal([]).warnings).toEqual([ 'invalidComponent' ])
  })
})
