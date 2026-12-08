# Custom Components

> [!WARNING]
> Using `Extend.createComponent()` and `value()` directly is not recommended. They skip the checks and conveniences of the built-in components, and you are responsible for producing JSON that Discord accepts. To make your own components, [wrap the built-in ones](/cookbook/reusable-components.md) instead. This page explains these functions for the rare cases where that isn't enough, and for working on Cordo itself.

## `Extend.createComponent(type, render)`

Creates a component. `type` is the Discord component it renders as (one of `Extend.ComponentType`'s keys), and `render` returns its Discord JSON. Spread the result into an object to add your own modifier methods, the same way the built-in components do:

```ts
import { Extend } from 'cordo/components'

export function statusBadge(status: 'online' | 'offline') {
  let note: string | undefined

  const out = {
    ...Extend.createComponent('TextDisplay', ({ attributes }) => ({
      type: Extend.ComponentType.TextDisplay,
      content: [
        attributes.compact ? '' : '**Status:** ',
        status === 'online' ? '🟢 online' : '🔴 offline',
        note ? ` (${note})` : ''
      ].join('')
    })),

    note: (text: string) => {
      note = text
      return out
    }
  }

  return out
}
```

`render` receives:
- `hirarchy`: The types of the parent components, nearest first, e.g. `['Section', 'Container']`. Use it to render differently depending on where the component is placed, like `image()` does in a gallery.
- `attributes`: The component's [attributes](/guide/components.md#attributes), merged with those of its parents.

Return `null` to render nothing. Every component you create also gets `.visible()` and `.attributes()`, so `statusBadge('online')` could be configured with `container(...).attributes({ compact: true })`.

To render child components, call `Extend.renderComponentList(children, 'YourType', hirarchy, attributes)` inside `render`. Cordo then packs loose buttons into rows and applies modifiers for them, like it does in a `container()`.

## `value(text)`

`value()` from `cordo/functions` is a funct that doesn't do anything when the component is used. It stores a string in the component's `custom_id`, next to the other functs. Cordo uses it for `as()` ids and select option values.

You can add one to any component's functs, and read it back from the raw `custom_id`:

```ts
import { button } from 'cordo/components'
import { goto, value, Extend } from 'cordo/functions'

// when rendering
button()
  .label('Buy')
  .onClick(goto('shop/checkout'), value('campaign-summer'))

// in shop/checkout.ts
const { values } = Extend.parseCustomId(i.rawInteraction.data.custom_id)
// values: ['campaign-summer']
```

To build a `custom_id` for a custom component, pass functs and values to `Extend.toCustomId([...])`. Values count towards the 100 character limit like route params do. See [Custom IDs](/advanced/custom-ids.md).

Prefer route params (e.g. `goto('shop/premium')` for a `shop/[item]` route) for data the next route needs: they show up in `i.params`. Use `value()` for data that isn't part of where the user goes.
