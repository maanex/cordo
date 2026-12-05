import { describe, expect, test } from 'bun:test'
import { modal, selectString } from '../../../src/components'
import { renderComponent } from '../../../src/components/component'
import { goto } from '../../../src/functions'
import { FunctCompiler } from '../../../src/functions/compiler'
import { createLockfile, inContext, renderWithWarnings } from '../../helpers'


const options = (n: number) => Array.from({ length: n }, (_, i) => ({ label: `o${i}` }))
const inModal = (select: any) => {
  const out = renderWithWarnings(modal(select).title('t'))
  return { result: out.result.components[0].component, warnings: out.warnings }
}

describe('selectString()', () => {
  describe('options', () => {
    test('up to 25 options are kept', () => {
      expect(renderWithWarnings(selectString().setOptions(options(25)))).toMatchObject({ warnings: [] })
    })

    test('more than 25 options are cut with a warning', () => {
      const { result, warnings } = renderWithWarnings(selectString().setOptions(options(30)))
      expect(result.options).toHaveLength(25)
      expect(warnings).toEqual([ 'truncatedList' ])
    })

    test('labels and descriptions are cut to 100 characters with a warning', () => {
      const { result, warnings } = renderWithWarnings(selectString().addOption({ label: 'a'.repeat(150), description: 'b'.repeat(150) }))
      expect(result.options[0].label).toHaveLength(100)
      expect(result.options[0].description).toHaveLength(100)
      expect(warnings).toEqual([ 'truncatedText', 'truncatedText' ])
    })

    test('with an overridden custom_id, values are used as is and cut to 100 characters', () => {
      const { result, warnings } = renderWithWarnings(selectString().advanced.overrideCustomId('s').addOption({ label: 'a', value: 'v'.repeat(120) }))
      expect(result.options[0].value).toHaveLength(100)
      expect(warnings).toEqual([ 'truncatedText' ])
    })

    test('values and onClick functs round trip through the option value', () => {
      const lockfile = createLockfile({ routes: [ 'a' ] })
      const parsed = inContext(() => {
        const out = renderComponent(selectString().addOption({ label: 'x', value: 'my-value', onClick: goto('a') }), null)!
        return FunctCompiler.parseCustomId(out.options[0].value)
      }, { lockfile })
      expect(parsed.values).toEqual([ 'my-value' ])
      expect(parsed.functs).toHaveLength(1)
    })

    test('values too long to encode do nothing instead of breaking the message', () => {
      const lockfile = createLockfile()
      const { result, warnings } = renderWithWarnings(selectString().addOption({ label: 'x', value: 'v'.repeat(120) }), { lockfile })
      expect(result.options[0].value.startsWith(FunctCompiler.NoopIndicator)).toBe(true)
      expect(warnings).toEqual([ 'invalidCustomId' ])
    })
  })

  test('placeholders are cut to 150 characters with a warning', () => {
    const { result, warnings } = renderWithWarnings(selectString().placeholder('p'.repeat(200)))
    expect(result.placeholder).toHaveLength(150)
    expect(warnings).toEqual([ 'truncatedText' ])
  })

  describe('min and max values', () => {
    test('left out unless set', () => {
      expect(renderWithWarnings(selectString().setOptions(options(3))).result).toMatchObject({ min_values: undefined, max_values: undefined })
    })

    test('max() without a number allows all options', () => {
      expect(renderWithWarnings(selectString().setOptions(options(3)).max())).toMatchObject({ result: { max_values: 3 }, warnings: [] })
      expect(renderWithWarnings(selectString().setOptions(options(30)).max()).result.max_values).toBe(25)
    })

    test('max_values is clamped to the option count with a warning', () => {
      expect(renderWithWarnings(selectString().setOptions(options(2)).max(10))).toMatchObject({ result: { max_values: 2 }, warnings: [ 'clampedValue' ] })
    })

    test('max_values is at most 25 even with more options', () => {
      expect(renderWithWarnings(selectString().setOptions(options(30)).max(30)).result.max_values).toBe(25)
    })

    test('min_values is clamped to 0..25', () => {
      expect(renderWithWarnings(selectString().setOptions(options(30)).min(-1)).result.min_values).toBe(0)
      expect(renderWithWarnings(selectString().setOptions(options(30)).min(30).max()).result.min_values).toBe(25)
    })

    test('a min above an unset max raises max', () => {
      expect(renderWithWarnings(selectString().setOptions(options(5)).min(3))).toMatchObject({ result: { min_values: 3, max_values: 3 }, warnings: [] })
    })

    test('a min above a set max is lowered with a warning', () => {
      expect(renderWithWarnings(selectString().setOptions(options(5)).min(4).max(2))).toMatchObject({ result: { min_values: 2, max_values: 2 }, warnings: [ 'clampedValue' ] })
    })
  })

  describe('in modals', () => {
    test('disabled is left out with a warning and functs are kept', () => {
      const lockfile = createLockfile({ routes: [ 'a' ] })
      const out = renderWithWarnings(modal(selectString().addOption({ label: 'a' }).disabled().onSubmit(goto('a'))).title('t'), { lockfile })
      const select = out.result.components[0].component
      expect(select.disabled).toBeUndefined()
      expect(out.warnings).toEqual([ 'unsupportedAttribute' ])
      expect(inContext(() => FunctCompiler.parseCustomId(select.custom_id), { lockfile }).functs).toHaveLength(1)
    })

    test('required is sent', () => {
      expect(inModal(selectString().addOption({ label: 'a' }).required(false)).result.required).toBe(false)
    })

    test('min 0 makes it optional', () => {
      expect(inModal(selectString().addOption({ label: 'a' }).min(0))).toMatchObject({ result: { min_values: 0, required: false }, warnings: [] })
    })

    test('min 0 and required raises min to 1 with a warning', () => {
      expect(inModal(selectString().addOption({ label: 'a' }).min(0).required())).toMatchObject({ result: { min_values: 1, required: true }, warnings: [ 'clampedValue' ] })
    })
  })

  test('an empty overridden custom_id does not compile functs into the options either', () => {
    const lockfile = createLockfile({ routes: [ 'a' ] })
    const { result } = renderWithWarnings(selectString().advanced.overrideCustomId('').addOption({ label: 'x', value: 'v', onClick: goto('a') }), { lockfile })
    expect(result.custom_id.startsWith(FunctCompiler.NoopIndicator)).toBe(true)
    expect(result.options[0].value).toBe('v')
  })

  test('disabled(false) in a modal does not warn', () => {
    expect(inModal(selectString().addOption({ label: 'a' }).disabled(false)).warnings).toEqual([])
  })

  describe('in messages', () => {
    test('disabled is kept and required is left out', () => {
      expect(renderWithWarnings(selectString().addOption({ label: 'a' }).disabled().required()).result).toMatchObject({ disabled: true, required: undefined })
    })
  })

  test('as() is encoded into the custom_id', () => {
    const lockfile = createLockfile()
    const parsed = inContext(() => FunctCompiler.parseCustomId(renderComponent(selectString().as('ref'), null)!.custom_id), { lockfile })
    expect(parsed.values).toEqual([ 'ref' ])
  })
})
