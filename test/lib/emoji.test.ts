import { describe, expect, test } from 'bun:test'
import { LibEmoji } from '../../src/lib/emoji'


describe('LibEmoji.read', () => {
  test('unicode emoji', () => {
    expect(LibEmoji.read('🔥')).toEqual({ id: null, name: '🔥' })
  })

  test('custom emoji strings, static and animated', () => {
    expect(LibEmoji.read('<:fire:123>')).toEqual({ id: '123', name: 'fire' })
    expect(LibEmoji.read('<a:fire:123>')).toMatchObject({ id: '123' })
  })

  test('emoji objects', () => {
    expect(LibEmoji.read({ id: '1' })).toEqual({ id: '1', name: null })
    expect(LibEmoji.read({ object: { name: 'x' } })).toEqual({ id: null, name: 'x' })
  })
})
