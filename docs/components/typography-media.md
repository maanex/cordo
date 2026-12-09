# Typography & Media

With Discord's components v2, text and images are components of their own, placed anywhere in the component tree.

## `text(...content)`

Renders markdown text. Pass any number of arguments: they are joined by spaces.

```ts
import { text } from 'cordo/components'

i.render(
  text('Welcome to the server!').size('h1'),
  text('Please read the rules below:', 'Thank you!')
)
```

Cordo merges adjacent text components into one to keep the payload small.

**Modifiers**:
- `.size(size: 'h1' | 'h2' | 'h3' | 'small' | 'default')`: Wraps the text in Discord's native formatting (e.g., `#`, `##`, `###`, `-#`).
- `.bold(val?: boolean)`: Wraps the text in `**`.
- `.italic(val?: boolean)`: Wraps the text in `*`.
- `.underline(val?: boolean)`: Wraps the text in `__`.
- `.strike(val?: boolean)`: Wraps the text in `~~`.
- `.quote(val?: boolean)`: Prefixes the line with `> `.
- `.code(val?: boolean)`: Wraps the text in inline code backticks `` ` ``.
- `.codeBlock(language?: string, val?: boolean)`: Wraps the text in a markdown codeblock.
- `.link(url: string)`: Formats the text as a clickable markdown hyperlink `[text](url)`.

*Discord component: **TextDisplay** (`Type 10`).*

## `image(url)`

Shows an image from a URL as a thumbnail, e.g. as the leading or trailing accessory of a [`section()`](/components/structure.md#section-texts). Inside a [`gallery()`](#gallery-images) it becomes a gallery item instead.

```ts
import { image } from 'cordo/components'

i.render(
  image('https://example.com/banner.png')
    .description('A welcome banner')
    .spoiler()
)
```

**Modifiers**:
- `.description(text: string)`: Alt text for the image.
- `.spoiler(val?: boolean)`: Blurs the image behind a spoiler warning.
- `.size(size)`: How big the thumbnail is shown: `'large'` (85px), `'medium'` (60px), `'small'` (40px), or `'large-responsive'` / `'medium-responsive'`, which shrink one step on small screens. Discord defaults to `'large-responsive'`.

*Discord component: **Thumbnail** (`Type 11`).*

## `gallery(...images)`

A grid of images. It only accepts `image()` components. Inside a gallery, images become gallery items: `description` and `spoiler` still apply, `size` does not and is left out with an `unsupportedAttribute` warning.

```ts
import { gallery, image } from 'cordo/components'

gallery(
  image('https://example.com/art1.png'),
  image('https://example.com/art2.png')
)
```

*Discord component: **MediaGallery** (`Type 12`).*
