import { CordoMagic } from '../core/magic'


/**
 * The logger cordo writes to. Any object with these four methods works, which includes console, consola, winston, pino, bunyan, log4js and loglevel.
 * Cordo always passes a single, already formatted string, as some loggers (e.g. pino) treat extra arguments as format values.
 */
export type CordoLogger = {
  debug(message: string): void
  info(message: string): void
  warn(message: string): void
  error(message: string): void
}

export namespace LibLogger {

  /** the configured logger, or console if cordo is not mounted yet */
  export function get(): CordoLogger {
    return CordoMagic.getConfig()?.logger ?? console
  }

  // always call through the logger object, loggers like winston and pino need `this`
  export const debug = (message: string) => get().debug(message)
  export const info = (message: string) => get().info(message)
  export const warn = (message: string) => get().warn(message)
  export const error = (message: string) => get().error(message)

  /** an error as one string for the log, with its stack if it has one */
  export function formatError(err: unknown) {
    if (!(err instanceof Error))
      return String(err)
    // the stack already starts with "name: message"
    return err.stack ?? `${err.name}: ${err.message}`
  }

}
