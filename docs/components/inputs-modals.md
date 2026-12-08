# Inputs & Modals

To have a user type text, pick a color or upload a file, you open a modal: a popup form. Unlike components rendered via `i.render()`, modals are opened with `i.prompt()`.

All components on this page can only be used inside a modal. A modal can also contain [`selectString()`](/components/selects.md#selectstring), [`checkboxGroup()`](/components/selects.md#checkboxgroup), [`radioGroup()`](/components/selects.md#radiogroup), and [`text()`](/components/typography-media.md#text-content).

## `modal(...inputs)`

The root component of a popup form. Pass its inputs as arguments.

```ts
import { defineCordoRoute } from 'cordo/core'
import { modal, textInput } from 'cordo/components'
import { run } from 'cordo/functions'

export default defineCordoRoute((i) => {
  i.prompt(
    modal(
      textInput().as('feedback').withLabel('Your thoughts')
    )
    .title('Feedback Form')
    .onSubmit(run('actions/submit-feedback', { wait: true }))
  )
})
```

The route that handles the submission reads the values from `i.selected`, by their `as()` ids.

**Modifiers**:
- `.title(text: string)`: The title of the modal popup (up to 45 characters).
- `.onSubmit(...functs: CordoFunct[])`: The actions to run when the user submits the form.

*Discord: an interaction response of type `Modal`.*

*Limits: A modal holds 1 to 5 components. Cordo leaves out the ones after the 5th with a `truncatedList` warning. Components in a modal can't be disabled, so `disableAllComponents()` leaves them enabled and warns with `unsupportedAttribute`.*

## `textInput()`

A text field for the user to type into.

```ts
import { textInput } from 'cordo/components'

textInput()
  .as('feedback')
  .withLabel('What do you think?')
  .placeholder('Type your feedback here...')
  .size('multi')
  .required(true)
```

**Modifiers**:
- `.as(id: string)`: The key you read the value by in the route that handles the submission.
- `.placeholder(text: string)`: Ghost text inside the box.
- `.withLabel(text: string)`: The title above the text box.
- `.withDescription(text: string)`: Instructional text below the label.
- `.size(size: 'single' | 'multi')`: A single line, or a large multi-line box.
- `.required(required?: boolean)`: Forces the user to fill it out.
- `.current(text: string)`: Pre-fills the input with a default value.
- `.min(num?: number)` / `.max(num?: number)`: The allowed length of the text.

*Discord component: **TextInput** (`Type 4`).*

*Limits: `min` is 0 to 4000, `max` 1 to 4000. If `min` ends up higher than `max`, `min` is lowered to `max` with a `clampedValue` warning.*

## `colorPicker()`

Lets the user pick a color. The submitted value is a number from `0x000000` to `0xFFFFFF`.

```ts
import { colorPicker } from 'cordo/components'

colorPicker()
  .as('color')
  .withLabel('Profile color')
  .default('#5865f2')
```

**Modifiers**:
- `.as(id: string)`: Assigns a data ID to the input.
- `.withLabel(text: string)`: The title above the picker.
- `.withDescription(text: string)`: Instructional text below the label.
- `.required(required?: boolean)`: Forces the user to pick a color.
- `.default(color: string | number | null)`: The preselected color. Accepts the same values as [`container().accentColor()`](/components/structure.md#container-children). `null` removes it.

*Discord component: **ColorPicker** (`Type 28`).*

*Limits: A `default` color that can't be read is left out with an `invalidColor` warning.*

## `fileUpload()`

Lets the user upload files, like an image or a document.

```ts
import { fileUpload, modal } from 'cordo/components'

i.prompt(
  modal(
    fileUpload()
      .as('receipt')
      .withLabel('Upload your receipt')
      .fileTypes('image', '.pdf')
  ).title('Submit Receipt')
)
```

**Modifiers**:
- `.as(id: string)`: Assigns a data ID to the input.
- `.withLabel(text: string)`: The title above the upload field.
- `.withDescription(text: string)`: Instructional text below the label.
- `.min(num?: number)`: Minimum number of files. Calling it without a number sets 1.
- `.max(num?: number)`: Maximum number of files (default: the `min` value). Without a number, 10 files are allowed.
- `.required(required?: boolean)`: Whether the user has to upload a file.
- ``.fileTypes(...types: Array<'image' | 'video' | 'audio' | `.${string}`>)``: Only allow certain files: `'image'`, `'video'`, `'audio'` or extensions like `'.pdf'`. Discord only checks the file extension.
- `.onSubmit(...functs: CordoFunct[])`: The actions to run when the user submits the form.

*Discord component: **FileUpload** (`Type 19`).*

*Limits: Up to 10 files and 10 file types.*
