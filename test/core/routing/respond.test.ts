import { describe, expect, mock, test } from 'bun:test'
import { ApplicationCommandOptionType, ApplicationCommandType, ComponentType, InteractionContextType, InteractionResponseType, InteractionType, MessageFlags, type APIUser } from 'discord-api-types/v10'
import { RoutingRespond } from '../../../src/core/routing/respond'
import { InteractionInternals, type CordoInteraction } from '../../../src/core/interaction'
import type { RouteRequest } from '../../../src/core'
import { createCommandInteraction, createLockfile, inContext } from '../../helpers'


const lockfile = createLockfile({ routes: [ 'shop/[item]/buy', 'command/ping' ] })
const route = (path: string) => lockfile.$runtime.routeImpls.get(lockfile.routes.find(r => r.path === path)!.name!)!

const user = { id: 'user-id', username: 'user' } as APIUser

function interaction(overrides: Record<string, any> = {}): CordoInteraction {
  return InteractionInternals.upgrade(createCommandInteraction('ping', overrides))
}

const inDm = {
  context: InteractionContextType.BotDM,
  guild_id: undefined,
  member: undefined,
  user
}

function component(componentType: ComponentType, extra: Record<string, any> = {}) {
  return {
    type: InteractionType.MessageComponent,
    data: { custom_id: 'x', component_type: componentType, ...extra }
  }
}

function build(i: CordoInteraction, path = 'command/ping', args: string[] = [], opts: RoutingRespond.RouteOpts = {}): RouteRequest | null {
  return inContext(() => RoutingRespond.buildRouteRequest(route(path), args, i, opts), { lockfile, cwd: path })
}

