# Structure & Layout

Cordo's structural components map directly to Discord's **Components V2** specification. Rather than just being logical wrappers, these compile down into native Discord JSON layout nodes (like Containers, Sections, and Action Rows).

## `container()`

Maps to Discord's **Container** (`Type 17`).

Containers are used to group components together visually or apply properties in bulk. In Discord V2, containers natively support styling.

```ts
import { container, text, button } from 'cordo/components'

container(
  text('Admin Danger Zone').size('h2'),
  button().label('Delete User').style('danger')
)
  .accentColor('#ff0000') // Native Discord container styling
  .spoiler() // Hides the entire container behind a spoiler blur
```

**Modifiers**:
- **Components**: Pass child components as arguments `container(...children)`.
- `.accentColor(color: string | number)`: Applies a colored accent bar to the container. Accepts `'#rrggbb'`, `'#rgb'` (the `#` is optional) or a number from `0x000000` to `0xFFFFFF`. Anything else is left out with an `invalidColor` warning.
- `.spoiler(val?: boolean)`: Wraps the container in a spoiler warning.

## `section()`

Maps to Discord's **Section** (`Type 9`).

Shows up to 3 texts next to an accessory: a button, an overflow menu or an image (`thumbnail`).

```ts
import { section, text, button } from 'cordo/components'

section(
  text('**My Item**'),
  text('Some details about it')
).decorate(
  button().label('Edit')
)
```

**Modifiers**:
- `.decorate(component)`: Sets the accessory. Discord requires one: a section without accessory is rendered as plain text, with an `invalidLayout` warning.

## `collapsible()` & `collapsibleItem()`

Map to Discord's **Collapsible** (`Type 24`) and its items.

A list of items the user can click to show or hide the components inside them. Each item can hold rows, buttons, selects, texts, sections, galleries and separators. Loose buttons and selects are packed into rows, like in a container.

```ts
import { collapsible, collapsibleItem, text, button } from 'cordo/components'

collapsible(
  collapsibleItem(text('Some details')).label('Details'),
  collapsibleItem(
    text('Danger zone'),
    button().label('Reset').style('danger')
  )
    .label('Settings')
    .description('Change things')
    .open()
)
```

**Modifiers** of `collapsibleItem()`:
- **Components**: Pass the content as arguments: `collapsibleItem(...children)`.
- `.label(text: string)`: The text to click on. Without one, Cordo uses a placeholder and warns with `placeholderTextAppearance`.
- `.description(text: string)`: A smaller text below the label.
- `.open(val?: boolean)`: Makes the item start out open.

Items without visible components are left out, and a collapsible without any items is not rendered. A `collapsibleItem()` used on its own is wrapped in a collapsible, with an `invalidLayout` warning.

## `spacer()` & `divider()`

Map to Discord's **Separator** (`Type 14`).

Native components used to add physical layout space or a visual dividing line between components in the UI flow.

```ts
import { button, spacer, divider } from 'cordo/components'

i.render(
  button().label('Top Button'),
  spacer().size(2), // Adds empty vertical space
  divider(),        // Renders a visual dividing line
  button().label('Bottom Button')
)
```

**Modifiers**:
- `.size(size: number)`: Determines the thickness/amount of space added.

## `row()`

Maps to Discord's **ActionRow** (`Type 1`).

While Cordo's auto-packer handles Action Rows for you automatically by binning buttons and selects into rows of 5, you can use `row()` to force specific components into the *same* physical Action Row. 

A row holds up to 5 buttons (overflow menus count as buttons) or a single select. If you pass more, Cordo splits them into multiple rows in their original order and warns with `invalidLayout`.

```ts
import { row, button } from 'cordo/components'

row(
  button().label('Left'),
  button().label('Right')
)
```
