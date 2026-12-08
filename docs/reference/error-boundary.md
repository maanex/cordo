# Error Boundaries

An Error Boundary is a file named `error.ts` that catches errors thrown by the routes in its folder and all subfolders. It must `export default defineCordoErrorBoundary()`:

```ts
// src/routes/settings/error.ts
import { defineCordoErrorBoundary } from 'cordo/core'
import { text } from 'cordo/components'

export default defineCordoErrorBoundary((error, req) => {
  // If it's a specific database error, handle it here
  if (error.name === 'DatabaseTimeout') {
    return req.render(
      text('The database took too long to respond. Please try again in a moment.')
    )
  }

  // Otherwise, bubble it up to the next error boundary
  throw error
})
```

The handler receives the error and `req`, which works like the [`i` of a route](/reference/route.md). In it you can:
- **Render a fallback UI** with `req.render()`.
- **Report the error** to a monitoring tool like Sentry or PostHog.
- **Rethrow the error** to pass it to the next `error.ts` further up.

## Which boundary is used

Cordo looks for the nearest `error.ts`, starting in the folder of the route that threw and moving up one folder at a time. If there is none inside `routes`, Cordo's built-in fallback handles the error.

The search starts at the folder of the route whose code threw:
- **`goto`**: an error in the route a `goto` opened is searched from that route's folder. This holds even if that route ran another `goto` before throwing: a `PaymentError` thrown in `shop/checkout.ts` after `await req.goto('/cart/summary')` still goes to `shop/error.ts`, not `cart/error.ts`.
- **`run`**: a `run` doesn't change the current route, so an error in a run route is searched from the route that started the run, with that route's params in `req`.

## Background runs

Errors from a `run` without `wait: true` happen in the background, after the interaction may already be answered. Error boundaries still receive them, but `req.render()`, `req.ack()` and `req.prompt()` do nothing for these errors, so a background failure never replaces what the user sees.
