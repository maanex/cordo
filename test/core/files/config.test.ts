import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { ConfigInternals } from '../../../src/core/files/config'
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

  test('headless configs keep their paths as given', async () => {
    const config = await withConfigFile('c.config.ts', `
      import { defineCordoConfig } from '${src}/core/files/config'
      export default defineCordoConfig({ headless: true })
    `)
    expect(config.paths.root).toBe('.')
  })
})
