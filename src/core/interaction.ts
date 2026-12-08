import type { APIInteraction } from 'discord-api-types/v10'
import type { CordoCommand } from './files/command'


const CordoInteractionSymbol = Symbol.for('CordoInteraction')

export type CordoInteraction = {
  [CordoInteractionSymbol]: {
    answered: boolean
    httpCallback: ((payload: any) => any) | null
    // will be set to the command linked to this interaction if it was triggered by a command, otherwise null
    commandEntrypoint: CordoCommand | null
    // responses that are still being sent, the interaction is only fully handled once these are done
    pendingResponses: Set<Promise<unknown>>
    // values of a submitted modal's fields, by the name given to each field
    modalValues: Map<string, string | number | boolean | string[]> | null
    // errors that the error handling already rethrew for this interaction, see HandleErrors
    escapedErrors: WeakSet<Error>
  }
  locals: Record<string, any>
} & APIInteraction


export namespace InteractionInternals {

  export function isCordoInteraction(i: CordoInteraction | APIInteraction): i is CordoInteraction {
    return CordoInteractionSymbol in i
  }

  export function get(i: CordoInteraction) {
    return i[CordoInteractionSymbol]
  }

  export function upgrade(i: APIInteraction | CordoInteraction): CordoInteraction {
    if (isCordoInteraction(i)) return i
    return {
      ...i,
      locals: {},
      [CordoInteractionSymbol]: {
        answered: false,
        httpCallback: null,
        commandEntrypoint: null,
        pendingResponses: new Set(),
        modalValues: null,
        escapedErrors: new WeakSet()
      }
    }
  }

}
