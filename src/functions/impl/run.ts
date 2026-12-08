import type { DynamicTypes } from 'cordo'
import { FunctInternals, type CordoFunct } from '../funct'
import { RoutingResolve } from '../../core/routing/resolve'
import { type CordoInteraction } from '../../core'
import { RoutingRespond } from '../../core/routing/respond'
import { HandleErrors } from '../../errors/handle'
import { CordoGateway } from '../../core/gateway'
import { CordoMagic } from '../../core/magic'
import { LibLogger } from '../../lib/logger'


export const Flags = {
  Wait: 1 << 0,
  ContinueOnError: 1 << 1,
  PrivateErrorMessage: 1 << 2,
}

export type FlagOpts = {
  wait?: boolean
  continueOnError?: boolean
  privateErrorMessage?: boolean
}

export function parseFlags(opts: FlagOpts | undefined, defaultValue = 0) {
  let flags = defaultValue
  if (opts?.wait !== undefined)
    flags = (flags & ~Flags.Wait) | (opts.wait ? Flags.Wait : 0)
  if (opts?.continueOnError !== undefined)
    flags = (flags & ~Flags.ContinueOnError) | (opts.continueOnError ? Flags.ContinueOnError : 0)
  if (opts?.privateErrorMessage !== undefined)
    flags = (flags & ~Flags.PrivateErrorMessage) | (opts.privateErrorMessage ? Flags.PrivateErrorMessage : 0)
  return flags
}

/** run will execute code on the route provided.
 * if wait is false, the code will be executed in the background and the next action is taken or the interaction is ack'd
 * if wait is true, the next action will wait for this route to finish running. if this route throws an error the error will be shown and the next action will not be taken
 *
 * continueOnError is only relevant when wait is set to true
 * if continueOnError is true, the next action will be taken even if the run route throws an error. the error will be presented to the user, see privateErrorMessage
 * if continueOnError is false, following actions will not execute and the error is rendered over the current route
 *
 * privateErrorMessage is only relevant when wait is set to true
 * if privateErrorMessage is true, the error will be rendered as an emphemeral reply message, regardless of continueOnError
 * if privateErrorMessage is false, the error will be hidden completely if continueOnError is true and will override the current route if continueOnError is false
 *
 *                           | continueOnError true | continueOnError false
 * --------------------------|----------------------|----------------------------
 * privateErrorMessage true  | emphemeral reply     | emphemeral reply
 * privateErrorMessage false | no error message     | original message overridden
 *
 */
export function run(
  path: DynamicTypes['Route'] | `./${string}` | '.' | '..' | `../${string}` | CordoFunct<'run'>,
  opts?: FlagOpts
): CordoFunct<'run'> {
  const usePath = FunctInternals.isFunct(path)
    ? FunctInternals.readFunct(path).path
    : path

  const flags = parseFlags(opts, FunctInternals.readFunct(path as any)?.flags ?? CordoMagic.getConfig()?.functDefaultFlags?.runBits ?? 0)

  return FunctInternals.createFunct({
    type: 'run',
    path: usePath,
    flags
  })
}

export async function evalRun(path: string, flags: number, i: CordoInteraction): Promise<boolean> {
  const route = RoutingResolve.getRouteFromPath(path)
  const doWait = (flags & Flags.Wait) !== 0
  // the route this run was started from. read it now, later functs (e.g. a goto) change the cwd while a background run is still going
  const startedFrom = CordoMagic.getCwd()

  const routeResponse = RoutingRespond.callRoute(route.routeId, route.args, i, { disableRendering: true })

  if (!doWait) {
    // the following functs do not wait for this route, its errors are handled in the background
    routeResponse
      .catch(e => handleRunError(e, path, startedFrom, flags, i, true))
      .catch(err => LibLogger.error(`Unhandled error in run('${path}'): ${LibLogger.formatError(err)}`))
    return true
  }

  try {
    await routeResponse
    return true
  } catch (e) {
    return handleRunError(e, path, startedFrom, flags, i, false)
  }
}

/**
 * passes an error thrown by a run() route to the error boundaries. returns whether to continue with the following functs.
 * in the background (a run without wait) the boundaries can not render: like the run itself, its errors must not change the screen
 */
async function handleRunError(e: unknown, path: string, startedFrom: string, flags: number, i: CordoInteraction, inBackground: boolean): Promise<boolean> {
  if (!(e instanceof Error))
    throw e

  const continueOnError = (flags & Flags.ContinueOnError) !== 0
  const privateErrorMessage = (flags & Flags.PrivateErrorMessage) !== 0

  const opts: RoutingRespond.RouteOpts = inBackground
    ? { disableRendering: true }
    : privateErrorMessage
      ? { asReply: true, isPrivate: true }
      : continueOnError
        ? { disableRendering: true }
        : {}
  if (!inBackground && privateErrorMessage && continueOnError)
    CordoGateway.respondTo(i, null) // we'll ack this so that any rendering done further down does not spill into the new error message

  // the error boundaries see the route the run was started from, with that route's params
  const currentRoute = RoutingResolve.getRouteFromPath(startedFrom)
  const parsedRoute = RoutingResolve.getRouteFromId(currentRoute.routeId)
  if (parsedRoute) {
    const request = RoutingRespond.buildRouteRequest(parsedRoute, currentRoute.args, i, opts)
    if (request) {
      await HandleErrors.thrownOnRoute(e, request, startedFrom)
      return continueOnError
    }
  }

  HandleErrors.handleUnroutableError(e, {
    funct: 'run',
    path,
    flags,
    interaction: i
  })

  return continueOnError
}
