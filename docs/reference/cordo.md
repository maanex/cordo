# Cordo API (`cordo/core`)

The `Cordo` object exported from `cordo/core` is the main entry point for mounting the framework, syncing commands, registering constants, and feeding interactions into Cordo.

```ts
import { Cordo } from 'cordo/core'
```

## `Cordo.mountCordo(configOverrides?)`

Reads `cordo.config.ts` (or the path in `CORDO_CONFIG_PATH`), merges any optional `configOverrides`, scans your `routes` directory, syncs the [lockfile](/reference/lockfile.md), and writes [generated types](/reference/typegen.md) if `paths.types` is set.

```ts
await Cordo.mountCordo({
  client: {
    id: process.env.DISCORD_CLIENT_ID,
    publicKey: process.env.DISCORD_PUBLIC_KEY,
    token: process.env.DISCORD_BOT_TOKEN
  }
})
```

In [headless mode](/advanced/headless-and-integrations.md#headless-mode) (`headless: true`), Cordo still reads `cordo.config.ts`, but skips the routes, the lockfile and the generated types.

## `Cordo.syncCommands(opts?)`

Registers all commands defined with [`defineCordoCommand`](/reference/command.md) as global Discord Application Commands, replacing any previously registered global commands. Requires `client.id` and `client.token` in your config.

- `opts.maxRetries`: Number of retries on failed HTTP requests (default: `3`). Rate limits (`429`) are waited out automatically.

Cordo stores a SHA-256 hash of the command definitions in the [lockfile](/reference/lockfile.md) and skips the API call when nothing has changed, so it is safe to call on every startup.

## `Cordo.registerConstants(constants)`

Registers frequently used route parameter strings in the [lockfile](/reference/lockfile.md) lookup table (`[lut]`). Instead of writing the full string into a component's 100-character `custom_id`, Cordo stores a 3-character reference.

```ts
await Cordo.mountCordo()
await Cordo.registerConstants(['premium-membership', 'playstation', 'nintendo-switch'])
```

- Call after `mountCordo()` and before rendering components that use these values.
- Values of 3 characters or fewer are skipped, as they wouldn't save space.
- Constants are appended to the lockfile and never removed, so components on older messages continue to decode.
- Throws `NotMountedError` if called before mounting, or `HeadlessModeError` in headless mode.

See [Custom IDs](/advanced/custom-ids.md#arguments) for how constants are encoded.

## `Cordo.triggerInteraction(interaction, opts?)`

Feeds a raw Discord `APIInteraction` into Cordo's router. The built-in Express, Hono, and discord.js plugins all call this internally.

- `interaction`: Raw Discord interaction object.
- `opts.httpCallback(payload)`: Optional. Called once with the initial response payload for HTTP integrations; subsequent responses (and all responses without `httpCallback`) are sent via Discord's REST API.

Returns a `Promise<void>` that resolves once the interaction and all its responses have finished. Throws `NotMountedError` or `HeadlessModeError` immediately if Cordo cannot route; all runtime errors after that are handled and logged internally. See [Custom Integrations](/advanced/headless-and-integrations.md#custom-integrations) for a complete example.

## `Cordo.respondToRawInteraction(i, payload, opts?)`

Sends a raw Discord interaction response payload for a `CordoInteraction`. Useful inside [lifecycle hooks](/advanced/hooks.md) such as `onBeforeHandle` when you want to answer an interaction directly and return `null` to skip routing.

- `payload`: A Discord interaction response object, or `null` to defer/acknowledge the interaction.
- `opts.ephemeral`: Optional `boolean` flag when deferring.

## `Cordo.getConfig()`

Returns the active global `ParsedCordoConfig` (or `null` before `mountCordo()` has been called).
