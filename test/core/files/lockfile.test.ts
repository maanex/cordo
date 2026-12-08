import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { LockfileInternals } from '../../../src/core/files/lockfile'
import { createLockfile } from '../../helpers'


let dir: string
beforeAll(async () => { dir = await mkdtemp(join(tmpdir(), 'cordo-lockfile-')) })
afterAll(() => rm(dir, { recursive: true, force: true }))

describe('lockfile', () => {
  test('write and read round trip', async () => {
    const path = join(dir, 'roundtrip.lock')
    const lockfile = createLockfile({ routes: [ 'index', 'items/[id]/edit' ], lut: [ 'constant-one', 'constant-two' ] })
    lockfile.reg.commandSyncHash = 'abc123'
    await LockfileInternals.writeLockfile(path, lockfile)

    const read = await LockfileInternals.readLockfile(path)
    expect(read).toMatchObject({
      version: 1,
      reg: { idCounter: 2, lutCounter: 2, commandSyncHash: 'abc123' },
      routes: lockfile.routes,
      lut: [ 'constant-one', 'constant-two' ]
    })
  })

  test('returns null for missing files', async () => {
    expect(await LockfileInternals.readLockfile(join(dir, 'missing.lock'))).toBeNull()
  })

  test('returns null for files without a version header', async () => {
    const path = join(dir, 'invalid.lock')
    await writeFile(path, '[routes]\n000 index.ts\n')
    expect(await LockfileInternals.readLockfile(path)).toBeNull()
  })

  test('readOrCreateLockfile creates an empty lockfile on disk', async () => {
    const path = join(dir, 'new.lock')
    const created = await LockfileInternals.readOrCreateLockfile(path)
    expect(created.routes).toEqual([])
    expect(await LockfileInternals.readLockfile(path)).toMatchObject({ version: 1, routes: [] })
  })

  test('writes route types for implemented routes only', async () => {
    const typesPath = join(dir, 'types.d.ts')
    const lockfile = createLockfile({ routes: [ 'index', 'items/[id]/index', 'items/[id]/edit', 'hidden' ], unimplemented: [ 'hidden' ] })
    await LockfileInternals.writeLockfile(join(dir, 'types.lock'), lockfile, typesPath)

    const types = await readFile(typesPath, 'utf8')
    expect(types).toContain('Route: `index` | `items/${string}` | `items/${string}/edit`')
    expect(types).not.toContain('hidden')
  })

  test('reads lockfiles with windows line endings', async () => {
    const path = join(dir, 'crlf.lock')
    const lockfile = createLockfile({ routes: [ 'index', 'items/[id]/edit' ], lut: [ 'constant-one' ] })
    await LockfileInternals.writeLockfile(path, lockfile)
    await writeFile(path, (await readFile(path, 'utf8')).replaceAll('\n', '\r\n'))

    const read = await LockfileInternals.readLockfile(path)
    expect(read).toMatchObject({
      version: 1,
      reg: { idCounter: 2, lutCounter: 1 },
      routes: lockfile.routes,
      lut: [ 'constant-one' ]
    })
  })

  test('ignores whitespace only lines', async () => {
    const path = join(dir, 'whitespace.lock')
    await writeFile(path, 'cordo lockfile version 1\n[routes]\n   \n\t\n000 index.ts\n')
    const read = await LockfileInternals.readLockfile(path)
    expect(read?.routes).toEqual([ { name: '000', path: 'index', filePath: 'index.ts' } ])
  })

  test('falls back to 0 for unparsable counters', async () => {
    const path = join(dir, 'nan.lock')
    await writeFile(path, 'cordo lockfile version 1\n[reg]\nidc abc\nlutc\n')
    const read = await LockfileInternals.readLockfile(path)
    expect(read?.reg).toMatchObject({ idCounter: 0, lutCounter: 0 })
  })

  test('keeps spaces in lut constants and route paths', async () => {
    const path = join(dir, 'spaces.lock')
    const lockfile = createLockfile({ routes: [ 'my folder/index' ], lut: [ 'hello world' ] })
    await LockfileInternals.writeLockfile(path, lockfile)

    const read = await LockfileInternals.readLockfile(path)
    expect(read?.lut).toEqual([ 'hello world' ])
    expect(read?.routes).toEqual(lockfile.routes)
  })

  test('writes one placeholder per route param', async () => {
    const typesPath = join(dir, 'types-multi.d.ts')
    const lockfile = createLockfile({ routes: [ 'users/[id]/posts/[post]' ] })
    await LockfileInternals.writeLockfile(join(dir, 'types-multi.lock'), lockfile, typesPath)

    expect(await readFile(typesPath, 'utf8')).toContain('Route: `users/${string}/posts/${string}`')
  })

  test('writes valid route types when there are no routes', async () => {
    const typesPath = join(dir, 'types-empty.d.ts')
    await LockfileInternals.writeLockfile(join(dir, 'types-empty.lock'), createLockfile({ routes: [] }), typesPath)

    expect(await readFile(typesPath, 'utf8')).toContain('Route: never')
  })
})
