import { describe, expect, test } from 'bun:test'
import { button, menuItem, overflowMenu, row, selectString } from '../../../src/components'
import { renderComponent, renderComponentList } from '../../../src/components/component'
import { collectWarnings, inContext } from '../../helpers'


const render = (...list: any[]) => collectWarnings(() => inContext(() => renderComponentList(list, null)))
const shape = (rows: any[]) => rows.map(r => r.components.map((c: any) => c.type))

describe('row()', () => {
  test('up to 5 buttons stay in one row', () => {
    const { result, warnings } = render(row(button(), button(), button(), button(), button()))
    expect(shape(result)).toEqual([ [ 2, 2, 2, 2, 2 ] ])
    expect(warnings).toEqual([])
  })

  test('a single select stays in one row', () => {
    const { result, warnings } = render(row(selectString().addOption({ label: 'a' })))
    expect(shape(result)).toEqual([ [ 3 ] ])
    expect(warnings).toEqual([])
  })

  test('overflow menus take a button slot', () => {
    const { result } = render(row(button(), overflowMenu().group(menuItem().label('a'))))
    expect(shape(result)).toEqual([ [ 2, 25 ] ])
  })

  test('more than 5 buttons are split into multiple rows', () => {
    const buttons = Array.from({ length: 7 }, () => button())
    const { result, warnings } = render(row(buttons as any))
    expect(shape(result)).toEqual([ [ 2, 2, 2, 2, 2 ], [ 2, 2 ] ])
    expect(warnings).toEqual([ 'invalidLayout' ])
  })

  test('selects mixed with buttons get their own row, order is kept', () => {
    const select = () => selectString().addOption({ label: 'a' })
    const { result, warnings } = render(row([ button(), select(), button(), select() ] as any))
    expect(shape(result)).toEqual([ [ 2 ], [ 3 ], [ 2 ], [ 3 ] ])
    expect(warnings).toEqual([ 'invalidLayout' ])
  })

  test('rendering an oversized row directly returns all of its rows', () => {
    const buttons = Array.from({ length: 7 }, () => button())
    const out = inContext(() => renderComponent(row(buttons as any), null))
    expect(Array.isArray(out)).toBe(true)
    expect((out as any[]).map(r => r.components.length)).toEqual([ 5, 2 ])
  })

  test('hidden components do not count', () => {
    const { result } = render(row(button(), button().visible(false)))
    expect(shape(result)).toEqual([ [ 2 ] ])
  })
})
