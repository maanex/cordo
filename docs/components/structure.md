# Structure & Layout

Structural components group and arrange other components. Each one compiles to a native Discord layout component.

## `container(...children)`

Groups components into a box, which can have a colored accent bar.

```ts
import { container, text, button } from 'cordo/components'

container(
  text('Admin Danger Zone').size('h2'),
  button().label('Delete User').style('danger')
)
  .accentColor('#ff0000')
  .spoiler()
```

**Modifiers**:
- `.accentColor(color: string | number | null)`: Applies a colored accent bar to the container. Accepts `'#rrggbb'`, `'#rgb'` (the `#` is optional) or a number from `0x000000` to `0xFFFFFF`. `null` removes it.
- `.spoiler(val?: boolean)`: Hides the container behind a spoiler blur.

*Discord component: **Container** (`Type 17`).*

*Limits: An accent color that can't be read is left out with an `invalidColor` warning.*

## `section(...texts)`

Shows up to 3 texts between two accessories: a leading [`image()`](/components/typography-media.md#image-url) before the text, and a trailing button, overflow menu or image after it. Either accessory can be left out, but at least one is needed.

```ts
import { section, text, button, image } from 'cordo/components'

section(
  text('**My Item**'),
  text('Some details about it')
)
  .leading(image('https://example.com/icon.png').size('small'))
  .trailing(button().label('Edit'))
```

Text wraps around the trailing accessory instead of being kept in a column beside it. This does not apply to the leading accessory.

**Modifiers**:
- `.leading(image)`: Sets the accessory shown before the text. Only images are allowed.
- `.trailing(component)`: Sets the accessory shown after the text: a button, an overflow menu or an image.
- `.decorate(component)`: Same as `.trailing()`.

*Discord component: **Section v2** (`Type 29`). Cordo no longer renders the deprecated Section v1 (`Type 9`).*

*Limits: Discord requires an accessory. A section without one is rendered as plain text, with an `invalidLayout` warning. If the message runs out of components, the leading accessory is kept before the trailing one.*

## `collapsible(...items)` & `collapsibleItem(...children)`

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
- `.label(text: string)`: The text to click on.
- `.description(text: string)`: A smaller text below the label.
- `.open(val?: boolean)`: Makes the item start out open.

*Discord component: **Collapsible** (`Type 24`) and its items.*

*Limits: An item without a label gets a placeholder, with a `placeholderTextAppearance` warning. Items without visible components are left out, and a collapsible without any items is not rendered. A `collapsibleItem()` used on its own is wrapped in a collapsible, with an `invalidLayout` warning.*

## `spacer()` & `divider()`

`spacer()` adds empty space between components, `divider()` a visible dividing line.

```ts
import { button, spacer, divider } from 'cordo/components'

i.render(
  button().label('Top Button'),
  spacer().size('large'),
  divider(),
  button().label('Bottom Button')
)
```

**Modifiers**:
- `.size(size: 'small' | 'large')`: Sets the amount of vertical padding around the separator (Discord's `spacing`: `small` = 1, `large` = 2). Does not change the line's thickness. If omitted, Discord's default (`small`) is used.

*Discord component: **Separator** (`Type 14`).*

## `collection(...components)`

Groups components without adding anything to the layout. It returns them as a plain array, so a helper can return several components at once. Structural components like `container()` accept it as a child directly. In `i.render()`, spread it:

```ts
import { collection, text, divider } from 'cordo/components'

const header = (title: string) => collection(
  text(title).size('h2'),
  divider()
)

i.render(
  ...header('Settings'),
  text('Pick a category below.')
)
```

## `row(...components)`

Cordo packs loose buttons and selects into rows for you. Use `row()` to force components into the *same* row.

```ts
import { row, button } from 'cordo/components'

row(
  button().label('Left'),
  button().label('Right')
)
```

*Discord component: **ActionRow** (`Type 1`).*

*Limits: A row holds up to 5 buttons (overflow menus count as buttons) or a single select. If you pass more, Cordo splits them into multiple rows in their original order and warns with `invalidLayout`.*
