import { describe, expect, test } from 'bun:test'
import { gallery, image } from '../../../src/components'
import { renderComponent } from '../../../src/components/component'
import { inContext } from '../../helpers'


describe('image()', () => {
  test('acts as a thumbnail on its own and as a gallery item inside a gallery', () => {
    const out = inContext(() => renderComponent(gallery(image('https://x.y/a.png').description('d')), null))!
    expect(out.type).toBe(12)
    expect(out.items[0]).toEqual({ type: undefined, media: { url: 'https://x.y/a.png' }, description: 'd', spoiler: undefined })
    expect(inContext(() => renderComponent(image('https://x.y/a.png'), null))!.type).toBe(11)
  })
})
