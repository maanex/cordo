# Getting Started

Cordo is a developer-experience-first Discord App and UI library for TypeScript. It is completely stateless, making it incredibly easy to load balance, scale, and maintain with very low memory footprints.

It is built around concepts similar to modern web frameworks:
- **File Based Routing**
- **Composables**
- **Error Boundaries**

## Installation

Install the package via bun, npm, or yarn:

```bash
bun add cordo
# or
npm install cordo
```

> [!NOTE]
> Cordo ships TypeScript source files directly. It runs natively on **Bun**, **Deno**, and **Node.js** (with native TypeScript support enabled).

## Configuration

Your primary configuration file is `cordo.config.ts`. Place it in the root of your project:

```ts
import { defineCordoConfig } from 'cordo/core'

export default defineCordoConfig({
  paths: {
    // The root directory for Cordo to search for routes
    root: './src',
    // Resolved relative to paths.root (writes to ./src/types/cordo.ts)
    types: './types/cordo.ts'
  },
  client: {
    // Your Discord App ID
    id: '123456789',
    publicKey: 'your-discord-public-key'
  }
})
```

See the **[Configuration Reference](/reference/cordo-config.md)** for all options.

## Your First Route

1. Create a `routes` folder inside your `paths.root` (e.g., `src/routes`).
2. Inside `routes`, create a `command` folder (`src/routes/command`).
3. Create a file named after your slash command (e.g., `ping.ts`).
4. Export a Cordo route handler as the default export:

```ts
// src/routes/command/ping.ts
import { defineCordoRoute } from 'cordo/core'
import { text } from 'cordo/components'

export default defineCordoRoute((i) => {
  i.render(
    text('Pong!')
  )
})
```

When a user executes the `/ping` slash command, Cordo routes the interaction directly to this file. Discord only shows the command once it is registered, see [Registering Commands](#registering-commands) below.

## Mounting Cordo

Mount Cordo once when your app starts. It loads your config and scans your routes:

```ts
import { Cordo } from 'cordo/core'

await Cordo.mountCordo()
```

Next, pass incoming interactions to Cordo. How you do that depends on your backend.

### Using Express (HTTP)

```ts
import express from 'express'
import { useWithExpress } from 'cordo/plugin/express'

const app = express()
const clientPublicKey = 'your-discord-public-key'

app.use(useWithExpress(clientPublicKey))
app.listen(5058, () => console.log('Cordo is running on port 5058'))
```

> [!WARNING]
> Do not register a body parser like `express.json()` in front of Cordo. Discord signs the raw request body, and Cordo needs it unchanged to verify the signature.

### Using Hono (HTTP)

```ts
import { Hono } from 'hono'
import { useWithHono } from 'cordo/plugin/hono'

const app = new Hono()
const clientPublicKey = 'your-discord-public-key'

app.route('/cordo', useWithHono(clientPublicKey))

export default app
```

### Using Discord.js

```ts
import { Client } from 'discord.js'
import { useWithDiscordJs } from 'cordo/plugin/djs'

const client = new Client({ intents: [] })
useWithDiscordJs(client)

client.login('your-bot-token')
```

## Registering Commands

Discord needs to know your commands before users can see them. Wrap the route with `defineCordoCommand` to describe the command:

```ts
// src/routes/command/ping.ts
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

Then add your bot token to the config (`client.token`) and call `Cordo.syncCommands()` after mounting:

```ts
await Cordo.mountCordo()
await Cordo.syncCommands()
```

`syncCommands()` replaces all of your app's global commands with the ones defined in your routes. Commands you registered some other way are removed. It's safe to run on every start: Cordo stores a hash of your commands in the [lockfile](/reference/lockfile.md) and skips the request if nothing changed.

See the **[Commands Reference](/reference/command.md)** for options, permissions and autocomplete.
