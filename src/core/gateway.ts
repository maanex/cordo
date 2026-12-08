import { ApplicationCommandOptionType, ComponentType, InteractionResponseType, InteractionType, type APIApplicationCommand, type APIApplicationCommandInteractionDataOption, type APIInteraction } from 'discord-api-types/v10'
import { FunctCompiler } from '../functions/compiler'
import { FunctInternals } from '../functions/funct'
import { MissingContextError } from '../errors/builtin/missing-context'
import { LibLogger } from '../lib/logger'
import { HandleErrors } from '../errors/handle'
import { InteractionInternals, type CordoInteraction } from './interaction'
import { CordoMagic } from './magic'
import type { LockfileInternals } from './files/lockfile'
import type { ParsedCordoConfig } from './files/config'
import { Hooks } from './hooks'
import { RoutingResolve } from './routing/resolve'
import { RoutingRespond } from './routing/respond'


export type HttpMethod = 'get' | 'GET' | 'post' | 'POST' | 'put' | 'PUT' | 'patch' | 'PATCH' | 'delete' | 'DELETE'

export type CordoApiResponse<T = any> = {
  status: number
  statusText: string
  ok: boolean
  headers: Headers
  data: T
  raw: Response
}


export namespace CordoGateway {

  /**
   * list of components that cannot have arbitrary user data in the response's value/values fields and thus can be safely parsed and evaluated
   * IMPORTANT: never parse value/values of components not in this list as this would allow arbitrary code execution
   */
  const executeAllowedComponentTypes = [
    ComponentType.RadioGroup,
    ComponentType.Checkbox,
    ComponentType.CheckboxGroup,
    ComponentType.StringSelect
  ]

  type TriggerOpts = {
    interaction: CordoInteraction | APIInteraction,
    httpCallback?: (payload: any) => any
    lockfile: LockfileInternals.ParsedLockfile
    config: ParsedCordoConfig
  }

  /** never rejects: errors that no error boundary or hook took care of are logged here */
  export async function triggerInteraction(opts: TriggerOpts) {
    // this is the last place to catch errors, callers (plugins, djs gateway events)
    // do not wait for this promise and would otherwise get an unhandled rejection
    try {
      await processInteraction(opts)
    } catch (err) {
      opts.config.logger.error(`Unhandled error while handling interaction ${opts.interaction?.id}: ${LibLogger.formatError(err)}`)
    }
  }


  async function processInteraction(opts: TriggerOpts) {
    const rawInteraction = await Hooks.callHook('onRawInteraction', opts.interaction, undefined, opts.config)
    if (!rawInteraction) return

    if (rawInteraction.type === InteractionType.Ping)
      return handlePing(rawInteraction, opts.httpCallback)

    const interaction = InteractionInternals.upgrade(rawInteraction)
    const internals = InteractionInternals.get(interaction)

    if (opts.httpCallback) internals.httpCallback = opts.httpCallback

    await CordoMagic.Internals.runWithCtx(() => handleInteraction(interaction), {
      invoker: interaction,
      lockfile: opts.lockfile,
      config: opts.config,
      cwd: '',
      idCounter: 0
    })

    // routes may render without awaiting it, the interaction is only handled once those responses went out
    while (internals.pendingResponses.size)
      await Promise.all(internals.pendingResponses)
  }

  function handlePing(_i: CordoInteraction | APIInteraction, httpCallback?: (payload: any) => any) {
    httpCallback?.({ type: InteractionResponseType.Pong })
  }

  async function apiRequest<T = any>(method: HttpMethod | string, endpoint: string, body?: Record<string, any>): Promise<CordoApiResponse<T>> {
    const config = CordoMagic.getConfig()
    if (!config)
      throw new MissingContextError('Could not make API request, no config found in context.')

    const url = /^https?:\/\//i.test(endpoint)
      ? endpoint
      : `${config.upstream.baseUrl.replace(/\/+$/, '')}/${endpoint.replace(/^\/+/, '')}`

    const upperMethod = method.toUpperCase()
    const hasBody = body != null && ![ 'GET', 'HEAD' ].includes(upperMethod)

    const headers = new Headers()
    if (config.client.token)
      headers.set('Authorization', `Bot ${config.client.token}`)
    if (hasBody)
      headers.set('Content-Type', 'application/json')

    try {
      const rawRes = await fetch(url, {
        method: upperMethod,
        headers,
        body: hasBody ? JSON.stringify(body) : undefined
      })

      let data: any = null
      const contentType = rawRes.headers.get('content-type')
      if (contentType?.includes('application/json')) {
        try {
          data = await rawRes.json()
        } catch {}
      } else {
        try {
          data = await rawRes.text() || null
        } catch {}
      }

      const res: CordoApiResponse<T> = {
        status: rawRes.status,
        statusText: rawRes.statusText,
        ok: rawRes.ok,
        headers: rawRes.headers,
        data,
        raw: rawRes
      }
      return Hooks.callHook('onAfterRespond', res)
    } catch (err) {
      return Hooks.callHook('onNetworkError', err)
    }
  }

