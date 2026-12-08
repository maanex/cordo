# Components Concept

Cordo completely abstracts away Discord's raw component JSON payload. Instead of managing `custom_id`s, `action_rows`, array packing, and string constraints manually, Cordo provides a **declarative, composable Component API**.

Whenever you want to show UI to a user, you pass components into `i.render()`.

## Declarative UI

Cordo components are built using a fluent builder pattern. You initialize a component (like `button()`) and chain modifiers onto it to define its state.

```ts
import { button } from 'cordo/components'
import { goto } from 'cordo/functions'

// A button that is styled red, has a label, and triggers a route when clicked
button()
  .label('Dangerous Action')
  .style('danger')
  .onClick(goto('admin/delete'))
```

When you pass this into `i.render()`, Cordo automatically translates this chain into the exact JSON format that Discord's API requires.

## Auto-Layout

Discord has strict limits on how components can be arranged (e.g., at most 5 buttons per row and 40 components per message). Cordo abstracts this away. You simply pass a flat array of components into `i.render()`, and Cordo's auto-packer automatically bins them into valid Action Rows for you.

If you need explicit control over the layout, Cordo provides structural components like `container`, `row`, and `spacer` to force specific groupings or visual breaks.

## Conditional Rendering

A very common pattern in Cordo is conditionally hiding components without writing massive `if/else` trees. Every Cordo component has a `.visible(boolean)` modifier.

```ts
i.render(
  text('Welcome to the admin panel!')
    .visible(isAdmin),
    
  button()
    .label('Dangerous Action')
    .style('danger')
    .visible(isAdmin)
)
```

If `.visible(false)` is passed, Cordo skips rendering that component entirely.

## Attributes

Every component also has `.attributes(attrs: Record<string, any>)`. Attributes aren't sent to Discord. They are passed down the component tree instead: each component sees its own attributes merged with those of all its parents, its own taking priority.

`text()` passes its attributes on to the [`transformUserFacingText`](/cookbook/localization.md) hook, which makes them a good fit for variables in translations:

```ts
i.render(
  container(
    text('=welcome_back'),
    text('=unread_messages')
  ).attributes({ name: i.user.data.username, count: unread })
)
```

Both texts receive `name` and `count`. See [Localization](/cookbook/localization.md#passing-variables) for the hook side.

## Modals & Prompts

Most components are rendered into the chat with `i.render()`. Popup forms are opened with `i.prompt(modal(...))` instead. Components inside a modal take their label and description through `.withLabel()` and `.withDescription()`. See [Inputs & Modals](/components/inputs-modals.md).

> [!TIP]
> See the **Components** sidebar section for detailed reference pages on Buttons, Selects, Inputs, and Structural components!
