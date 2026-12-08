import { randomBytes } from 'node:crypto'
import { LockfileInternals } from '../core/files/lockfile'
import { CordoMagic } from '../core/magic'
import { RoutingResolve } from '../core/routing/resolve'
import { LibIds } from '../lib/ids'
import { LibUtils } from '../lib/utils'
import { LibLimits } from '../lib/limits'
import { MaxLengthConstants } from '../lib/constants'
import { LibLogger } from '../lib/logger'
import { FunctInternals, type CordoFunct } from './funct'


export namespace FunctCompiler {

  /** the current version of custom ids. pick another non base64 character if you make breaking changes */
  const FunctVersion = '$'
  /** customids starting with this will be ignored silently */
  export const NoopIndicator = '!'
  /** the following argument should be treated as is */
  const PlainArgumentIndicator = '/'
  /** the following argument should be infered from the lookup table */
  const LutArgumentIndicator = '\\'
  /** the following argument has the same value as an earlier argument */
  const ReferenceArgumentIndicator = '|'
  /**
   * argument indicators are written as `\/`, `\|` and `\\` inside a plain argument.
   * lut ids only consist of base64 characters, so a lut indicator followed by an indicator can only be an escape
   */
  const EscapedCharacters = [ PlainArgumentIndicator, LutArgumentIndicator, ReferenceArgumentIndicator ]
  /** placeholder route id for when the route could not be resolved */
  export const InvalidRoutePlaceholderId = '#'.repeat(LockfileInternals.Const.idLength)

  //

  export function toCustomId(funct: CordoFunct | Array<CordoFunct | null>): string {
    const list = (Array.isArray(funct) ? funct : [ funct ]).filter(Boolean) as CordoFunct[]

    if (CordoMagic.getConfig()?.headless) {
      if (list.length > 0)
        LibLimits.warn('headlessCustomIdGeneration', 'You are rendering a component with functs assigned while in headless mode. Your functs will not register.')
      return NoopIndicator + '_headless_' + randomBytes(6).toString('hex')
    }

    const idc = CordoMagic.requestNewId(true)
    if (list.length === 0)
      return NoopIndicator + idc

    /** arguments including argument type prefix */
    const argus: string[] = []
    /** commands, i.e. route ids */
    const command: string[] = []
    /** flags, i.e. encoded functs + funct flags */
    const flags: number[] = []
    /** arguments from value() functs, to be appended last */
    const extraValues: string[] = []

    // encode cwd
    if (CordoMagic.getCwd()) {
      const { routeId, args } = RoutingResolve.getRouteFromPath(CordoMagic.getCwd())
      command.push(routeId)
      argus.push(...args)
    } else {
      command.push(InvalidRoutePlaceholderId)
    }

    // encode functs
    for (const fun of list) {
      const arg = FunctInternals.readFunct(fun)
      const typeId = FunctInternals.Types.indexOf(arg.type)

      if (arg.type === 'goto' || arg.type === 'run') {
        const { routeId, args } = RoutingResolve.getRouteFromPath(arg.path)
        command.push(routeId)
        argus.push(...args)
        flags.push(arg.flags << 2 | typeId)
      } else if (arg.type === 'value') {
        extraValues.push(arg.path)
      }
    }

    // encode arguments
    const lut = CordoMagic.getLockfile()?.lut
    if (!lut)
      LibLogger.warn('toCustomId called without a lockfile.')
      // throw new MissingContextError('toCustomId failed, no lockfile found in context.')

    let argusStr = ''
    let counter = -1
    for (const arg of LibUtils.iterate(argus, extraValues)) {
      counter++

      // check if this argument has already been added so we can just refernce it
      const firstArrayPos = argus.indexOf(arg)
      if (firstArrayPos >= 0 && firstArrayPos < counter) {
        argusStr += ReferenceArgumentIndicator + LibIds.stringify(firstArrayPos, 1)
        continue
      }

      // check if this argument is part of the lut
      const lutIndex = lut?.indexOf(arg) ?? -1
      if (lutIndex >= 0) {
        argusStr += LutArgumentIndicator + LibIds.stringify(lutIndex, LockfileInternals.Const.idLength)
        continue
      }

      argusStr += PlainArgumentIndicator + escapePlainArgument(arg)
    }

    // build final id
    const flagsStr = flags.map(f => LibIds.stringify(f, 1)).join('')
    const out = `${flagsStr}${FunctVersion}${command.join('')}${argusStr}${idc}`
    if (out.length > MaxLengthConstants.CUSTOM_ID) {
      // a cut off id would route to the wrong place, so we render a component that does nothing instead
      LibLimits.warn('invalidCustomId', `A generated custom_id is ${out.length} characters long, Discord allows ${MaxLengthConstants.CUSTOM_ID}. Use shorter route params or values (or register long constants). The component will do nothing when used.`)
      return NoopIndicator + idc
    }
    return out
  }

