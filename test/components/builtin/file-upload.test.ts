import { describe, expect, test } from 'bun:test'
import { fileUpload } from '../../../src/components'
import { renderWithWarnings } from '../../helpers'


describe('fileUpload()', () => {
  test('defaults to min 1 and max 1', () => {
    expect(renderWithWarnings(fileUpload()).result).toMatchObject({ min_values: 1, max_values: 1 })
  })

  test('max() without a number allows 10 files', () => {
    expect(renderWithWarnings(fileUpload().max())).toMatchObject({ result: { max_values: 10 }, warnings: [] })
  })

  test('max_values is clamped to 10 with a warning', () => {
    expect(renderWithWarnings(fileUpload().max(25))).toMatchObject({ result: { max_values: 10 }, warnings: [ 'clampedValue' ] })
  })

  test('min_values is clamped to 0..10', () => {
    expect(renderWithWarnings(fileUpload().min(-3)).result.min_values).toBe(0)
    expect(renderWithWarnings(fileUpload().min(20).max()).result.min_values).toBe(10)
  })

  test('max_values defaults to min_values', () => {
    expect(renderWithWarnings(fileUpload().min(3))).toMatchObject({ result: { max_values: 3 }, warnings: [] })
  })

  test('a min above a set max is lowered with a warning', () => {
    expect(renderWithWarnings(fileUpload().min(5).max(2))).toMatchObject({ result: { min_values: 2, max_values: 2 }, warnings: [ 'clampedValue' ] })
  })

  test('file types are sent', () => {
    expect(renderWithWarnings(fileUpload().fileTypes('image', '.pdf')).result.file_types).toEqual([ 'image', '.pdf' ])
    expect(renderWithWarnings(fileUpload()).result.file_types).toBeUndefined()
  })

  test('more than 10 file types are cut with a warning', () => {
    const types = Array.from({ length: 12 }, (_, i) => `.t${i}` as const)
    const { result, warnings } = renderWithWarnings(fileUpload().fileTypes(...types))
    expect(result.file_types).toHaveLength(10)
    expect(warnings).toEqual([ 'truncatedList' ])
  })
})
