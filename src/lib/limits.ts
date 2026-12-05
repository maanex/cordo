import type { CordoConfig } from '../core/files/config'
import { CordoMagic } from '../core/magic'
import { LibLogger } from './logger'


export type CordoWarning = CordoConfig['omitWarnings'][number]

/** Helpers to keep rendered components within Discord's limits, warning whenever Cordo has to change something */
export namespace LibLimits {

  export function warn(key: CordoWarning, message: string) {
    if (CordoMagic.getConfig()?.omitWarnings.includes(key))
      return
    LibLogger.warn(`[cordo:${key}] ${message}`)
  }

  /** cuts text that is longer than max */
  export function text<T extends string | undefined | null>(value: T, max: number, where: string): T {
    if (typeof value !== 'string' || value.length <= max)
      return value
    warn('truncatedText', `${where} is ${value.length} characters long, Discord allows ${max}. Cordo cut it off.`)
    return value.slice(0, max) as T
  }

  /** cuts lists that are longer than max */
  export function list<T>(value: T[], max: number, where: string): T[] {
    if (value.length <= max)
      return value
    warn('truncatedList', `${where} has ${value.length} entries, Discord allows ${max}. Cordo left out the rest.`)
    return value.slice(0, max)
  }

  /** clamps a number into [min, max]. Undefined stays undefined */
  export function clamp(value: number | undefined, min: number, max: number, where: string): number | undefined {
    if (value === undefined)
      return undefined
    const clamped = Math.min(Math.max(value, min), max)
    if (clamped !== value)
      warn('clampedValue', `${where} is ${value}, Discord allows ${min} to ${max}. Cordo changed it to ${clamped}.`)
    return clamped
  }

  /** warns about urls longer than max but keeps them, a cut off url would be broken */
  export function url<T extends string | undefined | null>(value: T, max: number, where: string): T {
    if (typeof value === 'string' && value.length > max)
      warn('longUrl', `${where} is ${value.length} characters long, Discord allows ${max}. Discord will reject this message.`)
    return value
  }

  /**
   * Brings min_values, max_values and required of selects, checkbox groups and file uploads into a state Discord accepts:
   * - both within their limits
   * - min not above max: if max was not set it is raised to min, otherwise min is lowered to max
   * - (modals only) min 0 requires required to be false: if required was not set it becomes false, otherwise min becomes 1
   */
  export function selectionRange(opts: {
    where: string
    min: number | undefined
    /** 'all' means as many as the limit allows */
    max: number | 'all' | undefined
    /** the highest value allowed for min and max, e.g. the option count */
    limit: number
    /** what discord uses for max when it is omitted */
    defaultMax: number
    required: boolean | undefined
    /** the rule about required only applies in modals */
    inModal: boolean
  }) {
    const limit = Math.max(opts.limit, 1)
    let max = (opts.max === 'all')
      ? limit
      : clamp(opts.max, 1, limit, `max_values of ${opts.where}`)
    let min = clamp(opts.min, 0, limit, `min_values of ${opts.where}`)
    let required = opts.required

    const effectiveMax = max ?? Math.min(opts.defaultMax, limit)
    if (min !== undefined && min > effectiveMax) {
      if (opts.max === undefined) {
        max = min
      } else {
        warn('clampedValue', `min_values of ${opts.where} is ${min} but max_values is ${effectiveMax}. Cordo lowered min_values to ${effectiveMax}.`)
        min = effectiveMax
      }
    }

    if (opts.inModal && min === 0) {
      if (required === undefined) {
        required = false
      } else if (required) {
        warn('clampedValue', `min_values of ${opts.where} is 0 but it is required. Cordo raised min_values to 1.`)
        min = 1
      }
    }

    return { min, max, required }
  }

}
