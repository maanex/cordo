import { verifyKey } from 'discord-interactions'
import { Hono } from 'hono'
import { PluginConfigurationError } from '../errors'
import { triggerAndAwaitHttpResponse } from './http'


export function useWithHono(clientPublicKey: string) {
  if (!clientPublicKey)
    throw new PluginConfigurationError('You must specify a Discord client public key')

  const app = new Hono()

  app.post('/', async (c) => {
    const signature = c.req.header('x-signature-ed25519')
    const timestamp = c.req.header('x-signature-timestamp')
    if (!signature || !timestamp)
      return c.text('Bad Request', 400)

    const body = await c.req.arrayBuffer()
    if (!body.byteLength)
      return c.text('Bad Request', 400)

    const isValid = await verifyKey(body, signature, timestamp, clientPublicKey)
    if (!isValid)
      return c.text('Bad Request', 401)

    const parsedBody = JSON.parse(new TextDecoder().decode(body))
    const payload = await triggerAndAwaitHttpResponse(parsedBody)
    if (!payload)
      return c.body(null, 500)

    return c.json(payload, 200)
  })

  return app
}
