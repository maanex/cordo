import { describe, expect, test } from 'bun:test'
import { menuItem, menuLink, overflowMenu } from '../../../src/components'
import { renderComponent } from '../../../src/components/component'
import { goto } from '../../../src/functions'
import { FunctCompiler } from '../../../src/functions/compiler'
import { createConfig, createLockfile, inContext, renderWithWarnings } from '../../helpers'


const render = (c: any, config = createConfig()): any => inContext(() => renderComponent(c, null), { config })

describe('overflowMenu()', () => {
  test('renders labeled and unlabeled groups', () => {
    const out = render(overflowMenu()
      .group('Manage', menuItem().label('a').advanced.overrideCustomId('a'))
      .group(menuItem().label('b').advanced.overrideCustomId('b')))
    expect(out).toEqual({
      type: 25,
      groups: [
        { label: 'Manage', components: [ { type: 26, label: 'a', style: 1, custom_id: 'a' } ] },
        { label: undefined, components: [ { type: 26, label: 'b', style: 1, custom_id: 'b' } ] }
      ]
    })
  })

  test('drops groups whose items are all hidden', () => {
    const out = render(overflowMenu()
      .group('Hidden', menuItem().label('a').visible(false))
      .group('Shown', menuItem().label('b')))
    expect(out!.groups.map((g: any) => g.label)).toEqual([ 'Shown' ])
  })

  test('is not rendered without any visible items', () => {
    expect(render(overflowMenu())).toBeNull()
    expect(render(overflowMenu().group('x', menuItem().visible(false)))).toBeNull()
  })

  test('group labels go through transformUserFacingText', () => {
    const contexts: any[] = []
    const config = createConfig({
      hooks: {
        transformUserFacingText: (v: string, ctx: any) => {
          contexts.push(ctx)
          return v.toUpperCase()
        }
      }
    })
    const out = render(overflowMenu().group('manage', menuItem().label('a').description('d')), config)
    expect(out!.groups[0].label).toBe('MANAGE')
    expect(out!.groups[0].components[0]).toMatchObject({ label: 'A', description: 'D' })
    expect(contexts.map(c => `${c.component}:${c.position}`).sort()).toEqual([
      'MenuActionItem:description', 'MenuActionItem:label', 'OverflowMenu:group.label'
    ])
  })
})

describe('menuItem()', () => {
  test('styles, emoji, description and disabled', () => {
    const out = render(menuItem().label('a').style('danger').emoji('🔥').description('d').disabled().advanced.overrideCustomId('x'))
    expect(out).toEqual({
      type: 26,
      label: 'a',
      description: 'd',
      emoji: { id: null, name: '🔥' },
      style: 2,
      disabled: true,
      custom_id: 'x'
    })
  })

  test('uses a placeholder label when none is set', () => {
    expect(render(menuItem().advanced.overrideCustomId('x'))!.label).toBe('Click')
  })

  test('onClick functs end up in the custom_id', () => {
    const lockfile = createLockfile({ routes: [ 'edit' ] })
    const customId = inContext(() => renderComponent(menuItem().label('a').onClick(goto('edit')), null)!.custom_id, { lockfile })
    const parsed = inContext(() => FunctCompiler.parseCustomId(customId), { lockfile })
    expect(parsed.functs).toHaveLength(1)
  })

  test('disabled items drop their functs', () => {
    const lockfile = createLockfile({ routes: [ 'edit' ] })
    const customId = inContext(() => renderComponent(menuItem().label('a').disabled().onClick(goto('edit')), null)!.custom_id, { lockfile })
    expect(customId.startsWith(FunctCompiler.NoopIndicator)).toBe(true)
  })
})

describe('menuLink()', () => {
  test('renders as a link item without custom_id', () => {
    expect(render(menuLink('https://example.com/docs').label('Docs'))).toEqual({
      type: 26,
      label: 'Docs',
      style: 3,
      url: 'https://example.com/docs'
    })
  })

  test('defaults the label to the hostname', () => {
    expect(render(menuLink('https://example.com/docs'))!.label).toBe('example.com')
  })

  test('long urls are kept whole with a warning', () => {
    const url = `https://example.com/${'a'.repeat(600)}`
    expect(renderWithWarnings(menuLink(url))).toMatchObject({ result: { url }, warnings: [ 'longUrl' ] })
  })

  test('emoji and overridden custom_ids are checked like on buttons', () => {
    expect(render(menuLink('https://x.y').emoji('<:a:1>'))!.emoji).toEqual({ id: '1', name: 'a' })
    expect(renderWithWarnings(menuItem().advanced.overrideCustomId('i'.repeat(120)))).toMatchObject({ warnings: [ 'invalidCustomId' ] })
  })
})
