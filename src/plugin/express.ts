import { verifyKeyMiddleware } from 'discord-interactions'
import { PluginConfigurationError } from '../errors'
import { LibLogger } from '../lib/logger'
import { triggerAndAwaitHttpResponse } from './http'


type ExpressRequest = {
  headers: NodeJS.Dict<string | string[]>
  body: any
}
type ExpressResponse = {
  status: (code: number) => any
  end: () => any
  json: (data: any) => any
}

export function useWithExpress(clientPublicKey: string) {
  if (!clientPublicKey)
    throw new PluginConfigurationError('You must specify a Discord client public key')

  const checkKey = verifyKeyMiddleware(clientPublicKey)

  return (req: ExpressRequest, res: ExpressResponse) => {
    checkKey(req as any, res as any, async () => {
      try {
        const payload = await triggerAndAwaitHttpResponse(req.body)
        if (payload)
          res.status(200).json(payload)
        else
          res.status(500).end()
      } catch (err) {
        // discord-interactions does not wait for this callback, a rethrow would be an unhandled rejection
        LibLogger.error(`Could not handle interaction: ${LibLogger.formatError(err)}`)
        res.status(500).end()
      }
    })
  }
}