  /**
   * if the payload is null the interaction will be defered if not done already.
   * never rejects, as most callers do not wait for the response: errors are logged and resolve to null
   */
  export function respondTo(i: CordoInteraction, payload: Record<string, any> | null, opts: { ephemeral?: boolean } = {}): Promise<unknown> {
    const pending = InteractionInternals.get(i).pendingResponses
    const response = sendResponse(i, payload, opts)
      .catch((err) => {
        LibLogger.error(`Could not respond to interaction ${i.id}: ${LibLogger.formatError(err)}`)
        return null
      })
      .finally(() => pending.delete(response))
    pending.add(response)
    return response
  }

  async function sendResponse(i: CordoInteraction, payload: Record<string, any> | null, opts: { ephemeral?: boolean }) {
    payload = await Hooks.callHook('onBeforeRespond', payload, { interaction: i })

    // if not specifically set, check if it's triggered by a command and if so -> is that command private?
    if (opts?.ephemeral === undefined) {
      const commandPrivate = InteractionInternals.get(i).commandEntrypoint?.private
      opts.ephemeral = typeof commandPrivate === 'function' ? commandPrivate(i) : Boolean(commandPrivate)
    }

    const internals = InteractionInternals.get(i)
    if (internals.httpCallback && !internals.answered) {
      internals.answered = true

      if (payload)
        return internals.httpCallback(payload)

      if (i.type === InteractionType.ApplicationCommand)
        return internals.httpCallback({ type: InteractionResponseType.DeferredChannelMessageWithSource, data: { flags: opts?.ephemeral ? 1 << 6 : 0 } })

      if (i.type === InteractionType.MessageComponent)
        return internals.httpCallback({ type: InteractionResponseType.DeferredMessageUpdate })

      return null
    }

    if (!internals.answered) {
      internals.answered = true

      if (payload)
        return apiRequest('post', `/interactions/${i.id}/${i.token}/callback`, payload)

      if (i.type === InteractionType.ApplicationCommand)
        return apiRequest('post', `/interactions/${i.id}/${i.token}/callback`, { type: InteractionResponseType.DeferredChannelMessageWithSource, data: { flags: opts?.ephemeral ? 1 << 6 : 0 } })

      if (i.type === InteractionType.MessageComponent)
        return apiRequest('post', `/interactions/${i.id}/${i.token}/callback`, { type: InteractionResponseType.DeferredMessageUpdate })
    }

    if (!payload)
      return null

    const { type, data } = payload
    if (!type || !data)
      return null

    const config = CordoMagic.getConfig()
    if (!config)
      throw new MissingContextError('Could not respond to interaction, no config found in context.')
    if (!config.client.id) {
      LibLogger.warn('No client id provided in config. Cannot respond to interactions.')
      return null
    }

    if (type === InteractionResponseType.ChannelMessageWithSource)
      return apiRequest('post', `/webhooks/${config.client.id}/${i.token}`, data)

    if (type === InteractionResponseType.UpdateMessage)
      return apiRequest('patch', `/webhooks/${config.client.id}/${i.token}/messages/@original`, data)

    return null
  }

  //

  async function handleInteraction(i: CordoInteraction) {
    i = await Hooks.callHook('onBeforeHandle', i)
    if (!i) return

    const config = CordoMagic.getConfig()
    if (!config)
      throw new MissingContextError('Could not handle interaction, no config found in context.')
    const deferAfter = config.upstream.autoDeferMs
    const deferTimer = deferAfter
      ? setTimeout(() => {
        if (!InteractionInternals.get(i).answered)
          respondTo(i, null)
      }, deferAfter)
      : null

    try {
      if (i.type === InteractionType.ApplicationCommand)
        return await handleCommandInteraction(i)
      else if (i.type === InteractionType.MessageComponent)
        return await handleComponentInteraction(i)
      else if (i.type === InteractionType.ModalSubmit)
        return await handleModalInteraction(i)
      else if (i.type === InteractionType.ApplicationCommandAutocomplete)
        return await handleAutocompleteInteraction(i)
    } finally {
      // once handling is done nothing is left to defer for. a route that finished without answering will not answer anymore
      if (deferTimer)
        clearTimeout(deferTimer)
    }
  }

