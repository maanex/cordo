import { afterEach, describe, expect, mock, test } from 'bun:test'
import { ApplicationCommandOptionType, ApplicationCommandType, ComponentType, InteractionResponseType, InteractionType } from 'discord-api-types/v10'
import { CordoGateway } from '../../src/core/gateway'
import { defineCordoCommand, type AutocompleteHandler } from '../../src/core/files/command'
import { defineCordoRoute, type RouteRequest } from '../../src/core/files/route'
import { FunctCompiler } from '../../src/functions/compiler'
import { goto, value } from '../../src/functions'
import { FunctInternals } from '../../src/functions/funct'
import { button } from '../../src/components'
import { InteractionInternals, type CordoInteraction } from '../../src/core/interaction'
import { createApp, createCommandInteraction, inContext, watchUnhandledRejections } from '../helpers'


let unhandled = watchUnhandledRejections()
afterEach(() => {
  unhandled.stop()
  unhandled = watchUnhandledRejections()
})

/** runs a command interaction through the gateway and collects the http response */
async function trigger(app: ReturnType<typeof createApp>, command = 'ping', overrides: Record<string, any> = {}) {
  const httpCallback = mock()
  await CordoGateway.triggerInteraction({
    interaction: createCommandInteraction(command, overrides),
    lockfile: app.lockfile,
    config: app.config,
    httpCallback
  })
  // let anything that was not awaited surface as an unhandled rejection
  await Bun.sleep(5)
  return httpCallback
}

describe('triggerInteraction', () => {
  test('a command that throws goes to its error boundary', async () => {
    const error = new Error('boom')
    const boundary = mock()
    const app = createApp({
      routes: { 'command/ping': () => { throw error } },
      errorBoundaries: { command: boundary }
    })

    await trigger(app)
    expect(boundary).toHaveBeenCalledTimes(1)
    expect(boundary.mock.calls[0][0]).toBe(error)
    expect(app.logs.error).toEqual([])
    expect(unhandled.rejections).toEqual([])
  })

  test('an unhandled command error is logged once with its stack, not rejected', async () => {
    const app = createApp({ routes: { 'command/ping': () => { throw new Error('boom') } } })

    await trigger(app)
    expect(app.logs.error).toHaveLength(1)
    expect(app.logs.error[0]).toStartWith('Unhandled error while handling interaction interaction-id: Error: boom\n')
    // the name and message are only printed once, the stack already contains them
    expect(app.logs.error[0].match(/Error: boom/g)).toHaveLength(1)
    expect(unhandled.rejections).toEqual([])
  })

  test('an error in a nested goto runs the error boundaries only once', async () => {
    const error = new Error('inner')
    // a boundary that can not handle the error and passes it on
    const boundary = mock((e: Error) => { throw e })
    const app = createApp({
      routes: {
        'command/ping': async (req) => { await req.goto('/inner') },
        'inner': () => { throw error }
      },
      errorBoundaries: { '': boundary }
    })

    await trigger(app)
    expect(boundary).toHaveBeenCalledTimes(1)
    expect(app.logs.error).toHaveLength(1)
    expect(unhandled.rejections).toEqual([])
  })

  test('an error in a nested goto is handled by a boundary once', async () => {
    const boundary = mock()
    const app = createApp({
      routes: {
        'command/ping': async (req) => { await req.goto('/inner') },
        'inner': () => { throw new Error('inner') }
      },
      errorBoundaries: { '': boundary }
    })

    await trigger(app)
    expect(boundary).toHaveBeenCalledTimes(1)
    expect(app.logs.error).toEqual([])
  })

  test('waits for responses the route did not await', async () => {
    const app = createApp({
      routes: {
        'command/ping': (req) => {
          // render() starts the response but returns before it is sent
          req.render()
        }
      },
      config: {
        hooks: {
          onBeforeRespond: async (payload) => {
            await Bun.sleep(20)
            return payload
          }
        }
      }
    })

    const httpCallback = await trigger(app)
    expect(httpCallback).toHaveBeenCalledTimes(1)
    expect(httpCallback.mock.calls[0][0].type).toBe(InteractionResponseType.ChannelMessageWithSource)
  })

  test('a failing response is logged, not rejected', async () => {
    const app = createApp({
      routes: { 'command/ping': () => [] },
      config: {
        hooks: {
          onBeforeRespond: () => { throw new Error('hook failed') }
        }
      }
    })

    const httpCallback = await trigger(app)
    expect(httpCallback).not.toHaveBeenCalled()
    expect(app.logs.error).toHaveLength(1)
    expect(app.logs.error[0]).toStartWith('Could not respond to interaction interaction-id: Error: hook failed')
    expect(unhandled.rejections).toEqual([])
  })

  test('a failing unawaited response is logged, not rejected', async () => {
    const app = createApp({
      routes: { 'command/ping': (req) => { req.render() } },
      config: {
        hooks: {
          onBeforeRespond: () => { throw new Error('hook failed') }
        }
      }
    })

    await trigger(app)
    expect(app.logs.error).toHaveLength(1)
    expect(unhandled.rejections).toEqual([])
  })
})

