# Lifecycle Hooks

Hooks let you intercept, transform, or short-circuit interactions at different stages. Define them in the `hooks` object of your [`cordo.config.ts`](/reference/cordo-config.md#hooks) (or pass them to `Cordo.mountCordo()`).

## Available Hooks

Non-transform hooks may be `async` and can return `null` to stop processing at that point. Transform hooks are synchronous and must return the transformed value.

| Hook | Signature | When it runs |
|---|---|---|
| `onRawInteraction` | `(interaction: APIInteraction) => Promisable<APIInteraction \| null>` | Immediately when an interaction arrives, before Cordo upgrades or parses it. |
| `onBeforeHandle` | `(interaction: CordoInteraction) => Promisable<CordoInteraction \| null>` | After parsing, right before routing begins. |
| `onBeforeRespond` | `(payload: Record<string, any> \| null, ctx: { interaction: CordoInteraction }) => Promisable<Record<string, any> \| null>` | Right before a response payload is returned or sent to Discord. |
| `onAfterRespond` | `(res: CordoApiResponse) => Promisable<CordoApiResponse \| null>` | After outgoing Discord REST API calls (not called for the initial HTTP response). |
| `onNetworkError` | `(error: any) => Promisable<any \| null>` | When an outgoing Discord API request fails at the network level. |
| `transformCommandName` | `(name: string, ctx: { type: 'slash' \| 'message' \| 'user' }) => string` | Maps a Discord command name to a route path under `commandRoutePrefix`. |
| `transformUserFacingText` | `(text: string, ctx: { component: StringComponentType, position: string \| null, interaction?: CordoInteraction }) => string` | Runs on all user-facing strings rendered by built-in components. |
| `captureUnroutableErrors` | `(error: Error, ctx: { invoker: { funct: 'goto' \| 'run' \| 'command', path: string, flags: number, interaction: CordoInteraction } }) => Promisable<Error \| null>` | When an error occurs outside a valid route context (e.g., a broken route path) and cannot reach an error boundary. |
| `captureUnhandledErrors` | `(error: Error, ctx: { request: RouteRequest \| undefined }) => Promisable<Error \| null>` | When an error bubbles past all `error.ts` boundaries without being handled. |

## Example: Global Kill-Switch (`onBeforeHandle`)

During database maintenance, you can answer every interaction with a friendly message and return `null` to skip routing:

```ts
// cordo.config.ts
import { Cordo, defineCordoConfig, type CordoInteraction } from 'cordo/core'
import { container, text, Extend } from 'cordo/components'
import { InteractionResponseType, MessageFlags } from 'discord-api-types/v10'

// Answers the interaction directly and tells Cordo to stop routing it
function abortWithMessage(i: CordoInteraction, message: string) {
  Cordo.respondToRawInteraction(i, {
    type: InteractionResponseType.ChannelMessageWithSource,
    data: {
      // Containers need the components v2 flag
      flags: MessageFlags.Ephemeral | MessageFlags.IsComponentsV2,
      components: [
        // Compiles the Cordo component tree into Discord's raw JSON
        Extend.renderComponent(container(text(message)), null)
      ]
    }
  })

  return null
}

export default defineCordoConfig({
  hooks: {
    onBeforeHandle(i) {
      if (checkDatabaseMaintenanceFlag())
        return abortWithMessage(i, 'The bot is currently undergoing maintenance. Please try again later!')

      return i
    }
  }
})
```

## Example: Localization (`transformUserFacingText`)

See **[Localization](/cookbook/localization.md)** for a full walkthrough, including passing variables via component attributes.
