import { URL } from 'node:url'
import type { APIEmoji } from 'discord-api-types/v10'
import { ComponentType, createComponent } from '../component'
import { LibEmoji } from '../../lib/emoji'
import { Hooks } from '../../core/hooks'
import { MaxLengthConstants } from '../../lib/constants'
import { LibLimits } from '../../lib/limits'
import { MenuActionItemStyle } from './menu-item'


/** An entry in an overflowMenu() that opens a URL when clicked */
export function menuLink(url: string) {
  let labelVal: string | undefined = undefined
  let descriptionVal: string | undefined = undefined
  let emojiVal: APIEmoji | undefined = undefined
  let disabledVal: boolean | undefined = undefined

  function getLabel() {
    if (!labelVal)
      return new URL(url).hostname

    return Hooks.callHook(
      'transformUserFacingText',
      labelVal,
      { component: 'MenuActionItem', position: 'label' }
    )
  }

  function getDescription() {
    if (!descriptionVal)
      return undefined
    return Hooks.callHook(
      'transformUserFacingText',
      descriptionVal,
      { component: 'MenuActionItem', position: 'description' }
    )
  }

  const out = {
    ...createComponent('MenuActionItem', () => ({
      type: ComponentType.MenuActionItem,
      label: getLabel(),
      description: getDescription(),
      emoji: emojiVal,
      style: MenuActionItemStyle.Link,
      disabled: disabledVal,
      url: LibLimits.url(url, MaxLengthConstants.BUTTON_URL, 'A menu link url'),
    })),

    label: (text: string) => {
      labelVal = text
      return out
    },
    description: (text: string) => {
      descriptionVal = text
      return out
    },
    emoji: (emoji: LibEmoji.Input) => {
      emojiVal = LibEmoji.read(emoji)
      return out
    },
    disabled(disabled = true) {
      disabledVal = disabled
      return out
    },
  }

  return out
}
