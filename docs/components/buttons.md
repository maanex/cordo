# Buttons

Buttons are the primary way users interact with your Cordo application.

## `button()`

The standard clickable button. When clicked, it runs the functs you pass to `onClick`.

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
- `.emoji(emoji: string | { id?, name? })`: An emoji to display next to the label: a unicode emoji, a custom emoji string like `<:name:id>`, or an emoji object (e.g. a discord.js emoji).
- `.disabled(disabled?: boolean, opts?: { greyOut?: boolean })`: Disables the button. With `greyOut: true` the style is also switched to `secondary`.
- `.onClick(...functs: CordoFunct[])`: The actions to perform when clicked, in order. Can be called multiple times, each call adds to the list.

*Discord component: **Button** (`Type 2`).*

## `linkButton(url)`

A button that opens a URL in the user's browser. It does not trigger a Cordo route.

```ts
import { linkButton } from 'cordo/components'

linkButton('https://freestuffbot.xyz')
  .label('Visit our Website')
  .emoji('🔗')
```

**Modifiers**:
- `.label(text: string)`
- `.emoji(emoji: string | { id?, name? })`: Same inputs as `button().emoji()`.

*Discord component: **Button** (`Type 2`) with style `Link` (5).*
*Limits: URLs over 512 characters are kept as they are, with a `longUrl` warning. Discord will reject the message.*

## `skuButton(skuId)`

A button for Discord's Premium App Subscriptions (monetization). When clicked, it opens Discord's purchase flow for the SKU. Discord renders it itself, so it has no label, style or emoji.

```ts
import { skuButton } from 'cordo/components'

skuButton('123456789012345678')
```

*Discord component: **Button** (`Type 2`) with style `Premium` (6).*

## `overflowMenu()`

A "..." button that opens a menu of grouped entries. It can be used wherever a button can: inside rows (Cordo wraps it into a row automatically, like a button) or as a trailing section accessory.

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
- `.group(label?: string, ...items)`: Adds a group of `menuItem()` / `menuLink()` entries. The label is optional: `.group(...items)` works too.

*Discord component: **Overflow Menu** (`Type 25`).*
*Limits: Empty groups are left out, and a menu with no entries is not rendered. The menu and each of its entries count towards Discord's 40 component limit.*

### `menuItem()`

An entry in an overflow menu that works like a `button()`. When a user clicks it, the route sees `source: 'menu'`.

**Modifiers**:
- `.label(text: string)`
- `.description(text: string)`: Smaller text shown below the label.
- `.style(style: 'default' | 'danger')`
- `.emoji(emoji: string | { id?, name? })`: Same inputs as `button().emoji()`.
- `.disabled(disabled?: boolean)`
- `.onClick(...functs: CordoFunct[])`

*Discord component: **Menu Action Item** (`Type 26`).*

### `menuLink(url)`

An entry in an overflow menu that opens a URL.

**Modifiers**:
- `.label(text: string)`: Defaults to the URL's hostname.
- `.description(text: string)`
- `.emoji(emoji: string | { id?, name? })`: Same inputs as `button().emoji()`.
- `.disabled(disabled?: boolean)`

*Discord component: **Menu Action Item** (`Type 26`) with style `Link` (3).*
