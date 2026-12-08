import type { Client } from 'discord.js'
import { Events } from 'discord.js'
import { Cordo } from '../core'
import { PluginConfigurationError } from '../errors'
import { LibLogger } from '../lib/logger'

export function useWithDiscordJs(client: Client) {
  if (!client)
    throw new PluginConfigurationError('You must provide a discord.js client object')

  client.on(Events.Raw, (event) => {
    if (event.t === 'INTERACTION_CREATE')
      Cordo.triggerInteraction(event.d)
  })

  setTimeout(() => {
    if (client.listeners(Events.InteractionCreate).length)
      LibLogger.warn('You are using both the Cordo and Discord.js interaction listeners. This may cause issues with your routes.')
  }, 50)
}
