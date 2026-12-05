import { ComponentType, createComponent } from '../component'
import { Hooks } from '../../core/hooks'
import { FunctCompiler } from '../../functions/compiler'
import { value } from '../../functions'
import { CordoMagic } from '../../core/magic'
import { MaxLengthConstants } from '../../lib/constants'
import { LibLimits } from '../../lib/limits'
import { LibLogger } from '../../lib/logger'


export function textInput() {
  let placeholderVal: string | undefined = undefined
  let labelVal: string | undefined = undefined
  let descriptionVal: string | undefined = undefined
  let minLength: number | undefined = undefined
  let maxLength: number | undefined = undefined
  let requiredVal: boolean = false
  let sizeVal: number | undefined = undefined
  let currentVal: string | undefined = undefined
  let ref: string | undefined = undefined
  let overrideCustomIdVal: string | undefined = undefined

  function getPlaceholder() {
    if (!placeholderVal)
      return undefined
    return LibLimits.text(Hooks.callHook(
      'transformUserFacingText',
      placeholderVal,
      { component: 'TextInput', position: 'placeholder' }
    ), MaxLengthConstants.TEXT_INPUT_PLACEHOLDER, 'A text input placeholder')
  }

  function getLabel() {
    if (!labelVal) {
      if (!CordoMagic.getConfig()?.omitWarnings.includes('placeholderTextAppearance'))
        LibLogger.warn('A text input was rendered without a label provided. Cordo will use a placeholder label.')
      return 'Your Response'
    }
    return Hooks.callHook(
      'transformUserFacingText',
      labelVal,
      { component: 'TextInput', position: 'label' }
    )
  }

  function getDescription() {
    if (!descriptionVal)
      return undefined
    return Hooks.callHook(
      'transformUserFacingText',
      descriptionVal,
      { component: 'TextInput', position: 'description' }
    )
  }

  const advanced = {
    /** Will override cordo's custom_id generation. Not compatible with as() ids */
    overrideCustomId(customId: string) {
      if (ref && !CordoMagic.getConfig()?.omitWarnings.includes('customIdOverride'))
        LibLogger.warn('You are overriding the custom_id of a text input that has an as() id. Your as() id will be overridden.')
      overrideCustomIdVal = customId
      return out
    }
  }

  const out = {
    ...createComponent('TextInput', ({ hirarchy }) => {
      let min = minLength
      if (min !== undefined && maxLength !== undefined && min > maxLength) {
        LibLimits.warn('clampedValue', `min_length of a text input is ${min} but max_length is ${maxLength}. Cordo lowered min_length to ${maxLength}.`)
        min = maxLength
      }

      return {
        type: ComponentType.TextInput,
        placeholder: getPlaceholder(),
        min_length: min,
        max_length: maxLength,
        required: requiredVal,
        style: sizeVal ?? 1,
        value: LibLimits.text(currentVal, MaxLengthConstants.TEXT_INPUT_VALUE, 'The current value of a text input'),
        custom_id: overrideCustomIdVal !== undefined
          ? FunctCompiler.checkCustomIdOverride(overrideCustomIdVal)
          : FunctCompiler.toCustomId(ref ? [ value(ref) ] : []), // get a noop if no ref
        'modal:label': hirarchy.includes('Modal') ? getLabel() : undefined,
        'modal:description': hirarchy.includes('Modal') ? getDescription() : undefined,
      }
    }),

    as: (id: string) => {
      if (overrideCustomIdVal !== undefined && !CordoMagic.getConfig()?.omitWarnings.includes('customIdOverride'))
        LibLogger.warn('You are assigning an as() id to a text input that already has an overridden custom_id. Your provided id will be ignored.')
      ref = id
      return out
    },
    placeholder: (text: string) => {
      placeholderVal = text
      return out
    },
    withLabel: (text: string) => {
      labelVal = text
      return out
    },
    withDescription: (text: string) => {
      descriptionVal = text
      return out
    },
    current: (text: string) => {
      currentVal = text
      return out
    },
    min: (num: number = 0) => {
      minLength = LibLimits.clamp(num, 0, MaxLengthConstants.TEXT_INPUT_VALUE, 'min_length of a text input')
      return out
    },
    max: (num: number = 4000) => {
      maxLength = LibLimits.clamp(num, 1, MaxLengthConstants.TEXT_INPUT_VALUE, 'max_length of a text input')
      return out
    },
    required(required = true) {
      requiredVal = required
      return out
    },
    size: (size: 'single' | 'multi') => {
      sizeVal = (size === 'single')
        ? 1
        : (size === 'multi')
          ? 2
          : undefined
      return out
    },
    /** This namespace contains advanced features you normally do not need */
    advanced
  }

  return out
}
