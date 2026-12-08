import { Cordo } from '../core'
import { LibLogger } from '../lib/logger'


/** discord expects the initial response to an interaction within this time */
const InitialResponseWindowMs = 3000

/**
 * runs the interaction and resolves with the payload to send as the http response.
 * resolves with null if the interaction was handled without an answer, or if nothing answered within discord's window,
 * so the request does not stay open forever. rejects if cordo is not mounted
 */
export function triggerAndAwaitHttpResponse(body: any, timeoutMs = InitialResponseWindowMs): Promise<any | null> {
  const { promise, resolve } = Promise.withResolvers<any | null>()
  let settled = false
  const settle = (payload: any | null) => {
    if (settled) return
    settled = true
    clearTimeout(timeout)
    resolve(payload)
  }

  const timeout = setTimeout(() => {
    if (settled) return
    LibLogger.warn(`Interaction ${body?.id} was not answered within ${timeoutMs}ms, Discord will show it as failed. Answer sooner or set upstream.autoDeferMs in your config.`)
    settle(null)
  }, timeoutMs)

  try {
    // triggerInteraction never rejects, errors are logged inside. once it is done nothing will answer anymore
    Cordo.triggerInteraction(body, { httpCallback: settle })
      // it only rejects if logging itself failed, there is nothing left to report then
      .catch(() => {})
      .then(() => settle(null))
  } catch (err) {
    // thrown synchronously if cordo is not mounted, passed on as a rejection like any other failure
    clearTimeout(timeout)
    return Promise.reject(err)
  }

  return promise
}
