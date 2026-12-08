import { describe, expect, test } from 'bun:test'
import { RoutingResolve } from '../../../src/core/routing/resolve'
import { FunctCompiler } from '../../../src/functions/compiler'
import { MissingContextError } from '../../../src/errors'
import { createConfig, createLockfile, inContext, routeId } from '../../helpers'


const lockfile = createLockfile({
  routes: [
    'index',
    'settings/index',
    'settings/theme',
    'items/[id]/index',
    'items/[id]/edit',
    'items/new',
    'draft/[id]',
    'draft/new',
    'command/help',
    'command/admin/ban',
    'command/report-user',
  ],
  unimplemented: [ 'draft/new' ]
})

const resolve = (path: string, cwd = '') => inContext(() => RoutingResolve.getRouteFromPath(path), { lockfile, cwd })
const resolvedPath = (path: string, cwd = '') => lockfile.routes.find(r => r.name === resolve(path, cwd).routeId)?.path


describe('getRouteFromPath', () => {
  test('exact matches', () => {
    expect(resolvedPath('settings/theme')).toBe('settings/theme')
  })

  test('folders resolve to their index', () => {
    expect(resolvedPath('settings')).toBe('settings/index')
    expect(resolvedPath('')).toBe('index')
  })

  test('params are captured', () => {
    expect(resolve('items/42/edit')).toMatchObject({ routeId: routeId(lockfile, 'items/[id]/edit'), args: [ '42' ] })
    expect(resolve('items/42')).toMatchObject({ routeId: routeId(lockfile, 'items/[id]/index'), args: [ '42' ] })
  })

  test('static segments win over params', () => {
    expect(resolve('items/new')).toMatchObject({ routeId: routeId(lockfile, 'items/new'), args: [] })
  })

  test('routes without implementation lose against implemented ones', () => {
    expect(resolvedPath('draft/new')).toBe('draft/[id]')
  })

  test('relative paths', () => {
    expect(resolvedPath('./theme', 'settings')).toBe('settings/theme')
    expect(resolvedPath('./theme', 'settings/index')).toBe('settings/theme')
    expect(resolvedPath('.', 'settings/index')).toBe('settings/index')
    expect(resolvedPath('..', 'settings/theme')).toBe('settings/index')
    expect(resolvedPath('./edit', 'items/5')).toBe('items/[id]/edit')
    // index routes act as their folder, so '..' from items/5/index is items
    expect(resolvedPath('../new', 'items/5/index')).toBe('items/new')
  })

  test('unknown routes resolve to the placeholder id', () => {
    expect(resolve('does/not/exist')).toEqual({ routeId: FunctCompiler.InvalidRoutePlaceholderId, args: [] })
    expect(resolve('settings/theme/too/deep')).toEqual({ routeId: FunctCompiler.InvalidRoutePlaceholderId, args: [] })
  })

  test('climbing above the root is invalid', () => {
    expect(resolve('../../..', 'settings')).toEqual({ routeId: FunctCompiler.InvalidRoutePlaceholderId, args: [] })
  })

  test('returns the route file path', () => {
    expect(resolve('items/1/edit').routeFilePath).toBe('items/[id]/edit.ts')
  })

  test('throws without lockfile', () => {
    expect(() => inContext(() => RoutingResolve.getRouteFromPath('a'), { lockfile: null })).toThrow(MissingContextError)
  })

  test('route params are taken as written, without placeholders', () => {
    const invoker = { data: { values: [ 'first/second' ] } } as any
    const args = inContext(() => RoutingResolve.getRouteFromPath('items/$@/edit'), { lockfile, invoker }).args
    expect(args).toEqual([ '$@' ])
  })
})

describe('getAbsolutePath', () => {
  const absolute = (path: string, cwd = '') => inContext(() => RoutingResolve.getAbsolutePath(path), { lockfile, cwd })

  test('fills in route params', () => {
    expect(absolute('items/7/edit')).toBe('items/7/edit')
  })

  test('resolves relative paths against the cwd', () => {
    expect(absolute('./edit', 'items/7')).toBe('items/7/edit')
    expect(absolute('..', 'items/7/edit')).toBe('items/7/index')
  })

  test('returns null when no route matches', () => {
    expect(absolute('does/not/exist')).toBeNull()
  })
})

describe('getRouteForCommand', () => {
  const forCommand = (name: string, type: 'slash' | 'message' | 'user', config = createConfig()) => inContext(() => RoutingResolve.getRouteForCommand(name, type), { lockfile, config })

  test('slash subcommands become subfolders', () => {
    expect(forCommand('admin ban', 'slash')).toMatchObject({ path: 'command/admin/ban', route: { routeId: routeId(lockfile, 'command/admin/ban') } })
  })

  test('message and user commands are sanitized into a file name', () => {
    expect(forCommand('Report User!', 'user').path).toBe('command/report-user')
  })

  test('respects the command route prefix', () => {
    expect(forCommand('help', 'slash', createConfig({ defaults: { commandRoutePrefix: 'cmd' } })).path).toBe('cmd/help')
  })

  test('transformCommandName hook decides the file name', () => {
    const config = createConfig({ hooks: { transformCommandName: (name: string) => name.split(' ')[0] } })
    expect(forCommand('help me', 'slash', config).path).toBe('command/help')
  })
})

describe('getRouteFromId', () => {
  test('finds implemented routes only', () => {
    expect(inContext(() => RoutingResolve.getRouteFromId(routeId(lockfile, 'settings/theme')), { lockfile })?.path).toBe('settings/theme')
    expect(inContext(() => RoutingResolve.getRouteFromId(routeId(lockfile, 'draft/new')), { lockfile })).toBeUndefined()
  })
})
