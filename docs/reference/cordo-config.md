# Configuration (`cordo.config.ts`)

The `cordo.config.ts` file is the central configuration hub for your Cordo application. It defines where your files are located, how Cordo should interact with Discord, and global behavioral overrides for routing and error handling.

Cordo reads this file from the root of your project (or from the `CORDO_CONFIG_PATH` environment variable, if set) when you call `await Cordo.mountCordo()`. Anything you leave out falls back to a default.

> [!TIP]
> **Dynamic Overloading**
> You can pass an override configuration directly into the mount function to dynamically overload settings (such as injecting environment variables):
> ```ts
> await Cordo.mountCordo({
>   client: { id: process.env.DISCORD_CLIENT_ID }
> })
> ```

## Options

### `paths`
Defines the file structure of your app. `routes`, `lockfile`, and `types` are all resolved **relative to `paths.root`**.
- `root`: The base directory Cordo searches within (defaults to `.`).
- `routes`: The folder where your route handlers live (defaults to `./routes`).
- `lockfile`: Where the `cordo.lock` file is generated (defaults to `./cordo.lock`).
- `types`: Where the generated TypeScript routes file is saved (defaults to `null` / disabled, e.g., `./types/cordo.ts` when `root` is `./src`).

### `defaults`
- `commandRoutePrefix`: The folder inside `routes` where command routes live (defaults to `'command'`).

### `client`
Defines your Discord application credentials.
- `id`: Your Discord Application ID.
- `publicKey`: Your Discord Public Key (used for verifying incoming HTTP interactions).
- `token`: Your Discord Bot Token (used to authenticate API calls like syncing commands).

### `headless`
In headless mode (set to `true`), Cordo only renders components. It still reads this config file, but doesn't read your routes or the lockfile, and doesn't write the lockfile or generate types. See [Headless Mode](/advanced/headless-and-integrations.md#headless-mode).

### `logger`
Where Cordo writes its logs (warnings, errors, command sync progress). Defaults to `console`.

Any logger with `debug`, `info`, `warn` and `error` methods works as is, no adapter needed. That includes [consola](https://github.com/unjs/consola), [winston](https://github.com/winstonjs/winston), [pino](https://github.com/pinojs/pino), bunyan, log4js and loglevel. Cordo always passes a single, already formatted string.

```ts
import { defineCordoConfig } from 'cordo/core'
import { consola } from 'consola'

export default defineCordoConfig({
  logger: consola.withTag('cordo')
})
```

To silence Cordo entirely, pass a logger that does nothing, or use `omitWarnings` to hide specific warnings.

### `omitWarnings`
An array of specific warnings that Cordo should suppress. Use this carefully. Available flags:
- `'customIdOverride'`: Suppresses warnings when assigning an explicit `custom_id` alongside existing action handlers (which causes them not to fire).
- `'headlessCustomIdGeneration'`: Suppresses warnings about generating unusable custom IDs in headless mode.
- `'placeholderTextAppearance'`: Suppresses warnings when Cordo auto-fills required text fields (like empty labels).

Cordo keeps your components within [Discord's limits](https://docs.discord.com/developers/components/reference) and warns whenever it has to change something:
- `'truncatedText'`: A text was too long and was cut off, e.g. a button label over 80 characters, or more than 4000 characters of text in one message.
- `'truncatedList'`: A list was too long and the rest was left out, e.g. more than 25 select options, or more than 40 components in one message.
- `'clampedValue'`: A number was outside the allowed range and was moved into it, e.g. `max_values` higher than the number of options.
- `'longUrl'`: A URL is longer than 512 characters. It is kept as is, because a cut-off URL would be broken, so Discord will reject the message.
- `'invalidCustomId'`: A `custom_id` was too long, empty or used twice. Overridden ids are cut to 100 characters. Generated ids that are too long, empty ids and duplicates are replaced with ids that do nothing when clicked.
- `'invalidColor'`: A color could not be read and was left out.
- `'invalidLayout'`: Components were arranged in a way Discord doesn't allow, and Cordo rearranged them, e.g. a row with more than 5 buttons was split, or a section without accessory was rendered as plain text.
- `'unsupportedAttribute'`: An attribute isn't supported where the component is used, e.g. `disabled` on a select in a modal, and was left out.
- `'invalidComponent'`: A component is invalid and Cordo can't fix it, e.g. a radio group with fewer than 2 options. Discord will reject it.

### `upstream`
Defines connection settings to Discord's API.
- `baseUrl`: Defaults to `https://discord.com/api/v10`.
- `autoDeferMs`: If a route doesn't respond within this timeframe in milliseconds (defaults to `50`), Cordo automatically sends a deferral request to Discord to prevent the interaction from timing out. Set to `0` to disable.

### `functDefaultFlags`
Sets global default flags for [`goto`](/guide/interactions-and-state.md#goto-route-options) (`asReply`, `private`, `disableComponents`) and [`run`](/guide/interactions-and-state.md#run-route-options) (`wait`, `continueOnError`, `privateErrorMessage`). All flags default to `false`.

```ts
export default defineCordoConfig({
  functDefaultFlags: {
    run: {
      // If a run fails, only the user who clicked sees the error,
      // instead of it replacing the public message
      privateErrorMessage: true
    }
  }
})
```

### `hooks`
Lifecycle interceptors (`onRawInteraction`, `onBeforeHandle`, `onBeforeRespond`, `onAfterRespond`, `onNetworkError`, `transformCommandName`, `transformUserFacingText`, `captureUnroutableErrors`, `captureUnhandledErrors`). Return `null` from non-transform hooks to stop processing at that point.

See **[Lifecycle Hooks](/advanced/hooks.md)** for full signatures, context types, and examples.
