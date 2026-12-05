import { describe, expect, test } from 'bun:test'
import { goto, parseFlags as parseGotoFlags, Flags as GotoFlags } from '../../../src/functions/impl/goto'
import { run, parseFlags as parseRunFlags, Flags as RunFlags } from '../../../src/functions/impl/run'
import { FunctInternals } from '../../../src/functions/funct'
import { createConfig, inContext } from '../../helpers'


describe('goto()', () => {
  test('parseFlags sets and clears bits on top of the default', () => {
    expect(parseGotoFlags({ private: true })).toBe(GotoFlags.Private)
    expect(parseGotoFlags({ asReply: true, disableComponents: true })).toBe(GotoFlags.AsReply | GotoFlags.DisableComponents)
    expect(parseGotoFlags({ private: false }, GotoFlags.Private | GotoFlags.AsReply)).toBe(GotoFlags.AsReply)
    expect(parseGotoFlags(undefined, 0b101)).toBe(0b101)
  })

  test('uses the configured default flags', () => {
    const config = createConfig({ functDefaultFlags: { gotoBits: GotoFlags.Private } as any })
    const flags = inContext(() => FunctInternals.readFunct(goto('a', { asReply: true })).flags, { config })
    expect(flags).toBe(GotoFlags.Private | GotoFlags.AsReply)
  })

  test('passing a funct copies its path and flags', () => {
    const base = goto('a', { private: true })
    expect(FunctInternals.readFunct(goto(base, { asReply: true }))).toEqual({
      type: 'goto',
      path: 'a',
      flags: GotoFlags.Private | GotoFlags.AsReply
    })
  })
})

describe('run()', () => {
  test('parseFlags sets and clears bits on top of the default', () => {
    expect(parseRunFlags({ wait: true, continueOnError: true })).toBe(RunFlags.Wait | RunFlags.ContinueOnError)
    expect(parseRunFlags({ wait: false }, RunFlags.Wait | RunFlags.PrivateErrorMessage)).toBe(RunFlags.PrivateErrorMessage)
  })

  test('flags fit into a single id character together with the funct type', () => {
    // compiler encodes `flags << 2 | type` into one base64 character
    const maxFlags = Math.max(
      parseRunFlags({ wait: true, continueOnError: true, privateErrorMessage: true }),
      parseGotoFlags({ asReply: true, private: true, disableComponents: true })
    )
    expect((maxFlags << 2 | 0b11) < 64).toBe(true)
  })

  test('passing a funct copies its path and flags', () => {
    expect(FunctInternals.readFunct(run(run('x', { wait: true })))).toEqual({ type: 'run', path: 'x', flags: RunFlags.Wait })
  })
})