describe('run', () => {
  test('errors of a run without wait still go to the error boundary', async () => {
    const error = new Error('background')
    const boundary = mock()
    const app = createApp({
      routes: {
        'command/ping': async (req) => {
          await req.run('/background')
          return []
        },
        'background': () => { throw error }
      },
      errorBoundaries: { '': boundary }
    })

    const httpCallback = await trigger(app)
    expect(httpCallback).toHaveBeenCalledTimes(1)
    expect(boundary).toHaveBeenCalledTimes(1)
    expect(boundary.mock.calls[0][0]).toBe(error)
    expect(unhandled.rejections).toEqual([])
  })

  test('error boundaries can not render for a run without wait', async () => {
    const boundary = mock((_error: Error, req: RouteRequest) => {
      req.render()
      req.ack()
    })
    const app = createApp({
      routes: {
        'command/ping': async (req) => {
          await req.run('/background')
          // the route itself does not answer, so any response would come from the boundary
        },
        'background': () => { throw new Error('background') }
      },
      errorBoundaries: { '': boundary }
    })

    const httpCallback = await trigger(app)
    expect(boundary).toHaveBeenCalledTimes(1)
    expect(httpCallback).not.toHaveBeenCalled()
  })

  test('error boundaries can render for a run with wait', async () => {
    const boundary = mock((_error: Error, req: RouteRequest) => req.render())
    const app = createApp({
      routes: {
        'command/ping': async (req) => {
          await req.run('/background', { wait: true })
        },
        'background': () => { throw new Error('background') }
      },
      errorBoundaries: { '': boundary }
    })

    const httpCallback = await trigger(app)
    expect(boundary).toHaveBeenCalledTimes(1)
    expect(httpCallback).toHaveBeenCalledTimes(1)
  })

  test('unhandled errors of a run without wait are logged', async () => {
    const app = createApp({
      routes: {
        'command/ping': async (req) => {
          await req.run('/background')
          return []
        },
        'background': () => { throw new Error('background') }
      }
    })

    await trigger(app)
    expect(app.logs.error).toHaveLength(1)
    expect(app.logs.error[0]).toStartWith('Unhandled error in run(\'/background\'): Error: background')
    expect(unhandled.rejections).toEqual([])
  })
})

