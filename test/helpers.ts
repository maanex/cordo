import defu from 'defu'
import type { PartialDeep } from 'type-fest'
import { CordoMagic } from '../src/core/magic'
import { LockfileInternals } from '../src/core/files/lockfile'
import { defineCordoRoute, type RouteInternals } from '../src/core/files/route'
import type { CordoConfig, ParsedCordoConfig } from '../src/core/files/config'
import type { CordoInteraction } from '../src/core/interaction'
import type { ErrorBoundaryInternals } from '../src/core/files/error-boundary'
import { LibIds } from '../src/lib/ids'
import { renderComponent } from '../src/components/component'


export const noopRoute = defineCordoRoute([])

export function createConfig(overrides: PartialDeep<CordoConfig> = {}): ParsedCordoConfig {
  const base: ParsedCordoConfig = {
    headless: false,
    paths: { root: '.', routes: './routes', lockfile: './cordo.lock', types: null },
    defaults: { commandRoutePrefix: 'command' },
    client: { id: '', publicKey: '', token: '' },
    upstream: { baseUrl: 'https://discord.com/api/v10', autoDeferMs: 0 },
    hooks: {
      onRawInteraction: null,
      onBeforeHandle: null,
      onBeforeRespond: null,
      onAfterRespond: null,
      onNetworkError: null,
      transformCommandName: null,
      transformUserFacingText: null,
      captureUnroutableErrors: null,
      captureUnhandledErrors: null
    },
    functDefaultFlags: {
      goto: { asReply: false, private: false, disableComponents: false },
      run: { wait: false, continueOnError: false, privateErrorMessage: false },
      gotoBits: 0,
      runBits: 0
    },
    logger: console,
    omitWarnings: [ 'placeholderTextAppearance', 'customIdOverride', 'headlessCustomIdGeneration' ]
  }
  return defu(overrides, base) as ParsedCordoConfig
}

/**
 * Builds a lockfile holding the given routes. Paths are given like in a routes folder, without extension, e.g. 'nested/[id]/index'.
 * Every route is implemented unless listed in `unimplemented`.
 */
export function createLockfile(opts: {
  routes?: string[]
  unimplemented?: string[]
  lut?: string[]
  errorBoundaries?: ErrorBoundaryInternals.ParsedBoundary[]
} = {}): LockfileInternals.ParsedLockfile {
  const lockfile: LockfileInternals.ParsedLockfile = {
    version: 1,
    reg: { idCounter: 0, lutCounter: opts.lut?.length ?? 0 },
    routes: [],
    lut: [ ...(opts.lut ?? []) ],
    $runtime: {
      routeImpls: new Map(),
      errorBoundaries: opts.errorBoundaries ?? [],
      registeredCommands: new Map(),
      registeredCommandAutocompletes: new WeakMap()
    }
  }

  for (const path of opts.routes ?? []) {
    const name = LibIds.stringify(lockfile.reg.idCounter++, LockfileInternals.Const.idLength)
    const route: RouteInternals.ParsedRoute = { name, path, filePath: `${path}.ts`, impl: noopRoute }
    lockfile.routes.push({ name, path, filePath: route.filePath })
    if (!opts.unimplemented?.includes(path))
      lockfile.$runtime.routeImpls.set(name, route)
  }

  return lockfile
}

/** runs fn inside a cordo context and returns its result */
export function inContext<T>(fn: () => T, ctx: {
  cwd?: string
  lockfile?: LockfileInternals.ParsedLockfile | null
  config?: ParsedCordoConfig | null
  invoker?: CordoInteraction | null
} = {}): T {
  let result: T
  CordoMagic.Internals.runWithCtx(() => {
    result = fn()
  }, {
    cwd: ctx.cwd ?? '',
    lockfile: ctx.lockfile === undefined ? createLockfile() : ctx.lockfile,
    config: ctx.config === undefined ? createConfig() : ctx.config,
    invoker: ctx.invoker ?? null,
    idCounter: 0
  })
  return result!
}

/** the name a route got in a lockfile made by createLockfile */
export function routeId(lockfile: LockfileInternals.ParsedLockfile, path: string) {
  return lockfile.routes.find(r => r.path === path)!.name!
}

/** runs fn and returns the keys of all cordo warnings it printed, e.g. 'truncatedText' */
export function collectWarnings<T>(fn: () => T): { result: T, warnings: string[] } {
  const previous = console.warn
  const warnings: string[] = []
  console.warn = (message: any) => {
    warnings.push(String(message).match(/^\[cordo:(\w+)\]/)?.[1] ?? String(message))
  }
  try {
    return { result: fn(), warnings }
  } finally {
    console.warn = previous
  }
}

/** renders a single component inside a context, collecting warnings */
export function renderWithWarnings(component: any, ctx: Parameters<typeof inContext>[1] = {}) {
  return collectWarnings((): any => inContext(() => renderComponent(component, null), ctx)!)
}
