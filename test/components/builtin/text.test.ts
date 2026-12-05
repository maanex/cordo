import { describe, expect, test } from 'bun:test'
import { text } from '../../../src/components'
import { renderComponent } from '../../../src/components/component'
import { createConfig, inContext } from '../../helpers'


const content = (t: ReturnType<typeof text>) => inContext(() => renderComponent(t, null))!.content

describe('text()', () => {
  test('joins arguments with spaces', () => {
    expect(content(text('a', 1, 'b'))).toBe('a 1 b')
  })

  test('trims leading and trailing spaces per line', () => {
    expect(content(text('  a  \n   b '))).toBe('a\nb')
  })

  test('sizes', () => {
    expect(content(text('a').size('h1'))).toBe('# a')
    expect(content(text('a').size('h2'))).toBe('## a')
    expect(content(text('a').size('h3'))).toBe('### a')
    expect(content(text('a').size('small'))).toBe('-# a')
    expect(content(text('a').size('h1').size('default'))).toBe('a')
  })

  test('stacks inline formatting', () => {
    expect(content(text('a').bold().italic())).toBe('***a***')
    expect(content(text('a').underline().strike())).toBe('__~~a~~__')
    expect(content(text('a').bold(false))).toBe('a')
  })

  test('code and code blocks', () => {
    expect(content(text('a').code())).toBe('`a`')
    expect(content(text('a').codeBlock('ts'))).toBe('```ts\na```')
    expect(content(text('a').codeBlock())).toBe('```a```')
  })

  test('link wraps the formatted text but not the size prefix', () => {
    expect(content(text('a').bold().size('h2').link('https://x.y'))).toBe('## [**a**](https://x.y)')
  })

  test('quote', () => {
    expect(content(text('a').quote())).toBe('> a')
  })

  test('toString renders the same content', () => {
    expect(inContext(() => text('a').bold().toString())).toBe('**a**')
  })

  test('transformUserFacingText is applied to every argument', () => {
    const config = createConfig({ hooks: { transformUserFacingText: (v: string) => v.toUpperCase() } })
    const out = inContext(() => renderComponent(text('a', 'b').bold(), null), { config })
    expect(out!.content).toBe('**A B**')
  })
})