describe('buildRouteRequest', () => {
  test('a command in a guild', () => {
    const req = build(interaction({
      guild_locale: 'de',
      channel: { id: 'channel-id', type: 0 },
      data: {
        id: 'command-id',
        name: 'ping',
        type: ApplicationCommandType.ChatInput,
        options: [ { name: 'count', type: ApplicationCommandOptionType.Integer, value: 3 } ]
      }
    }))!

    expect(req.location).toBe('guild')
    if (req.location !== 'guild') return
    expect(req.guild).toMatchObject({ id: 'guild-id', locale: 'de' })
    expect(req.channel).toMatchObject({ id: 'channel-id', data: { id: 'channel-id' } })
    expect(req.user).toMatchObject({ id: 'user-id', locale: 'en-US', member: { user } })

    expect(req.source).toBe('command')
    expect(req.command).toEqual({ name: 'ping', id: 'command-id', options: { count: 3 }, type: 'chat', target: null })
    expect(req.selected).toBeNull()
    expect(req.routePath).toBe('command/ping')
  })

  test('falls back to the channel id and user locale when discord leaves out the details', () => {
    const req = build(interaction())!
    if (req.location !== 'guild') throw new Error('expected guild')
    expect(req.channel).toEqual({ id: 'channel-id', data: undefined })
    expect(req.guild).toEqual({ id: 'guild-id', data: undefined, locale: 'en-US' })
  })

  test('options of a subcommand are read from inside the subcommand', () => {
    const req = build(interaction({
      data: {
        id: 'command-id',
        name: 'shop',
        type: ApplicationCommandType.ChatInput,
        options: [ {
          name: 'buy',
          type: ApplicationCommandOptionType.Subcommand,
          options: [ { name: 'item', type: ApplicationCommandOptionType.String, value: 'apple' } ]
        } ]
      }
    }))!
    expect(req.command?.options).toEqual({ item: 'apple' })
  })

  test('a command in a dm', () => {
    const req = build(interaction(inDm))!
    expect(req.location).toBe('direct')
    expect(req.guild).toBeNull()
    expect(req.channel).toBeNull()
    expect(req.user).toEqual({ id: 'user-id', locale: 'en-US', data: user, member: null })
  })

  test('a command in a group dm', () => {
    expect(build(interaction({ ...inDm, context: InteractionContextType.PrivateChannel }))!.location).toBe('group')
  })

  test('a message command targets the resolved message', () => {
    const message = { id: 'message-id', content: 'hi' }
    const req = build(interaction({
      data: { id: 'command-id', name: 'quote', type: ApplicationCommandType.Message, target_id: 'message-id', resolved: { messages: { 'message-id': message } } }
    }))!
    expect(req.command).toMatchObject({ type: 'message', options: {}, target: { id: 'message-id', data: message } })
  })

  test('a user command targets the resolved user', () => {
    const target = { id: 'target-id', username: 'target' }
    const req = build(interaction({
      data: { id: 'command-id', name: 'profile', type: ApplicationCommandType.User, target_id: 'target-id', resolved: { users: { 'target-id': target } } }
    }))!
    expect(req.command).toMatchObject({ type: 'user', target: { id: 'target-id', data: target } })
  })

  test('a button', () => {
    const req = build(interaction(component(ComponentType.Button)))!
    expect(req).toMatchObject({ source: 'button', command: null, selected: null })
  })

  test('a string select passes on the selected values', () => {
    const req = build(interaction(component(ComponentType.StringSelect, { values: [ 'a', 'b' ] })))!
    expect(req).toMatchObject({ source: 'select', command: null, selected: [ 'a', 'b' ] })
  })

  test('a modal passes on the collected field values', () => {
    const i = interaction({ type: InteractionType.ModalSubmit, data: { custom_id: 'x', components: [] } })
    const values = new Map<string, string | number>([[ 'name', 'apple' ], [ 'color', 0xff0000 ]])
    InteractionInternals.get(i).modalValues = values
    const req = build(i)!
    expect(req).toMatchObject({ source: 'modal', command: null })
    expect(req.selected).toBe(values)
  })

  test('route params are filled from the args', () => {
    const req = build(interaction(component(ComponentType.Button)), 'shop/[item]/buy', [ 'apple' ])!
    expect(req.params).toEqual({ item: 'apple' })
    expect(req.routePath).toBe('shop/[item]/buy')
  })

  test('returns null for interactions routes are not called for', () => {
    expect(build(interaction({ context: undefined }))).toBeNull()
    expect(build(interaction({ ...inDm, user: undefined }))).toBeNull()
    expect(build(interaction({ member: undefined }))).toBeNull()
    expect(build(interaction(component(ComponentType.UserSelect)))).toBeNull()
    expect(build(interaction({ type: InteractionType.ApplicationCommandAutocomplete }))).toBeNull()
  })

  test('locals are shared with the interaction', () => {
    const i = interaction()
    const req = build(i)!
    req.locals.set('a', 1)
    expect(req.locals.get('a')).toBe(1)
    expect(req.locals.has('a')).toBe(true)
    expect(i.locals.a).toBe(1)
    req.locals.delete('a')
    expect(req.locals.has('a')).toBe(false)
  })

  test('rendering does nothing when rendering is disabled', () => {
    const i = interaction()
    const httpCallback = mock()
    InteractionInternals.get(i).httpCallback = httpCallback
    const req = build(i, 'command/ping', [], { disableRendering: true })!
    req.ack()
    req.render()
    expect(httpCallback).not.toHaveBeenCalled()
  })
})

describe('renderRouteResponse', () => {
  const render = (i: CordoInteraction, opts: RoutingRespond.RouteOpts = {}) => inContext(() => RoutingRespond.renderRouteResponse([], i, opts), { lockfile })

  test('a command is answered with a new message', () => {
    expect(render(interaction()).type).toBe(InteractionResponseType.ChannelMessageWithSource)
  })

  test('an already answered command updates its message', () => {
    const i = interaction()
    InteractionInternals.get(i).answered = true
    expect(render(i).type).toBe(InteractionResponseType.UpdateMessage)
    expect(render(i, { asReply: true }).type).toBe(InteractionResponseType.ChannelMessageWithSource)
  })

  test('a component updates its message unless asked to reply', () => {
    const i = interaction(component(ComponentType.Button))
    expect(render(i).type).toBe(InteractionResponseType.UpdateMessage)
    expect(render(i, { asReply: true }).type).toBe(InteractionResponseType.ChannelMessageWithSource)
  })

  test('private responses are ephemeral', () => {
    expect(render(interaction(), { isPrivate: true }).data.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral)
    expect(render(interaction(), { isPrivate: false }).data.flags & MessageFlags.Ephemeral).toBe(0)
  })
})
