import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { ConfigInternals } from '../../../src/core/files/config'
import { Cordo } from '../../../src/core'
import { CordoMagic } from '../../../src/core/magic'
import { Flags as GotoFlags } from '../../../src/functions/impl/goto'
import { Flags as RunFlags } from '../../../src/functions/impl/run'


const src = resolve(import.meta.dir, '../../../src')
let dir: string
const previousEnv = process.env.CORDO_CONFIG_PATH

async function withConfigFile(name: string, content: string) {
  const path = join(dir, name)
  await writeFile(path, content)
  process.env.CORDO_CONFIG_PATH = path
  return ConfigInternals.readAndParseConfig()
}

beforeAll(async () => { dir = await mkdtemp(join(tmpdir(), 'cordo-config-')) })
afterAll(async () => {
  process.env.CORDO_CONFIG_PATH = previousEnv
  await rm(dir, { recursive: true, force: true })
})

describe('readAndParseConfig', () => {
  test('merges the config file with the defaults and resolves paths', async () => {
    const config = await withConfigFile('a.config.ts', `
      import { defineCordoConfig } from '${src}/core/files/config'
      export default defineCordoConfig({
        paths: { root: '${dir}', types: './types.d.ts' },
        client: { id: '123' },
        functDefaultFlags: { goto: { private: true }, run: { wait: true } }
      })
    `)

    expect(config.client.id).toBe('123')
    expect(config.upstream.baseUrl).toBe('https://discord.com/api/v10')
    expect(config.paths).toEqual({
      root: dir,
      routes: join(dir, 'routes'),
      lockfile: join(dir, 'cordo.lock'),
      types: join(dir, 'types.d.ts')
    })
    expect(config.functDefaultFlags.gotoBits).toBe(GotoFlags.Private)
    expect(config.functDefaultFlags.runBits).toBe(RunFlags.Wait)
  })

  test('ignores default exports that were not made with defineCordoConfig', async () => {
    const config = await withConfigFile('b.config.ts', 'export default { client: { id: \'nope\' } }')
    expect(config.client.id).toBe('')
  })

  test('falls back to the defaults when the file is missing', async () => {
    process.env.CORDO_CONFIG_PATH = join(dir, 'missing.config.ts')
    const config = await ConfigInternals.readAndParseConfig()
    expect(config.headless).toBe(false)
    expect(config.paths.types).toBeNull()
  })

  test('defaults the logger to console', async () => {
    process.env.CORDO_CONFIG_PATH = join(dir, 'missing.config.ts')
    expect((await ConfigInternals.readAndParseConfig()).logger).toBe(console)
  })

  test('keeps a custom logger instance as is instead of merging it', async () => {
    const config = await withConfigFile('logger.config.ts', `
      import { defineCordoConfig } from '${src}/core/files/config'
      class Logger { debug() {} info() {} warn() {} error() {} }
      export const logger = new Logger()
      export default defineCordoConfig({ logger })
    `)
    const { logger } = await import(join(dir, 'logger.config.ts'))
    expect(config.logger).toBe(logger)
  })

  test('keeps a plain object logger as is, without adding console methods', async () => {
    const config = await withConfigFile('plain-logger.config.ts', `
      import { defineCordoConfig } from '${src}/core/files/config'
      export const logger = { warn() {} }
      export default defineCordoConfig({ logger })
    `)
    const { logger } = await import(join(dir, 'plain-logger.config.ts'))
    expect(config.logger).toBe(logger)
    expect('info' in config.logger).toBe(false)
  })

  test('a logger passed to mountCordo replaces the one from the config file instead of merging with it', async () => {
    await withConfigFile('mount.config.ts', `
      import { defineCordoConfig } from '${src}/core/files/config'
      export default defineCordoConfig({ headless: true, logger: { debug() {}, info() {}, warn() {}, error() {} } })
    `)
    const logger = { debug() {}, info() {}, warn() {}, error() {} }
    try {
      await Cordo.mountCordo({ logger })
      expect(CordoMagic.globalConfig!.logger).toBe(logger)
    } finally {
      CordoMagic.globalConfig = null
    }
  })

  test('headless configs keep their paths as given', async () => {
    const config = await withConfigFile('c.config.ts', `
      import { defineCordoConfig } from '${src}/core/files/config'
      export default defineCordoConfig({ headless: true })
    `)
    expect(config.paths.root).toBe('.')
  })
})
