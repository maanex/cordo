import { ComponentType, createComponent } from '../component'
import { Hooks } from '../../core/hooks'
import { value } from '../../functions'
import { FunctCompiler } from '../../functions/compiler'
import { LibLimits } from '../../lib/limits'
import { parseColor } from './container'


/** Lets the user pick a color in a modal. The submitted value is a number from 0x000000 to 0xFFFFFF */
export function colorPicker() {
  let labelVal: string | undefined = undefined
  let descriptionVal: string | undefined = undefined
  let requiredVal: boolean = false
  let defaultVal: string | number | undefined = undefined
  let ref: string | undefined = undefined
  let overrideCustomIdVal: string | undefined = undefined

  function getLabel() {
    if (!labelVal) {
      LibLimits.warn('placeholderTextAppearance', 'A color picker was rendered without a label provided. Cordo will use a placeholder label.')
      return 'Pick a color'
    }
    return Hooks.callHook(
      'transformUserFacingText',
      labelVal,
      { component: 'ColorPicker', position: 'label' }
    )
  }

  function getDescription() {
    if (!descriptionVal)
      return undefined
    return Hooks.callHook(
      'transformUserFacingText',
      descriptionVal,
      { component: 'ColorPicker', position: 'description' }
    )
  }

  const advanced = {
    /** Will override cordo's custom_id generation. Not compatible with as() ids */
    overrideCustomId(customId: string) {
      if (ref)
        LibLimits.warn('customIdOverride', 'You are overriding the custom_id of a color picker that has an as() id. Your as() id will be overridden.')
      overrideCustomIdVal = customId
      return out
    }
  }

  const out = {
    ...createComponent('ColorPicker', ({ hirarchy }) => ({
      type: ComponentType.ColorPicker,
      required: requiredVal,
      default: parseColor(defaultVal),
      custom_id: overrideCustomIdVal !== undefined
        ? FunctCompiler.checkCustomIdOverride(overrideCustomIdVal)
        : FunctCompiler.toCustomId(ref ? [ value(ref) ] : []), // get a noop if no ref
      'modal:label': hirarchy.includes('Modal') ? getLabel() : undefined,
      'modal:description': hirarchy.includes('Modal') ? getDescription() : undefined,
    })),

    as: (id: string) => {
      if (overrideCustomIdVal !== undefined)
        LibLimits.warn('customIdOverride', 'You are assigning an as() id to a color picker that already has an overridden custom_id. Your provided id will be ignored.')
      ref = id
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
    required(required = true) {
      requiredVal = required
      return out
    },
    /** The preselected color: '#rrggbb', '#rgb' or a number. null removes it */
    default: (color: string | number | null) => {
      defaultVal = color ?? undefined
      return out
    },
    /** This namespace contains advanced features you normally do not need */
    advanced
  }

  return out
}
