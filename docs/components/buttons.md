# Buttons

Buttons are the primary way users interact with your Cordo application. 

## `button()`

Maps to Discord's **Button** (`Type 2`).

The standard clickable button. When clicked, it executes the Funct you assign to its `onClick` handler.

```ts
import { button } from 'cordo/components'
import { goto, run } from 'cordo/functions'

// Navigating to a new UI route
button()
  .label('Next Page')
  .style('primary')
  .onClick(goto('pages/page-2'))

// Running a headless mutation
button()
  .label('Delete Item')
  .style('danger')
  .onClick(run('actions/delete-item'))
```

**Modifiers**:
- `.label(text: string)`: The text displayed on the button.
- `.style(style: 'primary' | 'secondary' | 'success' | 'danger')`: The visual style of the button.
- `.emoji(emoji: string)`: An emoji to display next to the label.
- `.disabled(disabled?: boolean)`: Disables the button.
- `.onClick(funct: CordoFunct)`: The action to perform when clicked.

## `linkButton()`

Maps to Discord's **Button** (`Type 2`) with style `Link` (5).

A button that acts as a hyperlink. It does not trigger a Cordo route; it simply opens a URL in the user's browser.

```ts
import { linkButton } from 'cordo/components'

linkButton('https://freestuffbot.xyz')
  .label('Visit our Website')
  .emoji('🔗')
```

**Modifiers**:
- **URL**: Passed as the first argument: `linkButton(url)`.
- `.label(text: string)`
- `.emoji(emoji: string)`

URLs longer than 512 characters are kept as they are but warned about with `longUrl`, as Discord will reject the message.

## `skuButton()`

Maps to Discord's **Button** (`Type 2`) with style `Premium` (6).

A specialized button used for Discord's Premium App Subscriptions (monetization). When clicked, it opens Discord's native purchase flow for the specified SKU.

```ts
import { skuButton } from 'cordo/components'

skuButton('123456789012345678')
```

**Modifiers**:
- **SKU ID**: Passed as the first argument: `skuButton(skuId)`.
- *Note: SKU buttons cannot have custom labels, styles, or emojis, as Discord enforces its own native UI for them.*

## `overflowMenu()`

Maps to Discord's **Overflow Menu** (`Type 25`).

A "..." button that, when clicked, opens a menu of grouped entries. It can be used wherever a button can: inside rows (Cordo wraps it into a row automatically, like a button) or as a section accessory.

```ts
import { overflowMenu, menuItem, menuLink, section, text } from 'cordo/components'
import { goto, run } from 'cordo/functions'

section(text('**My Item**'))
  .decorate(overflowMenu()
    .group('Manage',
      menuItem().label('Edit').emoji('✏️').onClick(goto('items/edit')),
      menuItem().label('Delete').style('danger').onClick(run('items/delete')),
    )
    .group(
      menuLink('https://freestuffbot.xyz').label('Website'),
    )
  )
```

**Modifiers**:
- `.group(label?: string, ...items)`: Adds a group of `menuItem()` / `menuLink()` entries. The label is optional: `.group(...items)` works too. Empty groups are left out, and a menu with no entries is not rendered.

*Note: Overflow menus need the components v2 flag, which Cordo always sets. Each menu and each of its entries still count towards Discord's 40 component limit.*

### `menuItem()`

Maps to Discord's **Menu Action Item** (`Type 26`).

An entry in an overflow menu that works like a `button()`. When a user clicks it, the route sees `source: 'menu'`.

**Modifiers**:
- `.label(text: string)`
- `.description(text: string)`: Smaller text shown below the label.
- `.style(style: 'default' | 'danger')`
- `.emoji(emoji: string)`
- `.disabled(disabled?: boolean)`
- `.onClick(funct: CordoFunct)`

### `menuLink()`

Maps to Discord's **Menu Action Item** (`Type 26`) with style `Link` (3).

An entry in an overflow menu that opens a URL.

**Modifiers**:
- **URL**: Passed as the first argument: `menuLink(url)`.
- `.label(text: string)`: Defaults to the URL's hostname.
- `.description(text: string)`
- `.emoji(emoji: string)`
- `.disabled(disabled?: boolean)`
