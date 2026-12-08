import { ApplicationCommandOptionType, ApplicationCommandType, InteractionContextType, InteractionResponseType, InteractionType, MessageFlags, type APIApplicationCommandInteractionData, type APIUser } from 'discord-api-types/v10'
import { disableAllComponents } from '../../components'
import { ComponentType, renderComponent, renderComponentList, type CordoComponent } from '../../components/component'
import type { RouteInternals, RouteRequest, RouteRequestBase, RouteRequestFromCommand, RouteRequestLocation, RouteRequestSource, RouteResponse } from '../files/route'
import { InteractionInternals, type CordoInteraction } from '../interaction'
import { CordoMagic } from '../magic'
import { CordoGateway } from '../gateway'
import { FunctInternals } from '../../functions/funct'
import { goto, run } from '../../functions'
import { isModifier, readModifier } from '../../components/modifier'
import { ComponentLimits } from '../../components/limits'
import { RoutingResolve } from './resolve'


export namespace RoutingRespond {

  export type RouteOpts = {
    asReply?: boolean
    isPrivate?: boolean
    disableComponents?: boolean
    /** this is set to true for `run` tasks, they cannot change the screen */
    disableRendering?: boolean
  }

  const noOp = <T extends any> (response?: T) => (() => (response ?? {}) as T)

  //

  export function renderRouteResponse(response: RouteResponse, i: CordoInteraction, opts: RouteOpts = {}) {
    for (const item of response) {
      if (isModifier(item))
        readModifier(item).hooks?.beforeRouteResponse?.(response, i, opts)
    }

    if (opts.disableComponents)
      response.push(disableAllComponents())

    if (opts.isPrivate === undefined) {
      const commandPrivate = InteractionInternals.get(i).commandEntrypoint?.private
      opts.isPrivate = typeof commandPrivate === 'function' ? commandPrivate(i) : Boolean(commandPrivate)
    }

    let type: InteractionResponseType = InteractionResponseType.Pong
    if (i.type === InteractionType.ApplicationCommand) {
      type = (InteractionInternals.get(i).answered && !opts.asReply)
        ? InteractionResponseType.UpdateMessage
        : InteractionResponseType.ChannelMessageWithSource
    } else if (i.type === InteractionType.MessageComponent) {
      type = opts.asReply
        ? InteractionResponseType.ChannelMessageWithSource
        : InteractionResponseType.UpdateMessage
    } else if (i.type === InteractionType.ModalSubmit) {
      type = InteractionResponseType.ChannelMessageWithSource
    }

    CordoMagic.resetIdCounter()
    return {
      type,
      data: {
        components: ComponentLimits.enforceMessageLimits(renderComponentList(response, null, [], {})),
        flags: (1 << 15) | (opts.isPrivate ? MessageFlags.Ephemeral : 0)
      }
    }
  }

  export function renderModal(modal: CordoComponent<'Modal'>) {
    CordoMagic.resetIdCounter()
    const rendered = renderComponent(modal, null)

    if (!rendered || rendered.type !== ComponentType.Modal)
      return null

    return {
      type: InteractionResponseType.Modal,
      data: {
        custom_id: rendered.custom_id,
        title: rendered.title,
        components: ComponentLimits.enforceModalLimits(rendered.components),
      }
    }
  }

  function parseCommandOptions(options: any) {
    if (!options)
      return {}

    if (options.length === 1) {
      if (options[0].type === ApplicationCommandOptionType.Subcommand || options[0].type === ApplicationCommandOptionType.SubcommandGroup)
        return parseCommandOptions(options[0].options)
    }

    return (options as Record<string, any>[]).reduce((out, opt) => ({ [opt.name]: opt.value, ...out }), {})
  }

  /** where the interaction happened. null for contexts cordo does not know */
  function buildRequestLocation(interaction: CordoInteraction & { type: Exclude<InteractionType, InteractionType.Ping> }): RouteRequestLocation | null {
    const userData: APIUser | undefined = interaction.member?.user ?? interaction.user
    if (!userData)
      return null

    const user = {
      id: userData.id,
      locale: interaction.user?.locale ?? interaction.locale,
      data: userData
    }

    if (interaction.context === InteractionContextType.Guild) {
      // discord always sends these two for interactions in a guild
      if (!interaction.guild_id || !interaction.member)
        return null

      return {
        location: 'guild',
        guild: {
          id: interaction.guild_id,
          data: interaction.guild,
          locale: interaction.guild_locale ?? interaction.guild?.locale ?? interaction.locale
        },
        channel: {
          id: interaction.channel?.id ?? interaction.channel_id!,
          data: interaction.channel
        },
        user: { ...user, member: interaction.member }
      }
    }

    const location = (interaction.context === InteractionContextType.BotDM)
      ? 'direct'
      : (interaction.context === InteractionContextType.PrivateChannel)
        ? 'group'
        : null
    if (!location)
      return null

    return {
      location,
      guild: null,
      channel: null,
      user: { ...user, member: null }
    }
  }

