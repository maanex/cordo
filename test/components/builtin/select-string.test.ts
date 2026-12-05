import { describe, expect, test } from 'bun:test'
import { selectString } from '../../../src/components'
import { renderComponent } from '../../../src/components/component'
import { goto } from '../../../src/functions'
import { FunctCompiler } from '../../../src/functions/compiler'
import { createLockfile, inContext } from '../../helpers'


describe('selectString()', () => {
  test('clamps max_values to the option count', () => {
    const out = inContext(() => renderComponent(selectString()
      .addOption({ label: 'a' })
      .addOption({ label: 'b' })
      .max(10), null))!
    expect(out.max_values).toBe(2)
  })

  test('caps options at 25', () => {
    const select = selectString()
    for (let i = 0; i < 30; i++)
      select.addOption({ label: `o${i}` })
    expect(inContext(() => renderComponent(select, null))!.options).toHaveLength(25)
  })

  test('truncates option labels and descriptions to 100 characters', () => {
    const out = inContext(() => renderComponent(selectString().addOption({ label: 'a'.repeat(150), description: 'b'.repeat(150) }), null))!
    expect(out.options[0].label).toHaveLength(100)
    expect(out.options[0].description).toHaveLength(100)
  })

  test('option values and onClick functs round trip through the option value', () => {
    const lockfile = createLockfile({ routes: [ 'a' ] })
    const parsed = inContext(() => {
      const out = renderComponent(selectString().addOption({ label: 'x', value: 'my-value', onClick: goto('a') }), null)!
      return FunctCompiler.parseCustomId(out.options[0].value)
    }, { lockfile })
    expect(parsed.values).toEqual([ 'my-value' ])
    expect(parsed.functs).toHaveLength(1)
  })

  test('as() is encoded into the custom_id', () => {
    const lockfile = createLockfile()
    const parsed = inContext(() => FunctCompiler.parseCustomId(renderComponent(selectString().as('ref'), null)!.custom_id), { lockfile })
    expect(parsed.values).toEqual([ 'ref' ])
  })
})
