import { describe, expect, test } from 'bun:test'
import { button, linkButton } from '../../../src/components'
import { renderComponent } from '../../../src/components/component'
import { goto } from '../../../src/functions'
import { FunctCompiler } from '../../../src/functions/compiler'
import { createLockfile, inContext } from '../../helpers'


const render = (c: any) => inContext(() => renderComponent(c, null))!

describe('button()', () => {
  test('placeholder label only when there is no emoji', () => {
    expect(render(button()).label).toBe('Click')
    expect(render(button().emoji('🔥')).label).toBe('')
  })

  test('truncates labels to 80 characters', () => {
    expect(render(button().label('a'.repeat(100))).label).toHaveLength(80)
  })

  test('greyOut resets the style to secondary', () => {
    expect(render(button().style('danger').disabled(true, { greyOut: true })).style).toBe(2)
    expect(render(button().style('danger').disabled(true)).style).toBe(4)
  })

  test('disabled buttons drop their functs', () => {
    const lockfile = createLockfile({ routes: [ 'a' ] })
    const id = inContext(() => renderComponent(button().disabled().onClick(goto('a')), null)!.custom_id, { lockfile })
    expect(id.startsWith(FunctCompiler.NoopIndicator)).toBe(true)
  })

  test('overrideCustomId wins over functs', () => {
    const id = inContext(() => renderComponent(button().onClick(goto('a')).advanced.overrideCustomId('mine'), null)!.custom_id)
    expect(id).toBe('mine')
  })

  test('custom emoji strings are parsed', () => {
    expect(render(button().emoji('<:name:123>')).emoji).toEqual({ id: '123', name: 'name' })
  })
})

describe('linkButton()', () => {
  test('defaults the label to the hostname', () => {
    expect(render(linkButton('https://example.com/a')).label).toBe('example.com')
  })

  test('truncates labels to 80 and urls to 512 characters', () => {
    const out = render(linkButton(`https://example.com/${'a'.repeat(600)}`).label('l'.repeat(100)))
    expect(out.label).toHaveLength(80)
    expect(out.url).toHaveLength(512)
  })

  test('has no custom_id', () => {
    expect(render(linkButton('https://example.com')).custom_id).toBeUndefined()
  })
})
