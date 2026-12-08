# Cordo

A developer-experience-first Discord App and UI framework for TypeScript, inspired by modern web frameworks: **file-based routing**, **declarative components**, and **error boundaries**.

Battle-tested in production across 800k+ Discord servers at [freestuff.gg](https://freestuffbot.xyz/).

- **Stateless by design**: easy to load-balance and scale with minimal memory overhead.
- **Declarative Components v2**: auto-layout into rows, automatic limit checks, and compressed `custom_id`s.
- **Flexible transport**: runs standalone over HTTP (Express, Hono, or custom) or alongside Discord.js.
- **Type-safe**: auto-generated route types for autocomplete and compile-time route validation.

## Quick Start

```bash
bun add cordo
# or
npm install cordo
```

> Cordo ships TypeScript source files directly and runs on Bun, Deno, and Node.js (with native TypeScript support).

**1. Configure Cordo (`cordo.config.ts`)**

```ts
import { defineCordoConfig } from 'cordo/core'

export default defineCordoConfig({
  paths: {
    root: './src',
    types: './types/cordo.ts'
  },
  client: {
    id: '123456789',
    publicKey: 'your-discord-public-key'
  }
})
```

**2. Create a route (`src/routes/command/ping.ts`)**

```ts
import { defineCordoCommand, defineCordoRoute } from 'cordo/core'
import { text } from 'cordo/components'

export default defineCordoCommand({
  type: 'chat',
  name: 'ping',
  description: 'Check if the bot is alive',
  route: defineCordoRoute((i) => {
    i.render(text('Pong!'))
  })
})
```

**3. Mount and connect**

```ts
import { Cordo } from 'cordo/core'
import { Hono } from 'hono'
import { useWithHono } from 'cordo/plugin/hono'

await Cordo.mountCordo()

const app = new Hono()
app.route('/cordo', useWithHono('your-discord-public-key'))
export default app
```

*(Also supports `cordo/plugin/express`, `cordo/plugin/djs`, headless component rendering, and custom HTTP integrations.)*

## Documentation

Read the full documentation at **[maanex.github.io/cordo](https://maanex.github.io/cordo/)** or in the [`docs/`](./docs) directory:

- [Getting Started](./docs/guide/getting-started.md)
- [File Based Routing](./docs/guide/routing.md)
- [Interactions & State](./docs/guide/interactions-and-state.md)
- [Components Reference](./docs/components/buttons.md)
- [Configuration Reference](./docs/reference/cordo-config.md)