  function buildCommandDetails(data: APIApplicationCommandInteractionData): RouteRequestFromCommand['command'] {
    const base = {
      name: data.name,
      id: data.id,
      options: parseCommandOptions('options' in data ? data.options : undefined)
    }

    if (data.type === ApplicationCommandType.ChatInput)
      return { ...base, type: 'chat', target: null }
    if (data.type === ApplicationCommandType.Message)
      return { ...base, type: 'message', target: { id: data.target_id, data: data.resolved.messages[data.target_id] } }
    if (data.type === ApplicationCommandType.User)
      return { ...base, type: 'user', target: { id: data.target_id, data: data.resolved.users[data.target_id] } }
    return { ...base, type: 'other', target: null }
  }

  /** what triggered the interaction. null for interactions routes are not called for */
  function buildRequestSource(interaction: CordoInteraction): RouteRequestSource | null {
    if (interaction.type === InteractionType.ApplicationCommand)
      return { source: 'command', command: buildCommandDetails(interaction.data), selected: null }

    if (interaction.type === InteractionType.ModalSubmit)
      return { source: 'modal', command: null, selected: InteractionInternals.get(interaction).modalValues ?? new Map() }

    if (interaction.type !== InteractionType.MessageComponent)
      return null

    const data = interaction.data
    if (data.component_type === ComponentType.Button)
      return { source: 'button', command: null, selected: null }
    if ((data.component_type as number) === ComponentType.MenuActionItem)
      return { source: 'menu', command: null, selected: null }
    if (data.component_type === ComponentType.StringSelect)
      return { source: 'select', command: null, selected: data.values }
    return null
  }

  export function buildRouteRequest(
    route: RouteInternals.ParsedRoute,
    args: string[],
    interaction: CordoInteraction,
    opts: RouteOpts = {}
  ): RouteRequest | null {
    if (interaction.type === InteractionType.Ping)
      return null

    const params = route.path
      .split('/')
      .filter(p => /^\[\w+\]$/.test(p))
      .map(p => p.slice(1, -1))
      .reduce((obj, name, idx) => ({ [name]: args[idx], ...obj }), {} as Record<string, string>)

    const location = buildRequestLocation(interaction)
    if (!location)
      return null

    const source = buildRequestSource(interaction)
    if (!source)
      return null

    const base: RouteRequestBase = {
      params,
      routePath: route.path.replace(/(\/|^)index$/, '') || '/',
      currentPath: CordoMagic.getCwd().replace(/(\/|^)index$/, '') || '/',
      rawInteraction: interaction,
      rawEntitlements: interaction.entitlements,

      installContext: {
        isGuildInstalled: Boolean(interaction.authorizing_integration_owners[0]),
        isUserInstalled: Boolean(interaction.authorizing_integration_owners[1])
      },

      locals: {
        get: <T = any>(key: string) => interaction.locals[key] as T,
        set: (key: string, value: any) => void (interaction.locals[key] = value),
        delete: (key: string) => void (delete interaction.locals[key]),
        has: (key: string) => key in interaction.locals
      },

      ack: opts.disableRendering ? noOp() : () => {
        CordoGateway.respondTo(interaction, null)
      },
      render: opts.disableRendering ? noOp() : (...response) => {
        const rendered = renderRouteResponse(response, interaction, opts)
        CordoGateway.respondTo(interaction, rendered)
      },
      prompt: opts.disableRendering ? noOp() : (modal) => {
        const rendered = renderModal(modal)
        CordoGateway.respondTo(interaction, rendered)
      },
      goto: opts.disableRendering
        ? noOp(Promise.resolve(null))
        : (...args) => FunctInternals.evalFunct(goto(...args), interaction),
      run: opts.disableRendering
        ? noOp(Promise.resolve(null))
        : (...args) => FunctInternals.evalFunct(run(...args), interaction)
    }

    return { ...base, ...location, ...source }
  }

  export async function callRoute(
    routeName: string,
    args: string[],
    i: CordoInteraction,
    opts: RouteOpts = {}
  ) {
    const route = RoutingResolve.getRouteFromId(routeName)
    if (!route) return

    const input = buildRouteRequest(route, args, i, opts)
    if (!input) return

    const built = await route.impl.handler(input)
    if (!built || typeof built === 'boolean') return

    const rendered = renderRouteResponse(built, i, opts)
    await CordoGateway.respondTo(i, rendered)
  }

}
