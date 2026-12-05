import { describe, expect, test } from 'bun:test'
import { button, linkButton, skuButton } from '../../../src/components'
import { renderComponent } from '../../../src/components/component'
import { goto } from '../../../src/functions'
import { FunctCompiler } from '../../../src/functions/compiler'
import { collectWarnings, createLockfile, inContext, renderWithWarnings } from '../../helpers'


const render = (c: any): any => inContext(() => renderComponent(c, null))!

describe('button()', () => {
  test('placeholder label only when there is no emoji', () => {
    expect(render(button()).label).toBe('Click')
    expect(render(button().emoji('🔥')).label).toBe('')
  })

  test('labels up to 80 characters are kept', () => {
    expect(renderWithWarnings(button().label('a'.repeat(80)))).toMatchObject({ result: { label: 'a'.repeat(80) }, warnings: [] })
  })

  test('longer labels are cut to 80 characters with a warning', () => {
    const { result, warnings } = renderWithWarnings(button().label('a'.repeat(100)))
    expect(result.label).toHaveLength(80)
    expect(warnings).toEqual([ 'truncatedText' ])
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

  test('overridden custom_ids longer than 100 characters are cut', () => {
    const { result, warnings } = renderWithWarnings(button().advanced.overrideCustomId('a'.repeat(120)))
    expect(result.custom_id).toHaveLength(100)
    expect(warnings).toEqual([ 'invalidCustomId' ])
  })

  test('empty overridden custom_ids are replaced with a noop id', () => {
    const { result, warnings } = renderWithWarnings(button().advanced.overrideCustomId(''))
    expect(result.custom_id.startsWith(FunctCompiler.NoopIndicator)).toBe(true)
    expect(warnings).toEqual([ 'invalidCustomId' ])
  })

  test('custom emoji strings are parsed', () => {
    expect(render(button().emoji('<:name:123>')).emoji).toEqual({ id: '123', name: 'name' })
  })
})

describe('linkButton()', () => {
  test('defaults the label to the hostname', () => {
    expect(render(linkButton('https://example.com/a')).label).toBe('example.com')
  })

  test('longer labels are cut to 80 characters with a warning', () => {
    const { result, warnings } = renderWithWarnings(linkButton('https://example.com').label('l'.repeat(100)))
    expect(result.label).toHaveLength(80)
    expect(warnings).toEqual([ 'truncatedText' ])
  })

  test('urls up to 512 characters are fine', () => {
    const url = `https://example.com/${'a'.repeat(512 - 20)}`
    expect(renderWithWarnings(linkButton(url))).toMatchObject({ result: { url }, warnings: [] })
  })

  test('longer urls are kept whole with a warning, a cut url would be broken', () => {
    const url = `https://example.com/${'a'.repeat(600)}`
    expect(renderWithWarnings(linkButton(url))).toMatchObject({ result: { url }, warnings: [ 'longUrl' ] })
  })

  test('emoji are sent as emoji objects', () => {
    expect(render(linkButton('https://x.y').emoji('🔗')).emoji).toEqual({ id: null, name: '🔗' })
    expect(render(linkButton('https://x.y').emoji('<:name:123>')).emoji).toEqual({ id: '123', name: 'name' })
  })

  test('has no custom_id', () => {
    expect(render(linkButton('https://example.com')).custom_id).toBeUndefined()
  })
})

describe('skuButton()', () => {
  test('has only a sku_id, no label, emoji, url or custom_id', () => {
    expect(render(skuButton('123'))).toEqual({ type: 2, style: 6, sku_id: '123' })
  })
})
