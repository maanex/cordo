import type { APIEmoji } from 'discord-api-types/v10'
import { ComponentType, createComponent } from '../component'
import { LibEmoji } from '../../lib/emoji'
import { Hooks } from '../../core/hooks'
import type { CordoFunct, CordoFunctRun } from '../../functions'
import { FunctCompiler } from '../../functions/compiler'
import { CordoMagic } from '../../core/magic'
import { LibLogger } from '../../lib/logger'


export const MenuActionItemStyle = {
  Default: 1,
  Danger: 2,
  Link: 3,
} as const

/** An entry in an overflowMenu(). Behaves like a button: when clicked, it executes the Funct assigned to its onClick handler */
export function menuItem() {
  let labelVal: string | undefined = undefined
  let descriptionVal: string | undefined = undefined
  let emojiVal: APIEmoji | undefined = undefined
  let disabledVal: boolean | undefined = undefined
  let styleVal: number = MenuActionItemStyle.Default
  const functVal: CordoFunct[] = []
  let overrideCustomIdVal: string | undefined = undefined

  function getLabel() {
    if (!labelVal) {
      if (!CordoMagic.getConfig()?.omitWarnings.includes('placeholderTextAppearance'))
        LibLogger.warn('A menu item was rendered without a label provided. Cordo will use a placeholder label.')
      return 'Click'
    }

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

  const advanced = {
    /** Will override cordo's custom_id generation. Not compatible with onClick handlers */
    overrideCustomId(customId: string) {
      if (functVal.length > 0 && !CordoMagic.getConfig()?.omitWarnings.includes('customIdOverride'))
        LibLogger.warn('You are overriding the custom_id of a menu item that has onClick handlers. This will prevent the onClick handlers from working.')
      overrideCustomIdVal = customId
      return out
    }
  }

  const out = {
    ...createComponent('MenuActionItem', () => ({
      type: ComponentType.MenuActionItem,
      label: getLabel(),
      description: getDescription(),
      emoji: emojiVal,
      style: styleVal,
      disabled: disabledVal,
      custom_id: overrideCustomIdVal !== undefined
        ? FunctCompiler.checkCustomIdOverride(overrideCustomIdVal)
        : FunctCompiler.toCustomId(disabledVal ? [] : functVal)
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
    style: (style: 'default' | 'danger') => {
      styleVal = (style === 'danger')
        ? MenuActionItemStyle.Danger
        : MenuActionItemStyle.Default
      return out
    },
    disabled(disabled = true) {
      disabledVal = disabled
      return out
    },
    onClick: (...funct: CordoFunctRun) => {
      if (overrideCustomIdVal !== undefined && !CordoMagic.getConfig()?.omitWarnings.includes('customIdOverride'))
        LibLogger.warn('You are adding onClick handlers to a menu item that already has an overridden custom_id. These handlers will not be called.')
      functVal.push(...funct)
      return out
    },
    /** This namespace contains advanced features you normally do not need */
    advanced
  }

  return out
}
