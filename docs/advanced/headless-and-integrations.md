# Headless Mode & Integrations

## Headless mode

In headless mode Cordo only builds components: no routes, no lockfile, no generated types. Use it to render Cordo components from a bot that handles interactions in some other way.

```ts
import { Cordo } from 'cordo/core'
import { Extend, container, linkButton, text } from 'cordo/components'
import { MessageFlags } from 'discord-api-types/v10'

await Cordo.mountCordo({ headless: true })

const components = Extend.enforceMessageLimits(
  Extend.renderComponentList([
    container(text('## Weekly digest'), text('Nothing new this week.')),
    linkButton('https://example.com').label('Open website')
  ], null)
)

// e.g. with discord.js
await channel.send({ components, flags: MessageFlags.IsComponentsV2 })
```

You can also set `headless: true` in your `cordo.config.ts`.

There are no routes to point to, so functs like `onClick(goto(...))` can't work. Components that have them get an id that does nothing, with a `headlessCustomIdGeneration` warning. Anything that needs routing, like `Cordo.triggerInteraction()` or `Cordo.registerConstants()`, throws a `HeadlessModeError`.

## Custom integrations

The [Express, Hono and discord.js](/guide/getting-started.md#mounting-cordo) integrations all hand interactions to [`Cordo.triggerInteraction()`](/reference/cordo.md#cordo-triggerinteraction-interaction-opts). Call it yourself to connect anything else.

Over HTTP you also have to:
- verify Discord's signature (`x-signature-ed25519` and `x-signature-timestamp` headers) against the raw body before calling it;
- answer within 3 seconds. If `httpCallback` isn't called by then, end the request yourself, or Discord shows the interaction as failed.

Cordo answers Discord's `PING` interactions for you.

```ts
// a minimal HTTP integration
const payload = await new Promise((resolve) => {
  const timeout = setTimeout(() => resolve(null), 3000)
  Cordo.triggerInteraction(body, {
    httpCallback: (p) => { clearTimeout(timeout); resolve(p) }
  }).then(() => resolve(null))
})

return payload
  ? Response.json(payload)
  : new Response(null, { status: 500 })
```