  async function handleCommandInteraction(i: CordoInteraction & { type: InteractionType.ApplicationCommand }) {
    const res = RoutingResolve.getRouteForCommandObject(i.data)
    if (!res)
      return
    CordoMagic.setCwd(res.path)
    if (res.route.routeFilePath && CordoMagic.getLockfile()?.$runtime.registeredCommands.has(res.route.routeFilePath))
      InteractionInternals.get(i).commandEntrypoint = CordoMagic.getLockfile()!.$runtime.registeredCommands.get(res.route.routeFilePath)!

    try {
      await RoutingRespond.callRoute(res.route.routeId, res.route.args, i)
    } catch (e) {
      if (!(e instanceof Error))
        throw e

      // same handling as a failing goto: pass the error to the error boundaries of the command's route
      const parsedRoute = RoutingResolve.getRouteFromId(res.route.routeId)
      if (parsedRoute) {
        const routeOpts: RoutingRespond.RouteOpts = InteractionInternals.get(i).answered
          ? {}
          : { asReply: true, isPrivate: true }
        const request = RoutingRespond.buildRouteRequest(parsedRoute, res.route.args, i, routeOpts)
        if (request) {
          // search from the command's route, a goto in the command may have changed the cwd before the error
          await HandleErrors.thrownOnRoute(e, request, res.path)
          return
        }
      }

      HandleErrors.handleUnroutableError(e, {
        funct: 'command',
        path: res.path,
        flags: 0,
        interaction: i
      })
    }
  }

  async function handleComponentInteraction(i: CordoInteraction & { type: InteractionType.MessageComponent }) {
    if (i.data.component_type === ComponentType.StringSelect) {
      const success = await parseAndEvokeComponentWithValues(i.data, i)
      if (!success)
        return
    }

    const id = i.data.custom_id
    const parsedCustomId = FunctCompiler.parseCustomId(id)

    if (parsedCustomId.cwd)
      CordoMagic.setCwd(parsedCustomId.cwd)

    if (!parsedCustomId.functs.length && !InteractionInternals.get(i).answered)
      await respondTo(i, null)

    for (const action of parsedCustomId.functs) {
      const success = await FunctInternals.evalFunct(action, i)
      if (!success)
        return
    }
  }

  async function handleModalInteraction(i: CordoInteraction & { type: InteractionType.ModalSubmit }) {
    const values = new Map<string, string | number | boolean | string[]>()
    for (const component of i.data.components) {
      const success = await parseAndEvokeModalLeafComponents(component, i, values)
      if (!success)
        return
    }
    InteractionInternals.get(i).modalValues = values
    // also on the raw interaction, where earlier versions put them
    Object.assign(i.data, { values })

    const id = i.data.custom_id
    const parsedCustomId = FunctCompiler.parseCustomId(id)

    if (parsedCustomId.cwd)
      CordoMagic.setCwd(parsedCustomId.cwd)

    if (!parsedCustomId.functs.length && !InteractionInternals.get(i).answered)
      await respondTo(i, null)

    for (const action of parsedCustomId.functs) {
      const success = await FunctInternals.evalFunct(action, i)
      if (!success)
        return
    }
  }

  async function handleAutocompleteInteraction(i: CordoInteraction & { type: InteractionType.ApplicationCommandAutocomplete }) {
    const res = RoutingResolve.getRouteForCommandObject(i.data)
    if (!res)
      return

    const command = CordoMagic.getLockfile()?.$runtime.registeredCommands.get(res.route.routeFilePath ?? res.path)
    if (!command)
      return

    const commandAutocompletes = CordoMagic.getLockfile()?.$runtime.registeredCommandAutocompletes.get(command)
    if (!commandAutocompletes)
      return

    const focusedOption = findFocusedOption(i.data.options)
    if (!focusedOption)
      return

    const handler = commandAutocompletes.get(focusedOption.name)
    const result = await handler?.(focusedOption.value, i)
    return respondTo(i, {
      type: InteractionResponseType.ApplicationCommandAutocompleteResult,
      data: {
        choices: result?.map(r => ({
          name: typeof r.name === 'string' ? r.name : r.name[i.locale] ?? r.name['en-US'] ?? Object.values(r.name)[0],
          value: r.value
        })) ?? []
      }
    })
  }

