import { describe, expect, test } from 'bun:test'
import { gallery, image } from '../../../src/components'
import { renderComponent } from '../../../src/components/component'
import { inContext, renderWithWarnings } from '../../helpers'


const img = (i = 0) => image(`https://x.y/${i}.png`)

describe('image()', () => {
  test('acts as a thumbnail on its own and as a gallery item inside a gallery', () => {
    const out = inContext(() => renderComponent(gallery(img().description('d')), null))!
    expect(out.type).toBe(12)
    expect(out.items[0]).toEqual({ type: undefined, media: { url: 'https://x.y/0.png' }, description: 'd', spoiler: undefined })
    expect(inContext(() => renderComponent(img(), null))!.type).toBe(11)
  })

  test('size maps to the thumbnail size', () => {
    expect(inContext(() => renderComponent(img().size('small'), null))!.size).toBe(4)
    expect(inContext(() => renderComponent(img().size('large-responsive'), null))!.size).toBe(0)
    expect(inContext(() => renderComponent(img(), null))!.size).toBeUndefined()
  })

  test('size is left out in a gallery with a warning', () => {
    const { result, warnings } = renderWithWarnings(gallery(img().size('medium')))
    expect(result.items[0].size).toBeUndefined()
    expect(warnings).toEqual([ 'unsupportedAttribute' ])
  })

  test('descriptions are cut to 1024 characters with a warning', () => {
    const { result, warnings } = renderWithWarnings(img().description('d'.repeat(1100)))
    expect(result.description).toHaveLength(1024)
    expect(warnings).toEqual([ 'truncatedText' ])
  })
})

describe('gallery()', () => {
  test('up to 10 items are kept', () => {
    expect(renderWithWarnings(gallery(...Array.from({ length: 10 }, (_, i) => img(i))))).toMatchObject({ warnings: [] })
  })

  test('more than 10 items are cut with a warning', () => {
    const { result, warnings } = renderWithWarnings(gallery(...Array.from({ length: 12 }, (_, i) => img(i))))
    expect(result.items).toHaveLength(10)
    expect(warnings).toEqual([ 'truncatedList' ])
  })

  test('a gallery without visible items is not rendered', () => {
    expect(renderWithWarnings(gallery()).result).toBeNull()
    expect(renderWithWarnings(gallery(img().visible(false))).result).toBeNull()
  })

  test('hidden items are left out', () => {
    expect(renderWithWarnings(gallery(img(), img().visible(false))).result.items).toHaveLength(1)
  })
})
