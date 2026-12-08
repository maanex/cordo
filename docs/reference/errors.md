# Errors (`cordo/errors`)

## `CordoError`

The base class of all of Cordo's errors. Extend it for your own errors, to give them a name and a message that can be shown to users:

```ts
import { CordoError } from 'cordo/errors'

export class OutOfStockError extends CordoError {
  constructor(item: string) {
    super('Out of stock', `${item} is sold out.`)
  }
}
```

- `new CordoError(name: string, message: string)`
- `.render()`: Returns a `container()` with the name as a heading and the message below it, ready for `req.render()` in an [error boundary](/reference/error-boundary.md):

```ts
// src/routes/error.ts
import { defineCordoErrorBoundary } from 'cordo/core'
import { CordoError } from 'cordo/errors'

export default defineCordoErrorBoundary((error, req) => {
  if (error instanceof CordoError)
    return req.render(error.render())
  throw error
})
```

If no error boundary handles an error, it goes to the [`captureUnhandledErrors`](/reference/cordo-config.md#hooks) hook if you set one. Otherwise Cordo logs a `CordoError`, and rethrows any other error.

## Built-in errors

All of these extend `CordoError`. Check for them with `instanceof`: their `name` is meant for display and doesn't always match the class name.

| Error | Thrown when |
|---|---|
| `RouteAssumptionFailedError` | [`assertCordoRequest`](/reference/route.md#request-data) finds a request that doesn't match. Has `request` and `assumptions`. |
| `MissingContextError` | Cordo needs its config or an interaction but has none, e.g. calling Discord's API without `client.token`. Has `description`. |
| `NotMountedError` | `Cordo.triggerInteraction()` or `Cordo.registerConstants()` is called before `Cordo.mountCordo()`. |
| `HeadlessModeError` | Something that needs routing is called in [headless mode](/advanced/headless-and-integrations.md). |
| `PluginConfigurationError` | An integration is set up wrong, e.g. `useWithExpress()` without a public key. |
| `InvalidIdError` | An internal id is out of range. |
| `RouteNotFoundError` | Not thrown by Cordo itself. Throw it from your routes for a missing page. Has `path`. |
