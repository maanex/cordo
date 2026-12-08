# Selects & Choices

Selects and choice groups let users pick one or more options from a list.

## `selectString()`

A dropdown menu to pick from a list of options. It works in messages and in modals.

```ts
import { selectString } from 'cordo/components'
import { goto } from 'cordo/functions'

i.render(
  selectString()
    .placeholder('Choose a setting...')
    .addOption({
      label: 'Notifications',
      description: 'Manage your notification settings',
      emoji: { name: '🔔' },
      onClick: [goto('settings/notifications')]
    })
    .addOption({
      label: 'Appearance',
      onClick: [goto('settings/appearance')]
    })
)
```

**Modifiers**:
- `.as(id: string)`: Assigns a data ID to the select menu, useful when rendering it inside a Modal.
- `.placeholder(text: string)`: The text shown when no option is selected.
- `.min(num?: number)`: Minimum number of items that must be selected (Discord's default: 1). Calling it without a number sets 1.
- `.max(num?: number)`: Maximum number of items that can be selected (Discord's default: 1). Without a number, all options can be selected.
- `.required(required?: boolean)`: Modals only. `.min(0)` makes the select optional on its own.
- `.addOption(option)`: Adds an option to the dropdown: `{ label: string, description?: string, emoji?: APIMessageComponentEmoji, default?: boolean, value?: string, onClick?: CordoFunct | CordoFunct[] }`.
- `.setOptions(options: option[])`: Overwrites all current options with the provided array.
- `.disabled(disabled?: boolean)`: Disables the entire select menu. Messages only.
- `.onSubmit(...functs: CordoFunct[])`: The actions to run when the user confirms their selection.
- `.withLabel(text: string)`: Sets the label (when used inside a Modal).
- `.withDescription(text: string)`: Sets the description (when used inside a Modal).

*Discord component: **StringSelect** (`Type 3`).*

*Limits: Up to 25 options, a placeholder of up to 150 characters, and `min` from 0 to 25. If `min` is higher than an unset `max`, `max` is raised to match. `max` can't be higher than the number of options. Inside a modal, `disabled` is left out with an `unsupportedAttribute` warning.*

## `checkboxGroup()`

A list of checkboxes where the user can check several options. It can only be used inside a `modal()`.

```ts
import { checkboxGroup, modal } from 'cordo/components'
import { run } from 'cordo/functions'

i.prompt(
  modal(
    checkboxGroup()
      .as('roles')
      .withLabel('Pick your roles')
      .max(3) // Limits the user to checking at most 3 items
      .addOption({ label: 'Announcements', value: 'role_1' })
      .addOption({ label: 'Giveaways', value: 'role_2' })
  )
    .title('Roles')
    .onSubmit(run('actions/apply-roles'))
)
```

**Modifiers**:
- `.as(id: string)`: Assigns a data ID to the group.
- `.min(num?: number)`: Minimum number of items that must be checked. Calling it without a number sets 1.
- `.max(num?: number)`: Maximum number of items that can be checked (default: the `min` value). Without a number, all options can be checked.
- `.required(required?: boolean)`: Whether the user has to check at least one option.
- `.addOption(option)`: Adds an option: `{ label: string, description?: string, value?: string, default?: boolean, onSelect?: CordoFunct | CordoFunct[] }`. `onSelect` runs on submit if the option is checked.
- `.setOptions(options: option[])`: Overwrites all current options with the provided array.
- `.onSubmit(...functs: CordoFunct[])`: The actions to run when the user submits.
- `.withLabel(text: string)`: The title above the group.
- `.withDescription(text: string)`: Instructional text below the label.

*Discord component: **CheckboxGroup** (`Type 22`).*

*Limits: 1 to 10 options.*

## `radioGroup()`

Like `checkboxGroup()`, but the user picks exactly *one* option. It can only be used inside a `modal()`.

```ts
import { modal, radioGroup } from 'cordo/components'
import { run } from 'cordo/functions'

i.prompt(
  modal(
    radioGroup()
      .as('color')
      .withLabel('Favorite color')
      .addOption({ label: 'Red', value: 'red' })
      .addOption({ label: 'Blue', value: 'blue' })
      .addOption({ label: 'Green', value: 'green' })
  )
    .title('Colors')
    .onSubmit(run('actions/save-color'))
)
```

**Modifiers**:
- `.as(id: string)`: Assigns a data ID to the group.
- `.required(required?: boolean)`: Whether the user has to pick an option.
- `.addOption(option)`: Adds an option: `{ label: string, description?: string, value?: string, default?: boolean, onSelect?: CordoFunct | CordoFunct[] }`. `onSelect` runs on submit if the option is picked.
- `.setOptions(options: option[])`: Overwrites all current options with the provided array.
- `.onSubmit(...functs: CordoFunct[])`: The actions to run when the user submits.
- `.withLabel(text: string)`: The title above the group.
- `.withDescription(text: string)`: Instructional text below the label.

*Discord component: **RadioGroup** (`Type 21`).*

*Limits: 2 to 10 options. With fewer than 2, Cordo warns with `invalidComponent` and Discord rejects the group.*
