# Route Handlers

Every file in your `routes` directory exports a route handler made with `defineCordoRoute()`. Where the file sits decides the route's name (see [File Based Routing](/guide/routing.md)).

```ts
import { defineCordoRoute } from 'cordo/core'
import { text } from 'cordo/components'

export default defineCordoRoute((i) => {
  i.render(
    text(`Hello, <@${i.user.id}>!`)
  )
})
```

The handler can be `async`. Cordo passes it the request object `i`, described below.

## Responding

- `i.render(...components)`: Sends or updates the message with these components. You can also `return [...components]` directly from the route handler instead of calling `i.render()`.
- `i.prompt(modal)`: Opens a [`modal()`](/components/inputs-modals.md).
- `i.ack()`: Acknowledges the interaction now, so you can respond later.
- `i.goto(route, options?)`: Hands the interaction to another route, which then responds. Takes the same arguments as the [`goto` funct](/guide/interactions-and-state.md#goto-route-options). Returns a promise of whether it succeeded.
- `i.run(route, options?)`: Runs another route without changing the current one. Takes the same arguments as the [`run` funct](/guide/interactions-and-state.md#run-route-options). Returns a promise of whether it succeeded.

A route that responds with none of these is a headless route: it does its work and leaves the response to the next funct in the chain. See [Interactions & State](/guide/interactions-and-state.md).

> [!NOTE]
> Over HTTP, Discord expects an answer within 3 seconds, and the response is sent once your route is done. Return or `render()` your response before the route finishes, `await` any work it depends on, and call `ack()` first if that work takes longer. If a route finishes without answering, Cordo responds with an error right away instead of keeping the request open.

## Request data

- `i.params`: The route's [`[params]`](/guide/routing.md#route-parameters), by name.
- `i.locals`: A map (`get`, `set`, `has`, `delete`) that lives for one interaction and is shared by all routes it passes through.
- `i.user`: `id`, `locale`, the raw `data`, and `member` (in guilds, otherwise `null`).
- `i.location`: `'guild'`, `'direct'` or `'group'`.
- `i.guild` / `i.channel`: `id` and the partial `data` Discord sends. `null` outside of guilds. `i.guild` also has the guild's `locale`.
- `i.source`: What triggered the interaction: `'command'`, `'button'`, `'menu'`, `'select'` or `'modal'`.
- `i.command`: For `source: 'command'`: the command's `name`, `id`, `type`, `options` by name, and the `target` of context menu commands. Otherwise `null`.
- `i.selected`: For `'select'`, the chosen values. For `'modal'`, a `Map` of the fields' values by their `as()` ids. Otherwise `null`.
- `i.routePath`: The route you are in. `i.currentPath`: The route the interaction happens on. They differ inside a `run()`.
- `i.installContext`: `isGuildInstalled` and `isUserInstalled`.
- `i.rawInteraction`: The raw interaction from Discord.
- `i.rawEntitlements`: The user's entitlements, raw from Discord.

`i.source` and `i.location` narrow the types of the other fields. To assert them up front, use `assertCordoRequest`, which throws if they don't match:

```ts
import { assertCordoRequest, defineCordoRoute } from 'cordo/core'

export default defineCordoRoute((i) => {
  assertCordoRequest(i, { location: 'guild', source: 'modal' })
  i.guild.id   // no null check needed
  i.selected   // Map of the modal's values
})
```

## Static routes

A route that always renders the same components can be defined with the array directly:

```ts
export default defineCordoRoute([
  text('This page never changes.')
])
```
