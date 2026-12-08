import { describe, expect, test } from 'bun:test'
import { LibLogger, type CordoLogger } from '../../src/lib/logger'
import { LibLimits } from '../../src/lib/limits'
import { createConfig, inContext } from '../helpers'


/** records calls and, like winston or pino, only works when called with the right `this` */
class ClassLogger implements CordoLogger {

  lines: string[] = []
  debug(message: string) { this.lines.push(`debug ${message}`) }
  info(message: string) { this.lines.push(`info ${message}`) }
  warn(message: string) { this.lines.push(`warn ${message}`) }
  error(message: string) { this.lines.push(`error ${message}`) }

}

describe('LibLogger', () => {
  test('writes to the configured logger, keeping `this` intact', () => {
    const logger = new ClassLogger()
    inContext(() => {
      LibLogger.debug('a')
      LibLogger.info('b')
      LibLogger.warn('c')
      LibLogger.error('d')
    }, { config: createConfig({ logger }) })
    expect(logger.lines).toEqual([ 'debug a', 'info b', 'warn c', 'error d' ])
  })

  test('cordo warnings go to the configured logger', () => {
    const logger = new ClassLogger()
    inContext(() => LibLimits.text('aa', 1, 'x'), { config: createConfig({ logger }) })
    expect(logger.lines).toHaveLength(1)
    expect(logger.lines[0]).toStartWith('warn [cordo:truncatedText]')
  })

  test('falls back to console without a config', () => {
    expect(inContext(() => LibLogger.get(), { config: null })).toBe(console)
    expect(LibLogger.get()).toBe(console)
  })

  test('console fits the logger type, so it works as is', () => {
    const logger: CordoLogger = console
    expect(logger).toBe(console)
  })
})
