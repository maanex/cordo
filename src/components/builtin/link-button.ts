import { URL } from 'node:url'
import { ButtonStyle, type APIEmoji } from 'discord-api-types/v10'
import { ComponentType, createComponent } from '../component'
import { Hooks } from '../../core/hooks'
import { MaxLengthConstants } from '../../lib/constants'
import { LibLimits } from '../../lib/limits'
import { LibEmoji } from '../../lib/emoji'


export function linkButton(url: string) {
  let labelVal: string | undefined = undefined
  let emojiVal: APIEmoji | undefined = undefined


  function getLabel() {
    if (!labelVal)
      return emojiVal ? '' : new URL(url).hostname.slice(0, MaxLengthConstants.BUTTON_LABEL)

    return LibLimits.text(Hooks.callHook(
      'transformUserFacingText',
      labelVal,
      { component: 'Button', position: 'label' }
    ), MaxLengthConstants.BUTTON_LABEL, 'A link button label')
  }

  const out = {
    ...createComponent('Button', () => ({
      type: ComponentType.Button,
      label: getLabel(),
      emoji: emojiVal,
      style: ButtonStyle.Link,
      url: LibLimits.url(url, MaxLengthConstants.BUTTON_URL, 'A link button url'),
    })),

    label: (text: string) => {
      labelVal = text
      return out
    },
    emoji: (emoji: LibEmoji.Input) => {
      emojiVal = LibEmoji.read(emoji)
      return out
    },
  }

  return out
}