  /** the option the user is typing in. options of a subcommand are nested inside the subcommand (group) option */
  function findFocusedOption(options: APIApplicationCommandInteractionDataOption<InteractionType.ApplicationCommandAutocomplete>[] | undefined): { name: string, value: string | number } | null {
    for (const option of options ?? []) {
      if (option.type === ApplicationCommandOptionType.Subcommand || option.type === ApplicationCommandOptionType.SubcommandGroup) {
        const nested = findFocusedOption(option.options)
        if (nested)
          return nested
      } else if ('focused' in option && option.focused) {
        return { name: option.name, value: option.value }
      }
    }

    return null
  }

  //

  async function parseAndEvokeModalLeafComponents(c: any, i: CordoInteraction, collectedFormItems: Map<string, string | number | boolean | string[]>): Promise<boolean> {
    if (c.type === ComponentType.ActionRow) {
      for (const item of c.components) {
        const success = await parseAndEvokeModalLeafComponents(item, i, collectedFormItems)
        if (!success)
          return false
      }
      return true
    }

    if (c.type === ComponentType.Label) {
      const success = await parseAndEvokeModalLeafComponents(c.component, i, collectedFormItems)
      return success
    }

    const parsedCustomId = FunctCompiler.parseCustomId(c.custom_id)
    if (!parsedCustomId.functs.length && !parsedCustomId.values.length)
      return true

    const formRef = parsedCustomId.values[0]

    //
    if ('values' in c && c.values.length > 0 && typeof c.values[0] === 'string') {
      if (executeAllowedComponentTypes.includes(c.type)) {
        const success = await parseAndEvokeComponentWithValues(c, i)
        if (!success)
          return false
      }

      if (formRef)
        collectedFormItems.set(formRef, c.values)
    } else if ('value' in c && typeof c.value === 'string') {
      if (executeAllowedComponentTypes.includes(c.type)) {
        const success = await parseAndEvokeComponentWithValue(c, i)
        if (!success)
          return false
      }

      if (formRef)
        collectedFormItems.set(formRef, c.value)
    } else if ('value' in c && (typeof c.value === 'number' || typeof c.value === 'boolean')) {
      // e.g. color pickers and checkboxes. numbers and booleans can not hold functs, so they are only collected
      if (formRef)
        collectedFormItems.set(formRef, c.value)
    }

    return true
  }

  async function parseAndEvokeComponentWithValues(
    data: ({ type: number } | { component_type: number }) & { values: string[] },
    i: CordoInteraction
  ): Promise<boolean> {
    if (!executeAllowedComponentTypes.includes('type' in data ? data.type : data.component_type)) // just to be sure
      return true

    const options = data.values.map(v => FunctCompiler.parseCustomId(v))
    data.values = options.flatMap(o => o.values)

    for (const option of options) {
      if (option.cwd)
        CordoMagic.setCwd(option.cwd)
      for (const action of option.functs) {
        const success = await FunctInternals.evalFunct(action, i)
        if (!success)
          return false
      }
    }

    return true
  }

  async function parseAndEvokeComponentWithValue(
    data: ({ type: number } | { component_type: number }) & { value: string },
    i: CordoInteraction
  ): Promise<boolean> {
    if (!executeAllowedComponentTypes.includes('type' in data ? data.type : data.component_type)) // just to be sure
      return true

    const option = FunctCompiler.parseCustomId(data.value)
    data.value = option.values[0]

    if (option.cwd)
      CordoMagic.setCwd(option.cwd)
    for (const action of option.functs) {
      const success = await FunctInternals.evalFunct(action, i)
      if (!success)
        return false
    }

    return true
  }

  export function upsertCommand(command: APIApplicationCommand, guild?: string) {
    const config = CordoMagic.getConfig()
    if (!config?.client.id)
      throw new MissingContextError('Could not upsert command, no client id found in config context.')
    if (!config?.client.token)
      throw new MissingContextError('Could not upsert command, no bot token found in config context (client.token).')

    const endpoint = guild ? `/applications/${config.client.id}/guilds/${guild}/commands` : `/applications/${config.client.id}/commands`
    return apiRequest('post', endpoint, command)
  }

  export function bulkUpsertCommands(commands: APIApplicationCommand[], guild?: string) {
    const config = CordoMagic.getConfig()
    if (!config?.client.id)
      throw new MissingContextError('Could not bulk upsert commands, no client id found in config context.')
    if (!config?.client.token)
      throw new MissingContextError('Could not bulk upsert commands, no bot token found in config context (client.token).')

    const endpoint = guild ? `/applications/${config.client.id}/guilds/${guild}/commands` : `/applications/${config.client.id}/commands`
    return apiRequest('put', endpoint, commands)
  }

}