describe('autocomplete', () => {
  /** an app with a command at the given route path that autocompletes its option 'q' */
  function autocompleteApp(path: string, handler: AutocompleteHandler<string | number>) {
    const app = createApp({ routes: { [path]: () => [] } })
    const command = defineCordoCommand({ type: 'chat', route: defineCordoRoute([]) })
    app.lockfile.$runtime.registeredCommands.set(`${path}.ts`, command)
    app.lockfile.$runtime.registeredCommandAutocompletes.set(command, new Map([[ 'q', handler ]]))
    return app
  }

  const autocomplete = (name: string, options: any[]) => ({
    type: InteractionType.ApplicationCommandAutocomplete,
    data: { id: 'command-id', name, type: ApplicationCommandType.ChatInput, options }
  })

  test('answers with the choices for the focused option', async () => {
    const handler = mock((_value: string | number) => [ { name: 'Apple', value: 'apple' } ])
    const app = autocompleteApp('command/search', handler)

    const httpCallback = await trigger(app, 'search', autocomplete('search', [
      { name: 'q', type: ApplicationCommandOptionType.String, value: 'app', focused: true }
    ]))
    expect(handler.mock.calls[0][0]).toBe('app')
    expect(httpCallback).toHaveBeenCalledWith({
      type: InteractionResponseType.ApplicationCommandAutocompleteResult,
      data: { choices: [ { name: 'Apple', value: 'apple' } ] }
    })
  })

  test('finds the focused option inside a subcommand', async () => {
    const handler = mock((_value: string | number) => [ { name: { default: 'Apple', de: 'Apfel' } as any, value: 'apple' } ])
    const app = autocompleteApp('command/shop/buy', handler)

    const httpCallback = await trigger(app, 'shop', autocomplete('shop', [ {
      name: 'buy',
      type: ApplicationCommandOptionType.Subcommand,
      options: [
        { name: 'amount', type: ApplicationCommandOptionType.Integer, value: 1 },
        { name: 'q', type: ApplicationCommandOptionType.String, value: 'ap', focused: true }
      ]
    } ]))
    expect(handler.mock.calls[0][0]).toBe('ap')
    // localized choice names fall back to en-US, then to the first one
    expect(httpCallback.mock.calls[0][0].data.choices).toEqual([ { name: 'Apple', value: 'apple' } ])
  })

  test('does nothing without a focused option', async () => {
    const handler = mock(() => [])
    const app = autocompleteApp('command/search', handler)

    const httpCallback = await trigger(app, 'search', autocomplete('search', [
      { name: 'q', type: ApplicationCommandOptionType.String, value: 'app' }
    ]))
    expect(handler).not.toHaveBeenCalled()
    expect(httpCallback).not.toHaveBeenCalled()
  })
})

describe('error boundary lookup', () => {
  test('a background run that fails after a goto uses the boundaries of the route it started from', async () => {
    const commandBoundary = mock()
    const otherBoundary = mock()
    const app = createApp({
      routes: {
        'command/ping': async (req) => {
          await req.run('/background')
          await req.goto('/other/page')
        },
        'other/page': () => [],
        'background': async () => {
          await Bun.sleep(5)
          throw new Error('background')
        }
      },
      errorBoundaries: { command: commandBoundary, other: otherBoundary }
    })

    await trigger(app)
    await Bun.sleep(20)
    expect(commandBoundary).toHaveBeenCalledTimes(1)
    expect(otherBoundary).not.toHaveBeenCalled()
  })

  test('the boundary of a failed run gets the params of the route the run started from', async () => {
    const boundary = mock((_error: Error, _req: RouteRequest) => {})
    const app = createApp({
      routes: {
        'command/ping': req => req.goto('/shop/apple'),
        'shop/[item]/index': async (req) => { await req.run('/background', { wait: true }) },
        'background': () => { throw new Error('background') }
      },
      errorBoundaries: { shop: boundary }
    })

    await trigger(app)
    expect(boundary).toHaveBeenCalledTimes(1)
    expect(boundary.mock.calls[0][1].params).toEqual({ item: 'apple' })
  })

  test('a command that throws after a goto uses the boundaries of the command', async () => {
    const commandBoundary = mock()
    const otherBoundary = mock()
    const app = createApp({
      routes: {
        'command/ping': async (req) => {
          await req.goto('/other/page')
          throw new Error('after goto')
        },
        'other/page': () => []
      },
      errorBoundaries: { command: commandBoundary, other: otherBoundary }
    })

    await trigger(app)
    expect(commandBoundary).toHaveBeenCalledTimes(1)
    expect(otherBoundary).not.toHaveBeenCalled()
  })

  test('a route that throws after a nested goto uses its own boundaries', async () => {
    const shopBoundary = mock()
    const cartBoundary = mock((e: Error) => { throw e })
    const app = createApp({
      routes: {
        'command/ping': req => req.goto('/shop/checkout'),
        'shop/checkout': async (req) => {
          await req.goto('/cart/summary')
          throw new Error('payment failed')
        },
        'cart/summary': () => []
      },
      errorBoundaries: { shop: shopBoundary, cart: cartBoundary }
    })

    await trigger(app)
    expect(shopBoundary).toHaveBeenCalledTimes(1)
    expect(cartBoundary).not.toHaveBeenCalled()
  })

  test('an error in the nested goto\'s route still uses that route\'s boundaries', async () => {
    const shopBoundary = mock()
    const cartBoundary = mock()
    const app = createApp({
      routes: {
        'command/ping': req => req.goto('/shop/checkout'),
        'shop/checkout': async (req) => { await req.goto('/cart/summary') },
        'cart/summary': () => { throw new Error('cart broken') }
      },
      errorBoundaries: { shop: shopBoundary, cart: cartBoundary }
    })

    await trigger(app)
    expect(cartBoundary).toHaveBeenCalledTimes(1)
    expect(shopBoundary).not.toHaveBeenCalled()
  })

  test('an error object thrown again in a later interaction goes through the boundaries again', async () => {
    // e.g. a shared error constant
    const shared = new Error('not found')
    const boundary = mock((e: Error) => { throw e })
    const app = createApp({
      routes: { 'command/ping': () => { throw shared } },
      errorBoundaries: { '': boundary }
    })

    await trigger(app)
    await trigger(app)
    expect(boundary).toHaveBeenCalledTimes(2)
    expect(app.logs.error).toHaveLength(2)
  })
})

