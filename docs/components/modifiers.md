# Modifiers

Modifiers change a whole response instead of a single component. Pass them to `i.render()` next to your components. For the built-in modifiers, where in the list they appear doesn't matter.

```ts
import { button, disableAllComponents, text } from 'cordo/components'
import { goto } from 'cordo/functions'

i.render(
  text('This offer has expired.'),
  button().label('Claim').onClick(goto('claim')),
  disableAllComponents()
)
```

Each modifier applies once per response. Passing the same one twice has no extra effect.

## `disableAllComponents(disable?)`

Disables every button, select and menu item in the response. Useful for pages that show an expired or finished state. `disableAllComponents(false)` does nothing, so you can pass a condition:

```ts
i.render(
  ...components,
  disableAllComponents(poll.closed)
)
```

`goto(route, { disableComponents: true })` adds this modifier to the target route's response.

*Limits: Discord doesn't allow disabling components in a modal. There they stay enabled, with an `unsupportedAttribute` warning.*

## `enforcePrivateResponse()`

Makes the response ephemeral (only visible to the user who triggered it), no matter what the funct or command says. See [Private Responses](/cookbook/private-responses.md) for when this takes effect.

## Debugging

These are meant for development:

- `debugPrint()`: Logs the final JSON sent to Discord.
- `debugRoute()`: Adds the current route as small text at the bottom of the response.
- `debugIdToLabel()`: Replaces the label of every button and menu item with its `custom_id`. See [Custom IDs](/advanced/custom-ids.md) to read them.

```ts
i.render(
  ...components,
  debugRoute()
)
```

## Writing your own

`Extend.createModifier()` creates a modifier from a name and one or more hooks. The name keeps it from applying twice.

```ts
import { Extend } from 'cordo/components'

export function uppercaseButtons() {
  return Extend.createModifier({
    name: 'uppercase-buttons',
    hooks: {
      afterRender: (components) => {
        // ...walk the rendered JSON and change button labels
        return components
      }
    }
  })
}
```

The hooks run in this order:

| Hook | Receives | Use it to |
|---|---|---|
| `beforeRouteResponse(response, i, opts)` | The `i.render()` list, the raw interaction, and the response options (`isPrivate`, `asReply`, `disableComponents`) | Change how the response is sent, by changing `opts` |
| `onRender(component)` | Each top-level component that comes *after* the modifier in the list, before it is rendered | Change single components |
| `beforeRender(components)` | All top-level components, after loose buttons and selects were packed into rows | Add, remove or reorder components |
| `afterRender(json)` | The rendered Discord JSON | Change the final payload |

`beforeRouteResponse` only runs for route responses. The other hooks also run when you render components yourself with `Extend.renderComponentList()`.
