# Extending Internals

Cordo abstracts away much of Discord's raw API, but sometimes you need to dig under the hood. Cordo exports various `Extend` namespaces containing powerful internal utilities.

## `Extend.runInCordoContext`

Cordo heavily relies on AsyncLocalStorage to keep track of the current interaction context without passing it explicitly to every function. If you are doing advanced asynchronous work or spawning background tasks that need to act as if they were running inside a route, you can wrap them in this context.

```ts
import { Extend, type CordoInteraction } from 'cordo/core'

function backgroundWorker(interaction: CordoInteraction) {
  Extend.runInCordoContext(() => {
    // Inside this callback, all of Cordo's internal state management
    // (like custom_id compression, locale handling, etc.) will work 
    // as if it was running inside a normal route handler.
  }, {
    invoker: interaction
  })
}
```

Note that calling `runInCordoContext` is **not required** if you don't need interaction-specific functionality (like responding) or if you are running in `headless` mode. Code running outside a context will automatically fall back to using the global configuration.

## Global Config Access

You can read the active global configuration anywhere using [`Cordo.getConfig()`](/reference/cordo.md#cordo-getconfig):

```ts
import { Cordo } from 'cordo/core'

const config = Cordo.getConfig()
if (config) {
  console.log('Bot ID:', config.client.id)
}
```

## Component Compilation & Inspection

`Extend` from `cordo/components` exposes the lower-level helpers Cordo uses to render and validate component trees:

```ts
import { Extend, container, text } from 'cordo/components'

// Compile a single component into Discord API JSON
const single = Extend.renderComponent(container(text('Hello')), null)

// Compile a list of components (auto-packs rows, merges adjacent text, runs modifiers)
const rawComponents = Extend.renderComponentList([
  container(text('Hello')),
], null)

// Enforce Discord's message/modal limits (40 components, 4000 total chars, unique custom_ids)
const safeForMessage = Extend.enforceMessageLimits(rawComponents)
```

Other helpers on `Extend` from `cordo/components`:
- `Extend.enforceModalLimits(modalJson)`: Enforces Discord's modal limits (1–5 components, unique `custom_id`s).
- `Extend.isComponent(value)`: Type guard checking if a value is a `CordoComponent`.
- `Extend.readComponent(component)`: Reads a component's internal metadata (`nativeName`, `nativeType`, `visible`, `attributes`, `render`).
- `Extend.createComponent` / `Extend.createModifier`: Covered in [Custom Components](/advanced/custom-components.md) and [Modifiers](/components/modifiers.md#writing-your-own).

## Funct ID Compression

Cordo's lockfile compresses route paths down to a 3-character ID to fit within Discord's `custom_id` limit. If you are building custom `CordoComponent` wrappers or interacting with raw interactions, you might need to compress or parse these IDs manually.

```ts
import { Extend } from 'cordo/functions'

// Compressing a Funct to a string ID
// e.g. "goto('settings')" -> "b00" (or whatever ID is in the lockfile)
const compressedId = Extend.toCustomId(goto('settings'))

// Parsing a compressed string ID back into its Functs and values
const parsed = Extend.parseCustomId(compressedId)
```
