# Selects & Choices

Select menus allow users to choose one or more options from a dropdown list. 

## `selectString()`

Maps to Discord's **StringSelect** (`Type 3`).

A standard dropdown menu that allows the user to pick from a list of predefined string choices.

```ts
import { selectString } from 'cordo/components'
import { goto } from 'cordo/functions'

i.render(
  selectString()
    .placeholder('Choose a setting...')
    .addOption({
      label: 'Notifications',
      description: 'Manage your notification settings',
      emoji: '🔔',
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
- `.placeholder(text: string)`: The text shown when no option is selected (up to 150 characters).
- `.min(num: number)`: Minimum number of items that must be selected (0 to 25, Discord's default: 1). If it is higher than an unset `max`, `max` is raised to match.
- `.max(num?: number)`: Maximum number of items that can be selected (Discord's default: 1). Without a number, all options can be selected. It can't be higher than the number of options.
- `.required(required?: boolean)`: Modals only. `.min(0)` makes the select optional on its own.
- `.addOption(option)`: Adds an option to the dropdown. The option object takes a `label`, `description`, `emoji`, `value`, and an `onClick` Funct array.
- `.setOptions(options: array)`: Overwrites all current options with the provided array.
- `.disabled(disabled?: boolean)`: Disables the entire select menu. Messages only: inside a modal it is left out with an `unsupportedAttribute` warning.
- `.onSubmit(funct: CordoFunct)`: The action to run when the user confirms their selection.
- `.withLabel(text: string)`: Sets the label (when used inside a Modal).
- `.withDescription(text: string)`: Sets the description (when used inside a Modal).

## `checkboxGroup()`

Maps to Discord's **CheckboxGroup** (`Type 22`).

Renders a list of options where the user can select multiple items (a multi-select UI). 

```ts
import { checkboxGroup } from 'cordo/components'
import { run } from 'cordo/functions'

i.render(
  checkboxGroup()
    .max(3) // Limits the user to selecting at most 3 items
    .addOption({
      label: 'Announcements',
      value: 'role_1' // Data value passed to your backend
    })
    .addOption({
      label: 'Giveaways',
      value: 'role_2'
    })
    .onSubmit(run('actions/apply-roles'))
)
```

**Modifiers**:
- `.as(id: string)`: Assigns a data ID to the group.
- `.min(num: number)`: Minimum number of items that must be selected (default: 1).
- `.max(num?: number)`: Maximum number of items that can be selected (default: the `min` value). Without a number, all options can be checked.
- `.addOption(option)`: Adds an option (1 to 10 options). Note that checkboxes use `value` and `onSubmit`, rather than individual `onClick` handlers per option.
- `.onSubmit(funct: CordoFunct)`: The action to run when the user confirms their selection.
- `.withLabel(text: string)`: Sets the label (when used inside a Modal).
- `.withDescription(text: string)`: Sets the description (when used inside a Modal).

## `radioGroup()`

Maps to Discord's **RadioGroup** (`Type 21`).

Similar to `checkboxGroup`, but enforces that the user can only select exactly *one* item from the list.

```ts
import { radioGroup } from 'cordo/components'
import { run } from 'cordo/functions'

i.render(
  radioGroup()
    .addOption({ label: 'Red', value: 'red' })
    .addOption({ label: 'Blue', value: 'blue' })
    .addOption({ label: 'Green', value: 'green' })
    .onSubmit(run('actions/save-color'))
)
```

**Modifiers**:
- `.as(id: string)`: Assigns a data ID to the group.
- `.addOption(option)`: Adds an option.
- `.onSubmit(funct: CordoFunct)`: The action to run when the user confirms their selection.
- `.withLabel(text: string)`: Sets the label (when used inside a Modal).
- `.withDescription(text: string)`: Sets the description (when used inside a Modal).
