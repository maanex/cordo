import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test'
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

const resolve = (path: string, cwd = '') => inContext(() => RoutingResolve.getRouteFromPath(path, false), { lockfile, cwd })
const resolvedPath = (path: string, cwd = '') => lockfile.routes.find(r => r.name === resolve(path, cwd).routeId)?.path

let logSpy: ReturnType<typeof spyOn>
beforeEach(() => { logSpy = spyOn(console, 'log').mockImplementation(() => {}) })
afterEach(() => logSpy.mockRestore())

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
    expect(() => inContext(() => RoutingResolve.getRouteFromPath('a', false), { lockfile: null })).toThrow(MissingContextError)
  })

  test('throws when runtime variables are requested without an interaction', () => {
    expect(() => inContext(() => RoutingResolve.getRouteFromPath('a', true), { lockfile })).toThrow(MissingContextError)
  })

  test('substitutes runtime variables from the selected value', () => {
    const invoker = { data: { values: [ 'first/second' ] } } as any
    const run = (path: string) => inContext(() => RoutingResolve.getRouteFromPath(path, true), { lockfile, invoker }).args
    expect(run('items/$@/edit')).toEqual([ 'first/second' ])
    expect(run('items/$1/edit')).toEqual([ 'second' ])
    expect(run('items/$5/edit')).toEqual([ '' ])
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
