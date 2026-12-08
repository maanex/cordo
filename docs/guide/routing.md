# File Based Routing

For each interaction flow, Cordo keeps track of a "route"—the Discord app equivalent of a web URL. Everything you do with Cordo revolves around navigating to different routes.

## The Entry Points (`command/`)

As an entry point, your application will always use `command/...` routes.

- A slash command `/foo` uses the route `command/foo` (and its handler lives at `routes/command/foo.ts`).
- A slash command with a subcommand `/foo bar` uses the route `command/foo/bar` (`routes/command/foo/bar.ts`).
- Context commands are converted to lowercase, spaces replaced with `-`, and all other non-word characters removed. For example: `Add user :3` becomes the route `command/add-user-3`.

## Route Parameters

You can capture dynamic data in your routes using parameter brackets `[paramName]`. 

For example:
- `routes/profile/[userid]/index.ts` matches `profile/12345678`
- `routes/profile/[userid]/friendlist.ts` matches `profile/12345678/friendlist`

Inside the route handler, you access these parameters via `i.params`:

```ts
import { defineCordoRoute } from 'cordo/core'
import { text } from 'cordo/components'

export default defineCordoRoute((i) => {
  const userId = i.params.userid
  
  i.render(
    text(`Viewing profile for user ID: ${userId}`)
  )
})
```

A single `[parameter]` captures a single string until the end of the route string or until the next forward slash.

## Changing Routes

There are two ways to switch routes:

- **From a route**: `return i.goto('error/unauthorized')` hands the interaction to another route, e.g. to [gate a page behind permissions](/cookbook/patterns.md#admin-permission-gates).
- **From a component**: attach a `goto` funct to a button or select, and Cordo switches routes when it is used:

```ts
import { defineCordoRoute } from 'cordo/core'
import { button, text } from 'cordo/components'
import { goto } from 'cordo/functions'

export default defineCordoRoute((i) => {
  i.render(
    text('Would you like to see more?'),
    button()
      .label('See more')
      .onClick(goto('./more-details'))
  )
})
```

Functs like `goto` are covered in [Interactions & State](/guide/interactions-and-state.md).

> [!TIP]
> **Relative Paths:**
> All routes in Cordo support relative paths! You can use `absolute/routes`, `./relative`, and `../upwards` just like you're used to from a filesystem. `..` is only allowed at the beginning of a route path, so dynamic segments like `shop/category/${id}` cannot accidentally traverse upwards.
>
> Don't start a path with a dynamic value, like `${id}/info`: if `id` starts with `.` or `..`, the path becomes relative.

## Index Routes & File Discovery

Cordo scans your `routes` directory recursively for `.ts`, `.mts`, `.js`, and `.mjs` files:

- **`index.ts`**: Acts as the default route for its folder (e.g., `routes/settings/index.ts` matches `settings`).
- **Helper files**: Any file whose default export is not a `defineCordoRoute`, `defineCordoCommand`, or `defineCordoErrorBoundary` is skipped by the router. Note that Cordo still imports every matching file during `mountCordo()` to inspect its default export, so keep helper modules free of unexpected top-level side effects (or store them outside `routes/`).

## Error Boundaries

If an error is thrown during a route handler, Cordo leverages Error Boundaries (`error.ts` files) to catch it. The framework traverses upwards through your directory tree to find the nearest boundary to safely handle the exception.

For detailed information on how to define these files and handle errors gracefully, see the **[Error Boundaries Reference](/reference/error-boundary.md)**.
