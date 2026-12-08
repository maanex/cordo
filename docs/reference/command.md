# Commands

`defineCordoCommand` declares a Discord Application Command (Slash Command, User Context Menu or Message Context Menu) right next to the route that handles it. Export it as the default export of a file in your `routes` directory:

```ts
// src/routes/command/lookup.ts
import { defineCordoCommand, defineCordoRoute } from 'cordo/core'
import { text } from 'cordo/components'

const route = defineCordoRoute((i) => {
  const query = i.command.options.query
  i.render(text(`You searched for: ${query}`))
})

export default defineCordoCommand({
  type: 'chat', // A slash command
  name: 'lookup',
  description: 'Look up a user or product in the database',
  options: [
    {
      type: 'string',
      name: 'query',
      description: 'The ID to search for',
      required: true
    }
  ],
  route
})
```

Cordo's router runs the attached `route` when the command is used. `Cordo.syncCommands(opts?: { maxRetries?: number })` registers all commands with Discord, replacing your app's global commands. It retries failed requests up to `maxRetries` times (default: 3). If your commands haven't changed since the last sync (Cordo keeps a hash in the lockfile), it skips the request, so it's safe to call on every start.

> [!IMPORTANT]
> To use `Cordo.syncCommands()`, you must configure `client.token` in your `cordo.config.ts`. Cordo requires your bot token to authenticate the API request that registers the commands to Discord.

## Fields

`defineCordoCommand` accepts:

- `type`: The type of command (`'chat'` for Slash Commands, `'user'` for User Context Menus, `'message'` for Message Context Menus, or `'entrypoint'` for Discord Activity Primary Entry Point commands).
- `name`: Optional. The name of the command (defaults to the route file name). Can be a string or a `LocalizedString` object (`{ default: '...', 'de': '...', ... }`).
- `description`: The description of the command (only valid for `'chat'` type). Can be a string or a `LocalizedString` object.
- `options`: An array of options/arguments the user must provide (e.g. strings, integers, user mentions).
- `defaultMemberPermissions`: A bitfield of permissions required to use the command by default.
- `nsfw`: Marks the command as age-restricted.
- `limitInstallTypes`: Limits where the command can be installed (`'guild'` or `'user'`).
- `limitContexts`: Limits where the command can be used (`'guild'`, `'dm'`, or `'group'`).
- `private`: If `true` (or a `(i: CordoInteraction) => boolean` function), the resulting interaction is automatically marked as ephemeral (private).
- `route`: The `CordoRoute` handler to execute when the command is invoked, or `'launch_activity'` for `'entrypoint'` commands.

## Subcommands & Subcommand Groups

`Cordo.syncCommands()` builds Discord subcommands and subcommand groups automatically from your folder structure under `routes/command/`:

- `routes/command/settings/notifications.ts` → `/settings notifications` (subcommand)
- `routes/command/settings/alerts/email.ts` → `/settings alerts email` (subcommand group `alerts`, subcommand `email`)

Each leaf file exports `defineCordoCommand({ type: 'chat', description: '...', options: [...], route })`. If you omit `name`, Cordo derives it from the filename.

## Command Options

Options in the `options` array configure the arguments users provide when running a chat command.

Supported option types:
- `'string'`: Text input. Supports `minLength`, `maxLength`, and `choices`.
- `'integer'`: Whole numbers. Supports `minValue`, `maxValue`, and `choices`.
- `'number'`: Floating-point numbers. Supports `minValue`, `maxValue`, and `choices`.
- `'boolean'`: True or false toggle.
- `'user'`: User mention.
- `'channel'`: Channel mention. Supports filtering by `channelTypes`.
- `'role'`: Role mention.
- `'mentionable'`: Any mentionable entity (users, roles).
- `'attachment'`: File attachment. Supports filtering by `fileTypes` (e.g. `['image', 'video']` or `['.json', '.png']`).

### Static Choices

For `'string'`, `'integer'`, or `'number'` options, you can provide a predefined list of static choices:

```ts
{
  type: 'string',
  name: 'difficulty',
  description: 'Select difficulty level',
  required: true,
  choices: [
    { name: 'Easy', value: 'easy' },
    { name: 'Medium', value: 'medium' },
    { name: 'Hard', value: 'hard' }
  ]
}
```

## Autocomplete

Instead of static choices, you can suggest choices as the user types by passing a function to `choices`. Cordo registers the option with `autocomplete: true` and calls your function on every keystroke. Discord shows at most 25 choices.

```ts
// src/routes/command/search.ts
import { defineCordoCommand, defineCordoRoute } from 'cordo/core'
import { text } from 'cordo/components'

const route = defineCordoRoute((i) => {
  const selectedTag = i.command.options.tag
  i.render(text(`Selected tag: ${selectedTag}`))
})

export default defineCordoCommand({
  type: 'chat',
  name: 'search',
  description: 'Search documentation tags',
  options: [
    {
      type: 'string',
      name: 'tag',
      description: 'The tag to search for',
      required: true,
      choices: async (query, i) => {
        // query is the string or number currently typed by the user
        // i is the raw interaction (i.guild_id, i.locale, i.member, ...)
        const tags = ['routing', 'components', 'interactions', 'localization', 'error-handling']

        const matching = tags.filter(tag => tag.toLowerCase().includes(query.toLowerCase()))

        // Return up to 25 choices
        return matching.slice(0, 25).map(tag => ({
          name: tag,
          value: tag
        }))
      }
    }
  ],
  route
})
```

### Handler Signature

```ts
type AutocompleteHandler<T extends string | number> = (
  value: T,
  i: CordoInteraction
) => Array<{ name: string | LocalizedString, value: T }> | Promise<Array<{ name: string | LocalizedString, value: T }>>
```

`T` is `string` for `'string'` options and `number` for `'integer'` and `'number'` options.

- **`value`**: The current value entered by the user for the focused option.
- **`i`**: The raw Discord interaction (`CordoInteraction`), e.g. `i.guild_id`, `i.locale`, `i.member` / `i.user`. It is not the route's `i`, as no route runs for autocomplete.
- **Return Value**: An array (or Promise resolving to an array) of `{ name, value }` objects.

### Localized Choice Names

Choice names can be localized with a `LocalizedString` object (`default` plus Discord locale keys). For autocomplete results, Cordo picks the translation matching the user's locale, falling back to `'en-US'` or the first available key:

```ts
choices: (query, i) => [
  {
    name: {
      default: 'Apple',
      'en-US': 'Apple',
      'de': 'Apfel',
      'fr': 'Pomme'
    },
    value: 'apple'
  },
  {
    name: {
      default: 'Orange',
      'en-US': 'Orange',
      'de': 'Orange',
      'fr': 'Orange'
    },
    value: 'orange'
  }
]
```

### Reusable Autocomplete Handlers

Autocomplete functions can be defined separately and reused across multiple commands:

```ts
// src/utils/autocompletes.ts
import { searchDatabase } from '../lib/db'

export async function countryAutocomplete(query: string) {
  const countries = await searchDatabase('countries', query)
  return countries.map(c => ({ name: c.name, value: c.code }))
}
```

```ts
// src/routes/command/shipping.ts
import { defineCordoCommand, defineCordoRoute } from 'cordo/core'
import { countryAutocomplete } from '../../utils/autocompletes'

export default defineCordoCommand({
  type: 'chat',
  name: 'shipping',
  description: 'Calculate shipping costs',
  options: [
    {
      type: 'string',
      name: 'country',
      description: 'Destination country',
      required: true,
      choices: countryAutocomplete
    }
  ],
  route: defineCordoRoute((i) => { /* ... */ })
})
```
