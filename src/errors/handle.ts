import { CordoMagic } from '../core/magic'
import { RoutingResolve } from '../core/routing/resolve'
import type { CordoErrorHandler } from '../core/files/error-boundary'
import type { CordoInteraction, RouteRequest } from '../core'
import { Hooks } from '../core/hooks'
import { InteractionInternals } from '../core/interaction'
import { LibLogger } from '../lib/logger'
import { CordoError } from './cordo-error'


export namespace HandleErrors {

  /**
   * errors that went through the error handling of this interaction without being handled and were rethrown.
   * a nested goto/run lets these bubble up through the outer route, which must not run the boundaries a second time.
   * kept per interaction, the same error object may be thrown again in a later interaction
   */
  function escapedErrorsOf(interaction: CordoInteraction | undefined) {
    return interaction ? InteractionInternals.get(interaction)?.escapedErrors : undefined
  }

  function escape(error: Error, interaction: CordoInteraction | undefined): never {
    escapedErrorsOf(interaction)?.add(error)
    throw error
  }

  function findApplicableBoundaries(startingPath: string) {
    const errorBounds = CordoMagic.getLockfile()?.$runtime.errorBoundaries
    if (!errorBounds)
      return []

    const routeFilePath = RoutingResolve.getRouteFromPath(startingPath).routeFilePath!

    const options = errorBounds.map(b => ({
      impl: b.impl,
      segments: b.path.split('/').filter(Boolean),
      specificity: 0
    }))

    const matchSegments = routeFilePath.split('/').filter(Boolean)

    for (let i = 0; i < matchSegments.length; i++) {
      const segment = matchSegments[i]

      for (const opt of options) {
        if (opt.specificity === -1)
          continue
        else if (opt.segments.length <= i)
          continue
        else if (opt.segments[i] === segment)
          opt.specificity++
        else
          opt.specificity = -1
      }
    }

    return options
      .filter(o => o.specificity !== -1)
      .sort((a, b) => b.specificity - a.specificity)
  }

  function useDefaultHandler(error: Error, interaction: CordoInteraction | undefined, request?: RouteRequest) {
    if (Hooks.isDefined('captureUnhandledErrors')) {
      try {
        Hooks.callHook('captureUnhandledErrors', error, { request })
        return
      } catch {}
    }

    if (error instanceof CordoError)
      LibLogger.error(`No error handler found for ${error.name}: ${error.message}\n${error.stack ?? ''}`)
    else
      escape(error, interaction)
  }

  async function handleErrorStack(initialError: Error, handlers: CordoErrorHandler[], request: RouteRequest) {
    const handler = handlers[0]
    if (!handler)
      return useDefaultHandler(initialError, request.rawInteraction, request)

    try {
      await handler(initialError, request)
    } catch (error) {
      if (error instanceof Error)
        await handleErrorStack(error, handlers.slice(1), request)
    }
  }

  /** startingPath is the route the error happened in, boundaries are searched from there upwards */
  export async function thrownOnRoute(error: Error, request: RouteRequest, startingPath = CordoMagic.getCwd()) {
    if (escapedErrorsOf(request.rawInteraction)?.has(error))
      throw error

    const boundaries = findApplicableBoundaries(startingPath)
    await handleErrorStack(error, boundaries.map(b => b.impl.handler), request)
  }

  export function handleUnroutableError(
    error: Error,
    invoker: {
      funct: 'goto' | 'run' | 'command',
      path: string,
      flags: number,
      interaction: CordoInteraction
    }
  ) {
    if (escapedErrorsOf(invoker.interaction)?.has(error))
      throw error

    if (Hooks.isDefined('captureUnroutableErrors')) {
      try {
        Hooks.callHook('captureUnroutableErrors', error, { invoker })
        return
      } catch {}
    }

    return useDefaultHandler(error, invoker.interaction)
  }

}