  function escapePlainArgument(arg: string) {
    let out = ''
    for (const char of arg)
      out += EscapedCharacters.includes(char) ? LutArgumentIndicator + char : char
    return out
  }

  /** checks a custom_id set through overrideCustomId: cuts it to 100 characters and replaces empty ones with a noop id */
  export function checkCustomIdOverride(customId: string): string {
    if (!customId) {
      LibLimits.warn('invalidCustomId', 'An overridden custom_id is empty, Discord requires at least 1 character. The component will do nothing when used.')
      return toCustomId([])
    }
    if (customId.length > MaxLengthConstants.CUSTOM_ID) {
      LibLimits.warn('invalidCustomId', `An overridden custom_id is ${customId.length} characters long, Discord allows ${MaxLengthConstants.CUSTOM_ID}. Cordo cut it off.`)
      return customId.slice(0, MaxLengthConstants.CUSTOM_ID)
    }
    return customId
  }

  function parseArg(arg: string, parsedArguments: string[]) {
    if (arg[0] === PlainArgumentIndicator)
      return arg.slice(1)

    if (arg[0] === LutArgumentIndicator)
      return CordoMagic.getLockfile()?.lut[LibIds.parse(arg.slice(1))] ?? ''

    if (arg[0] === ReferenceArgumentIndicator)
      return parsedArguments[LibIds.parseSingle(arg[1])] ?? ''

    return ''
  }

  type ParsedCustomId = {
    functs: CordoFunct[]
    values: string[]
    cwd: string | null
  }

  export function parseCustomId(id: string): ParsedCustomId {
    if (!id || id.startsWith(NoopIndicator) || !id.includes(FunctVersion)) {
      return {
        functs: [],
        values: [],
        cwd: null
      }
    }

    const headerBoundary = id.indexOf(FunctVersion)
    const header: Array<{ flags: number, type: FunctInternals.Types }> = []
    const routesRaw: string[] = []
    const argsRaw: string[] = []

    for (let i = 0; i < id.length - 1; i++) {
      if (i === headerBoundary)
        continue

      if (i < headerBoundary) {
        // if i is smaller than the header boundary, we're still parsing the header
        const flags = LibIds.parseSingle(id[i]) >> 2
        const type = FunctInternals.Types[LibIds.parseSingle(id[i]) & 0b11]
        header.push({ flags, type })
      } else if (i < headerBoundary + 1 + (header.length + 1) * LockfileInternals.Const.idLength) {
        // if i is after header boundary but before the first argument, we're currently parsing the route ids
        routesRaw.push(id.slice(i, i + LockfileInternals.Const.idLength))
        i += LockfileInternals.Const.idLength - 1
      } else if (id[i] === LutArgumentIndicator && EscapedCharacters.includes(id[i + 1]) && argsRaw.length) {
        // an escaped indicator, part of the current plain argument
        argsRaw[argsRaw.length - 1] += id[i + 1]
        i++
      } else if (id[i] === PlainArgumentIndicator) {
        // we found a plain argument indicator, we'll start a new plain argument
        argsRaw.push(PlainArgumentIndicator)
      } else if (id[i] === LutArgumentIndicator) {
        // we found a lut argument indicator, we'll start a new lut argument
        argsRaw.push(LutArgumentIndicator)
      } else if (id[i] === ReferenceArgumentIndicator) {
        // we found a reference argument indicator, we'll start a new reference argument
        argsRaw.push(ReferenceArgumentIndicator)
      } else {
        // normal character in an argument, we'll add to the latest argument in the list
        argsRaw[argsRaw.length-1] = argsRaw[argsRaw.length-1] + id[i]
      }
    }

    const parsedArguments: string[] = []
    const readNextRoute = () => {
      const routeId = routesRaw.shift()!
      const route = RoutingResolve.getRouteFromId(routeId)!
      if (!route)
        return null

      const path = []
      for (const part of route.path.split('/')) {
        if (!part.startsWith('[') || !part.endsWith(']')) {
          path.push(part)
          continue
        }

        const argRaw = argsRaw.shift()!
        if (!argRaw)
          return path.join('/')

        const parsed = parseArg(argRaw, parsedArguments)
        path.push(parsed)
        parsedArguments.push(parsed)
      }

      return path.join('/')
    }

    const out: ParsedCustomId = {
      functs: [],
      values: [],
      cwd: null
    }

    const cwdRoute = readNextRoute()

    out.cwd = cwdRoute

    for (const fun of header) {
      const path = readNextRoute()
      if (!path)
        break

      out.functs.push(FunctInternals.createFunct({
        flags: fun.flags,
        type: fun.type,
        path
      }))
    }

    for (const remainingArg of argsRaw) {
      const parsed = parseArg(remainingArg, parsedArguments)
      parsedArguments.push(parsed)
      out.values.push(parsed)
    }

    return out
  }

}
