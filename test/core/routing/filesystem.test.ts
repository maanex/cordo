import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test'
import { RoutingFilesystem } from '../../../src/core/routing/filesystem'
import { createConfig, createLockfile } from '../../helpers'


const src = resolve(import.meta.dir, '../../../src')
const routeFile = `import { defineCordoRoute } from '${src}/core/files/route'\nexport default defineCordoRoute([])\n`
const boundaryFile = `import { defineCordoErrorBoundary } from '${src}/core/files/error-boundary'\nexport default defineCordoErrorBoundary(() => {})\n`
const commandFile = (opts = '') => `import { defineCordoCommand } from '${src}/core/files/command'\nimport { defineCordoRoute } from '${src}/core/files/route'\nexport default defineCordoCommand({ type: 'chat', route: defineCordoRoute([]) ${opts} })\n`

let root: string
const config = createConfig()

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'cordo-routes-'))
  const files: Record<string, string> = {
    'index.ts': routeFile,
    'shop/index.ts': routeFile,
    'shop/[item]/buy.mts': routeFile,
    'shop/error.ts': boundaryFile,
    'error.ts': boundaryFile,
    'command/help.ts': commandFile(),
    'command/search.ts': commandFile(', options: [ { name: \'q\', description: \'q\', type: \'string\', choices: () => [] } ]'),
    'command/find.ts': commandFile(', options: [ { name: { default: \'term\', de: \'begriff\' }, description: \'d\', type: \'string\', choices: () => [] } ]'),
    'notes.md': '# not a route',
    'helper.ts': 'export const x = 1\n',
  }
  for (const [ path, content ] of Object.entries(files)) {
    await mkdir(dirname(join(root, path)), { recursive: true })
    await writeFile(join(root, path), content)
  }
})
afterAll(() => rm(root, { recursive: true, force: true }))

describe('readFsTree', () => {
  test('finds routes, error boundaries and commands in nested folders', async () => {
    const tree = await RoutingFilesystem.readFsTree(root, config)
    const paths = (list: Array<{ path: string[] }>) => list.map(e => e.path.join('/')).sort()

    expect(paths(tree.routes)).toEqual([ 'command/find.ts', 'command/help.ts', 'command/search.ts', 'index.ts', 'shop/[item]/buy.mts', 'shop/index.ts' ])
    expect(paths(tree.errorBounds)).toEqual([ 'error.ts', 'shop/error.ts' ])
    expect(paths(tree.commands)).toEqual([ 'command/find.ts', 'command/help.ts', 'command/search.ts' ])
  })

  test('warns about commands outside the command folder', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'cordo-misplaced-'))
    await writeFile(join(dir, 'misplaced.ts'), commandFile())
    const warn = spyOn(console, 'warn').mockImplementation(() => {})
    await RoutingFilesystem.readFsTree(dir, config)
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
    await rm(dir, { recursive: true, force: true })
  })

  test('stops at the max depth', async () => {
    const tree = await RoutingFilesystem.readFsTree(root, config, 1)
    expect(tree.routes.map(r => r.path.join('/')).sort()).toEqual([ 'index.ts' ])
  })
})

describe('readFsTreeAndSyncLockfile', () => {
  test('registers new routes with fresh ids', async () => {
    const lockfile = createLockfile()
    const routes = await RoutingFilesystem.readFsTreeAndSyncLockfile(root, lockfile, config)

    expect(routes.map(r => r.path).sort()).toEqual([ 'command/find', 'command/help', 'command/search', 'index', 'shop/[item]/buy', 'shop/index' ])
    expect(new Set(routes.map(r => r.name)).size).toBe(6)
    expect(lockfile.routes).toHaveLength(6)
    expect(lockfile.reg.idCounter).toBe(6)
    for (const route of routes)
      expect(lockfile.$runtime.routeImpls.get(route.name!)).toBe(route)
  })

  test('keeps the ids of routes already in the lockfile', async () => {
    const lockfile = createLockfile()
    lockfile.routes.push({ name: 'old', path: 'shop/index', filePath: 'shop/index.ts' })
    const routes = await RoutingFilesystem.readFsTreeAndSyncLockfile(root, lockfile, config)

    expect(routes.find(r => r.path === 'shop/index')!.name).toBe('old')
    expect(lockfile.routes.filter(r => r.filePath === 'shop/index.ts')).toHaveLength(1)
  })

  test('error boundaries apply to the folder they are in', async () => {
    const lockfile = createLockfile()
    await RoutingFilesystem.readFsTreeAndSyncLockfile(root, lockfile, config)
    expect(lockfile.$runtime.errorBoundaries.map(b => b.path).sort()).toEqual([ '', 'shop' ])
  })

  test('registers commands and their autocomplete handlers', async () => {
    const lockfile = createLockfile()
    await RoutingFilesystem.readFsTreeAndSyncLockfile(root, lockfile, config)

    expect([ ...lockfile.$runtime.registeredCommands.keys() ].sort()).toEqual([ 'command/find.ts', 'command/help.ts', 'command/search.ts' ])
    const search = lockfile.$runtime.registeredCommands.get('command/search.ts')!
    const help = lockfile.$runtime.registeredCommands.get('command/help.ts')!
    expect([ ...lockfile.$runtime.registeredCommandAutocompletes.get(search)!.keys() ]).toEqual([ 'q' ])
    expect(lockfile.$runtime.registeredCommandAutocompletes.has(help)).toBe(false)
  })

  test('registers autocomplete handlers of localized options by their default name', async () => {
    const lockfile = createLockfile()
    await RoutingFilesystem.readFsTreeAndSyncLockfile(root, lockfile, config)

    const find = lockfile.$runtime.registeredCommands.get('command/find.ts')!
    expect([ ...lockfile.$runtime.registeredCommandAutocompletes.get(find)!.keys() ]).toEqual([ 'term' ])
  })
})
