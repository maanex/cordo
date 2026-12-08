# Advanced Patterns

These patterns describe architectural best practices for building robust and resilient Cordo applications.

## Admin & Permission Gates

You can use Route-level redirects to easily gate commands or settings panels behind permissions. By checking permissions immediately, you prevent unauthorized users from ever seeing the restricted UI.

```ts
// src/routes/admin/index.ts
import { defineCordoRoute } from 'cordo/core'
import { text } from 'cordo/components'

export default defineCordoRoute((i) => {
  // If the user isn't an admin, kick them out before rendering anything
  if (!userIsAdmin(i.user.id)) {
    return i.goto('error/unauthorized')
  }

  i.render(
    text('Welcome to the admin dashboard!')
  )
})
```

## Modal → Mutation → Refresh

For actions that need user input before mutating state (see [Interactions & State](/guide/interactions-and-state.md) for the basic button `run` + `goto('.')` flow), open a modal from your UI route and chain `run()` + `goto()` on `.onSubmit()`:

```ts
// src/routes/profile/edit-bio.ts (opens the modal)
import { defineCordoRoute } from 'cordo/core'
import { modal, textInput } from 'cordo/components'
import { goto, run } from 'cordo/functions'

export default defineCordoRoute((i) => {
  i.prompt(
    modal(
      textInput()
        .as('bio')
        .withLabel('Your bio')
        .size('multi')
        .required()
    )
      .title('Edit Profile')
      .onSubmit(
        run('./save-bio', { wait: true }),
        goto('.')
      )
  )
})
```

```ts
// src/routes/profile/save-bio.ts (headless mutation)
import { assertCordoRequest, defineCordoRoute } from 'cordo/core'

export default defineCordoRoute(async (i) => {
  assertCordoRequest(i, { location: 'guild', source: 'modal' })
  const bio = String(i.selected.get('bio') ?? '')

  await db.setBio(i.user.id, bio)
  i.locals.set('toast', 'Bio updated!')
})
```

Because `onSubmit` runs `./save-bio` and then `goto('.')`, the profile page re-renders with the updated bio and can read `i.locals.get('toast')` to show a confirmation banner.

## The Global Error Boundary & Analytics

You can define a root `error.ts` in your `src/routes/` folder. This acts as the ultimate catch-all for any unhandled exceptions in your application. It's the perfect place to log metrics to an external provider (like PostHog, Sentry, or Datadog) before showing a generic apology to the user.

```ts
// src/routes/error.ts
import { defineCordoErrorBoundary } from 'cordo/core'
import { container, text } from 'cordo/components'
import { myAnalyticsTracker } from '../lib/analytics'

export default defineCordoErrorBoundary((error, req) => {
  // 1. Log the error to your analytics provider
  myAnalyticsTracker.captureException(error, {
    route: req.routePath,
    user: req.user?.id
  })
  
  // 2. Render a generic error state to the user
  req.render(
    container(
      text('Something went wrong!')
        .size('h2'),
      text('We have logged this issue and our team will look into it.')
    )
  )
})
```
