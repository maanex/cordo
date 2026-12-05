import { describe, expect, test } from 'bun:test'
import { renderComponentList, renderComponent, readComponent, ComponentType } from '../../src/components/component'
import { createModifier } from '../../src/components/modifier'
import { button, container, menuItem, overflowMenu, row, section, selectString, text, textInput, divider } from '../../src/components'
import { inContext } from '../helpers'


const render = (...list: any[]) => inContext(() => renderComponentList(list, null))
const types = (out: any[]) => out.map(c => c.type === ComponentType.ActionRow
  ? c.components.map((cc: any) => cc.type)
  : c.type)

const btn = (label = 'b') => button().label(label)
const menu = () => overflowMenu().group(menuItem().label('x'))

describe('auto rows', () => {
  test('wraps loose buttons into a row', () => {
    expect(types(render(btn(), btn()))).toEqual([ [ 2, 2 ] ])
  })

  test('splits loose buttons into rows of five', () => {
    const out = render(...Array.from({ length: 12 }, () => btn()))
    expect(types(out)).toEqual([ [ 2, 2, 2, 2, 2 ], [ 2, 2, 2, 2, 2 ], [ 2, 2 ] ])
  })

  test('a non-button component ends the current row', () => {
    const out = render(btn(), btn(), text('hi'), btn())
    expect(types(out)).toEqual([ [ 2, 2 ], 10, [ 2 ] ])
  })

  test('selects get their own row and close an open button row', () => {
    const out = render(btn(), selectString().addOption({ label: 'a' }), btn())
    expect(types(out)).toEqual([ [ 2 ], [ 3 ], [ 2 ] ])
  })

  test('text inputs get their own row', () => {
    expect(types(render(textInput(), textInput()))).toEqual([ [ 4 ], [ 4 ] ])
  })

  test('overflow menus are packed into rows like buttons', () => {
    const out = render(btn(), menu(), btn(), btn(), btn(), menu())
    expect(types(out)).toEqual([ [ 2, 25, 2, 2, 2 ], [ 25 ] ])
  })

  test('buttons already inside a row are not wrapped again', () => {
    const out = render(row(btn(), btn()), btn())
    expect(types(out)).toEqual([ [ 2, 2 ], [ 2 ] ])
  })

  test('loose buttons inside a container get wrapped too', () => {
    const [ out ] = render(container(text('a'), btn(), btn()))
    expect(types(out.components)).toEqual([ 10, [ 2, 2 ] ])
  })
})

describe('visibility', () => {
  test('hidden components are not rendered', () => {
    expect(types(render(text('a'), divider().visible(false), btn().visible(false)))).toEqual([ 10 ])
  })

  test('a row with only hidden components is dropped', () => {
    expect(render(row(btn().visible(false)))).toEqual([])
  })

  test('renderComponent returns null for hidden components', () => {
    expect(renderComponent(text('a').visible(false), null)).toBeNull()
  })
})

describe('text merging', () => {
  test('adjacent text components are joined with a newline', () => {
    expect(render(text('a'), text('b'), text('c'))).toEqual([
      { type: ComponentType.TextDisplay, content: 'a\nb\nc' }
    ])
  })

  test('text separated by another component is not joined', () => {
    const out = render(text('a'), divider(), text('b'))
    expect(out.map(c => c.content)).toEqual([ 'a', undefined, 'b' ])
  })
})

describe('modifiers', () => {
  test('modifiers do not render as components', () => {
    expect(types(render(createModifier({ name: 'noop' }), text('a')))).toEqual([ 10 ])
  })

  test('onRender only applies to components after the modifier', () => {
    const mod = createModifier({
      name: 'hide',
      hooks: { onRender: c => ({ ...c, visible: false }) }
    })
    expect(render(text('before'), divider(), mod, text('after')).map(c => c.content)).toEqual([ 'before', undefined ])
  })

  test('beforeRender and afterRender see the whole list', () => {
    const before = createModifier({
      name: 'before',
      hooks: { beforeRender: list => list.slice(1) }
    })
    const after = createModifier({
      name: 'after',
      hooks: { afterRender: list => [ ...list, { type: 999 } ] }
    })
    expect(types(render(before, after, divider(), text('a')))).toEqual([ 10, 999 ])
  })

  test('a modifier with the same name is only applied once', () => {
    let calls = 0
    const mod = () => createModifier({
      name: 'count',
      hooks: { afterRender: (l) => { calls++; return l } }
    })
    render(mod(), mod(), text('a'))
    expect(calls).toBe(1)
  })
})

describe('attributes', () => {
  /** wraps a component's render function to record the meta it is rendered with */
  function probe() {
    const comp = text('probe')
    const payload = readComponent(comp)
    const originalRender = payload.render
    const seen: Array<Parameters<typeof originalRender>[0]> = []
    payload.render = (meta) => {
      seen.push(meta)
      return originalRender(meta)
    }
    return { comp, seen }
  }

  test('attributes are passed down to children', () => {
    const { comp, seen } = probe()
    render(container(comp).attributes({ foo: 1 }))
    expect(seen[0].attributes).toEqual({ foo: 1 })
  })

  test('own attributes win over inherited ones', () => {
    const { comp, seen } = probe()
    comp.attributes({ foo: 2 })
    render(container(comp).attributes({ foo: 1, bar: 1 }))
    expect(seen[0].attributes).toEqual({ foo: 2, bar: 1 })
  })

  test('hirarchy lists the parents, closest first', () => {
    const { comp, seen } = probe()
    render(container(section(comp)))
    expect(seen[0].hirarchy).toEqual([ 'Section', 'Container' ])
  })
})
