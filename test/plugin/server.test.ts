import type { AddressInfo } from 'node:net'
import { afterAll, afterEach, beforeAll, describe, expect, spyOn, test } from 'bun:test'
import express from 'express'
import { InteractionResponseType, InteractionType } from 'discord-api-types/v10'
import { useWithExpress } from '../../src/plugin/express'
import { useWithHono } from '../../src/plugin/hono'
import { createApp, createCommandInteraction, createRequestSigner, mountGlobally } from '../helpers'


const signer = createRequestSigner()
const command = JSON.stringify(createCommandInteraction('ping'))
const ping = JSON.stringify({ id: 'ping-id', type: InteractionType.Ping })

let unmount = () => {}
afterEach(() => unmount())

/** the same requests are sent to every plugin */
type Send = (body: string, headers: Record<string, string>) => Promise<Response>

function describePlugin(name: string, getSend: () => Send) {
  describe(name, () => {
    test('rejects requests with an invalid signature', async () => {
      unmount = mountGlobally(createApp({ routes: { 'command/ping': () => [] } }))
      const headers = signer.sign(command)
      const res = await getSend()(command.replace('ping', 'pong'), headers)
      expect(res.status).toBe(401)
    })

    test('answers pings', async () => {
      unmount = mountGlobally(createApp({ routes: {} }))
      const res = await getSend()(ping, signer.sign(ping))
      expect(res.status).toBe(200)
      expect(await res.json()).toEqual({ type: InteractionResponseType.Pong })
    })

    test('responds with the rendered route', async () => {
      unmount = mountGlobally(createApp({ routes: { 'command/ping': () => [] } }))
      const res = await getSend()(command, signer.sign(command))
      expect(res.status).toBe(200)
      expect((await res.json() as { type: number }).type).toBe(InteractionResponseType.ChannelMessageWithSource)
    })

    test('responds with 500 right away when the interaction is not answered', async () => {
      unmount = mountGlobally(createApp({ routes: { 'command/ping': () => { throw new Error('boom') } } }))
      const started = Date.now()
      const res = await getSend()(command, signer.sign(command))
      expect(res.status).toBe(500)
      expect(Date.now() - started).toBeLessThan(1000)
    })

    test('responds with 500 when cordo is not mounted', async () => {
      // hono's default error handler prints the error
      const silence = spyOn(console, 'error').mockImplementation(() => {})
      const res = await getSend()(command, signer.sign(command))
      expect(res.status).toBe(500)
      silence.mockRestore()
    })
  })
}

// hono

const honoApp = useWithHono(signer.publicKeyHex)
describePlugin('hono', () => (body, headers) => Promise.resolve(honoApp.request('/', { method: 'POST', body, headers })))

describe('hono', () => {
  test('rejects requests without signature headers', async () => {
    const res = await honoApp.request('/', { method: 'POST', body: command })
    expect(res.status).toBe(400)
  })
})

// express

let server: ReturnType<ReturnType<typeof express>['listen']>
let expressUrl = ''
beforeAll(async () => {
  const app = express()
  // no body parser, the signature check needs the raw body and reads it itself
  app.post('/', useWithExpress(signer.publicKeyHex))
  await new Promise<void>((resolve) => { server = app.listen(0, resolve) })
  expressUrl = `http://localhost:${(server.address() as AddressInfo).port}/`
})
afterAll(() => void server.close())

describePlugin('express', () => (body, headers) => fetch(expressUrl, { method: 'POST', body, headers }))