describe('auto defer', () => {
  test('does not defer once the interaction was handled without an answer', async () => {
    const app = createApp({
      routes: { 'command/ping': () => {} },
      config: { upstream: { autoDeferMs: 10 } }
    })

    const httpCallback = await trigger(app)
    await Bun.sleep(30)
    expect(httpCallback).not.toHaveBeenCalled()
  })

  test('still defers a route that takes longer', async () => {
    const app = createApp({
      routes: { 'command/ping': () => Bun.sleep(30) },
      config: { upstream: { autoDeferMs: 10 } }
    })

    const httpCallback = await trigger(app)
    expect(httpCallback).toHaveBeenCalledTimes(1)
    expect(httpCallback.mock.calls[0][0].type).toBe(InteractionResponseType.DeferredChannelMessageWithSource)
  })
})

describe('modals', () => {
  test('collects text, numbers and booleans by field name', async () => {
    let handled: CordoInteraction | null = null
    const app = createApp({
      routes: {},
      config: {
        hooks: {
          onBeforeHandle: (i) => {
            handled = i
            return i
          }
        }
      }
    })
    const field = (name: string) => inContext(() => FunctCompiler.toCustomId([ value(name) ]), { lockfile: app.lockfile })

    await trigger(app, 'ping', {
      type: InteractionType.ModalSubmit,
      data: {
        custom_id: '!modal',
        components: [ {
          type: ComponentType.ActionRow,
          components: [
            { type: ComponentType.TextInput, custom_id: field('name'), value: 'apple' },
            { type: 28, custom_id: field('color'), value: 0xff0000 },
            { type: ComponentType.Checkbox, custom_id: field('agree'), value: true }
          ]
        } ]
      }
    })
    expect(InteractionInternals.get(handled!).modalValues).toEqual(new Map<string, string | number | boolean>([
      [ 'name', 'apple' ],
      [ 'color', 0xff0000 ],
      [ 'agree', true ]
    ]))
  })
})

describe('goto', () => {
  test('a goto to a missing route warns once', async () => {
    const app = createApp({ routes: { 'command/ping': req => req.goto('/missing') } })

    await trigger(app)
    expect(app.logs.warn.filter(w => w.includes('Could not find a route for \'/missing\''))).toHaveLength(1)
  })
})

describe('relative goto', () => {
  test('the page it opens gets a full cwd, so its own relative functs work', async () => {
    let cwd = ''
    const app = createApp({
      routes: {
        'command/ping': req => req.goto('/settings'),
        'settings/index': async (req) => { await req.goto('./theme') },
        'settings/theme': (req) => {
          cwd = req.currentPath
          return [ button().label('back').onClick(goto('..')) ]
        }
      }
    })

    const httpCallback = await trigger(app)
    expect(cwd).toBe('settings/theme')

    const buttonId = JSON.stringify(httpCallback.mock.calls[0][0].data.components).match(/"custom_id":"([^"]+)"/)![1]
    const parsed = inContext(() => FunctCompiler.parseCustomId(buttonId), { lockfile: app.lockfile })
    expect(parsed.cwd).toBe('settings/theme')
    expect(parsed.functs.map(f => FunctInternals.readFunct(f).path)).toEqual([ 'settings/index' ])
    expect(app.logs.warn).toEqual([])
  })
})
