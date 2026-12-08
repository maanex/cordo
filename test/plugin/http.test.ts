import { afterEach, describe, expect, test } from 'bun:test'
import { InteractionResponseType } from 'discord-api-types/v10'
import { triggerAndAwaitHttpResponse } from '../../src/plugin/http'
import { NotMountedError } from '../../src/errors'
import { createApp, createCommandInteraction, mountGlobally, watchUnhandledRejections } from '../helpers'


let unmount = () => {}
afterEach(() => unmount())

describe('triggerAndAwaitHttpResponse', () => {
  test('resolves with the rendered payload', async () => {
    unmount = mountGlobally(createApp({ routes: { 'command/ping': () => [] } }))

    const payload = await triggerAndAwaitHttpResponse(createCommandInteraction('ping'))
    expect(payload.type).toBe(InteractionResponseType.ChannelMessageWithSource)
  })

  test('resolves with null as soon as the interaction was handled without an answer', async () => {
    const app = createApp({ routes: {} })
    unmount = mountGlobally(app)

    const started = Date.now()
    const payload = await triggerAndAwaitHttpResponse(createCommandInteraction('unknown'), 1000)
    expect(payload).toBeNull()
    expect(Date.now() - started).toBeLessThan(500)
    expect(app.logs.warn.filter(w => w.includes('was not answered'))).toEqual([])
  })

  test('resolves with null and warns when nothing answers in time', async () => {
    const app = createApp({ routes: { 'command/ping': () => Bun.sleep(100) } })
    unmount = mountGlobally(app)

    const payload = await triggerAndAwaitHttpResponse(createCommandInteraction('ping'), 20)
    expect(payload).toBeNull()
    expect(app.logs.warn).toHaveLength(1)
    expect(app.logs.warn[0]).toContain('was not answered within 20ms')
  })

  test('resolves with null right away even if logging the error fails', async () => {
    const unhandled = watchUnhandledRejections()
    const app = createApp({ routes: { 'command/ping': () => { throw new Error('boom') } } })
    app.config.logger.error = () => { throw new Error('logger failed') }
    unmount = mountGlobally(app)

    const started = Date.now()
    const payload = await triggerAndAwaitHttpResponse(createCommandInteraction('ping'), 1000)
    await Bun.sleep(5)
    expect(payload).toBeNull()
    expect(Date.now() - started).toBeLessThan(500)
    expect(unhandled.rejections).toEqual([])
    unhandled.stop()
  })

  test('rejects instead of throwing when cordo is not mounted', async () => {
    let result: Promise<any> | null = null
    expect(() => { result = triggerAndAwaitHttpResponse(createCommandInteraction('ping')) }).not.toThrow()
    await expect(result!).rejects.toBeInstanceOf(NotMountedError)
  })
})
