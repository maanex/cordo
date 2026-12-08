import { generateKeyPairSync, sign as cryptoSign } from 'node:crypto'
import defu from 'defu'
import { ApplicationCommandType, InteractionContextType, InteractionType, type APIInteraction } from 'discord-api-types/v10'
import type { PartialDeep } from 'type-fest'
import { CordoMagic } from '../src/core/magic'
import { LockfileInternals } from '../src/core/files/lockfile'
import { defineCordoRoute, type RouteInternals, type RouteRequest } from '../src/core/files/route'
import type { CordoConfig, ParsedCordoConfig } from '../src/core/files/config'
import type { CordoInteraction } from '../src/core/interaction'
import { defineCordoErrorBoundary, type CordoErrorHandler, type ErrorBoundaryInternals } from '../src/core/files/error-boundary'
import type { CordoLogger } from '../src/lib/logger'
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

/** a minimal chat input command interaction, as discord sends it */
export function createCommandInteraction(name: string, overrides: Record<string, any> = {}): APIInteraction {
  return {
    id: 'interaction-id',
    application_id: 'app-id',
    token: 'interaction-token',
    version: 1,
    type: InteractionType.ApplicationCommand,
    context: InteractionContextType.Guild,
    guild_id: 'guild-id',
    channel_id: 'channel-id',
    locale: 'en-US',
    authorizing_integration_owners: {},
    entitlements: [],
    app_permissions: '0',
    attachment_size_limit: 0,
    member: { user: { id: 'user-id', username: 'user' } },
    data: { id: 'command-id', name, type: ApplicationCommandType.ChatInput },
    ...overrides
  } as unknown as APIInteraction
}

/** a logger that keeps everything it is given, for assertions */
export function createRecordingLogger() {
  const logs = { debug: [] as string[], info: [] as string[], warn: [] as string[], error: [] as string[] }
  const logger: CordoLogger = {
    debug: m => void logs.debug.push(m),
    info: m => void logs.info.push(m),
    warn: m => void logs.warn.push(m),
    error: m => void logs.error.push(m)
  }
  return { logger, logs }
}

/**
 * builds a lockfile with the given route handlers, e.g. { 'command/ping': () => [] }, and error boundaries by folder.
 * returns everything CordoGateway.triggerInteraction needs
 */
export function createApp(opts: {
  routes: Record<string, (req: RouteRequest) => any>
  errorBoundaries?: Record<string, CordoErrorHandler>
  config?: PartialDeep<CordoConfig>
}) {
  const { logger, logs } = createRecordingLogger()
  const config = createConfig(opts.config)
  config.logger = logger
  const lockfile = createLockfile({
    routes: Object.keys(opts.routes),
    errorBoundaries: Object.entries(opts.errorBoundaries ?? {}).map(([ path, handler ]) => ({
      path,
      filePath: `${path}/error.ts`,
      impl: defineCordoErrorBoundary(handler)
    }))
  })
  for (const [ path, handler ] of Object.entries(opts.routes))
    lockfile.$runtime.routeImpls.get(routeId(lockfile, path))!.impl = defineCordoRoute(handler)

  return { config, lockfile, logs }
}

/** mounts an app made by createApp globally, like Cordo.mount does. returns a function that unmounts it again */
export function mountGlobally(app: ReturnType<typeof createApp>) {
  CordoMagic.globalConfig = app.config
  CordoMagic.globalLockfile = app.lockfile
  return () => {
    CordoMagic.globalConfig = null
    CordoMagic.globalLockfile = null
  }
}

/** collects unhandled promise rejections while the returned list is in use. call stop() when done */
export function watchUnhandledRejections() {
  const rejections: unknown[] = []
  const listener = (reason: unknown) => void rejections.push(reason)
  process.on('unhandledRejection', listener)
  return { rejections, stop: () => void process.off('unhandledRejection', listener) }
}

/** an ed25519 key pair like discord uses to sign interaction requests */
export function createRequestSigner() {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519')
  // the raw key is the last 32 bytes of the spki encoding
  const publicKeyHex = publicKey.export({ format: 'der', type: 'spki' }).subarray(-32).toString('hex')
  const sign = (body: string, timestamp = String(Math.floor(Date.now() / 1000))) => ({
    'x-signature-ed25519': cryptoSign(null, Buffer.from(timestamp + body), privateKey).toString('hex'),
    'x-signature-timestamp': timestamp
  })
  return { publicKeyHex, sign }
}
