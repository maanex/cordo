import { LibLogger } from '../lib/logger'
import type { CordoConfig } from './files/config'
import { CordoMagic } from './magic'


export namespace Hooks {

  export function callHook<
    Name extends keyof CordoConfig['hooks'],
    Value = Parameters<NonNullable<CordoConfig['hooks'][Name]>>[0],
    Context = Parameters<NonNullable<CordoConfig['hooks'][Name]>>[1]
  >(
    hookName: Name,
    value: Value,
    context?: Context,
    config?: NonNullable<CordoConfig>
  ): ReturnType<NonNullable<CordoConfig['hooks'][Name]>> {
    if (!config) {
      if (!CordoMagic.inContext())
        return value as any

      const contextConfig = CordoMagic.getConfig()
      if (!contextConfig) {
        LibLogger.warn(`Calling hook '${hookName}' failed, no config provided and no config found in context.`)
        return value as any
      }

      config = contextConfig
    }

    const hook = config.hooks[hookName]
    if (!hook)
      return value as any

    if (hookName === 'transformUserFacingText') {
      context = {
        ...(context || {}),
        interaction: CordoMagic.getInvoker()
      } as Context
    }

    // typescript can not connect the generic hook name to the matching hook signature
    const typedHook = hook as (value: Value, context: Context | undefined) => ReturnType<NonNullable<CordoConfig['hooks'][Name]>>
    return typedHook(value, context)
  }

  export function isDefined(name: keyof CordoConfig['hooks']) {
    return !!CordoMagic.getConfig()?.hooks?.[name]
  }

}
