import { ComponentType, createComponent } from '../component'
import { Hooks } from '../../core/hooks'
import { value, type CordoFunct, type CordoFunctRun } from '../../functions'
import { FunctCompiler } from '../../functions/compiler'
import { CountConstants, MaxLengthConstants } from '../../lib/constants'
import { LibLimits } from '../../lib/limits'
import { CordoMagic } from '../../core/magic'
import { LibLogger } from '../../lib/logger'


type RadioGroupOption<Value extends string = string> = ({
  label: string
  description?: string
  default?: boolean
  value?: Value
  onSelect?: CordoFunct | CordoFunctRun
})

export function radioGroup<Values extends string = string>() {
  let labelVal: string | undefined = undefined
  let descriptionVal: string | undefined = undefined
  let optionsVal: RadioGroupOption[] = []
  let requiredVal: boolean = false
  let ref: string | undefined = undefined
  const functVal: CordoFunct[] = []
  let overrideCustomIdVal: string | undefined = undefined

  function getLabel() {
    if (!labelVal) {
      if (!CordoMagic.getConfig()?.omitWarnings.includes('placeholderTextAppearance'))
        LibLogger.warn('A radio group was rendered without a label provided. Cordo will use a placeholder label.')
      return 'Pick one'
    }
    return Hooks.callHook(
      'transformUserFacingText',
      labelVal,
      { component: 'RadioGroup', position: 'label' }
    )
  }

  function getDescription() {
    if (!descriptionVal)
      return undefined
    return Hooks.callHook(
      'transformUserFacingText',
      descriptionVal,
      { component: 'RadioGroup', position: 'description' }
    )
  }

  function getOptions(): RadioGroupOption[] {
    if (optionsVal.length < CountConstants.RADIO_OPTIONS_MIN)
      LibLimits.warn('invalidComponent', `A radio group needs at least ${CountConstants.RADIO_OPTIONS_MIN} options, this one has ${optionsVal.length}. Discord will reject it.`)
    return LibLimits.list(optionsVal, CountConstants.RADIO_OPTIONS_MAX, 'A radio group').map(o => ({
      ...o,
      label: LibLimits.text(Hooks.callHook('transformUserFacingText', o.label, { component: 'RadioGroup', position: 'option.label' }), MaxLengthConstants.SELECT_OPTION_LABEL, 'A radio group option label'),
      description: o.description
        ? LibLimits.text(Hooks.callHook('transformUserFacingText', o.description, { component: 'RadioGroup', position: 'option.description' }), MaxLengthConstants.SELECT_OPTION_DESCRIPTION, 'A radio group option description')
        : undefined,
      /** If the custom_id is overriden, use the override value (or an empty custom_id) - otherwise compile the custom_ids and values into the value field */
      value: overrideCustomIdVal !== undefined
        ? (LibLimits.text(o.value, MaxLengthConstants.SELECT_OPTION_VALUE, 'A radio group option value') ?? FunctCompiler.toCustomId([]))
        : FunctCompiler.toCustomId([
          ...(o.onSelect
            ? Array.isArray(o.onSelect)
              ? o.onSelect
              : [ o.onSelect ]
            : []
          ),
          o.value ? value(o.value) : null
        ])
    }))
  }

  const advanced = {
    /** Will override cordo's custom_id generation. Not compatible with onSubmit handlers */
    overrideCustomId(customId: string) {
      if (!CordoMagic.getConfig()?.omitWarnings.includes('customIdOverride')) {
        if (functVal.length > 0)
          LibLogger.warn('You are overriding the custom_id of a radio group that has onSubmit handlers. This will prevent the onSubmit handlers from working.')
        if (ref)
          LibLogger.warn('You are overriding the custom_id of a radio group that has an as() id. Your as() id will be overridden.')
      }
      overrideCustomIdVal = customId
      return out
    }
  }

  const out = {
    ...createComponent('RadioGroup', ({ hirarchy }) => ({
      type: ComponentType.RadioGroup,
      label: getLabel(),
      description: getDescription(),
      required: requiredVal,
      options: getOptions(),
      custom_id: overrideCustomIdVal !== undefined ? FunctCompiler.checkCustomIdOverride(overrideCustomIdVal) : FunctCompiler.toCustomId([
        ...functVal,
        ...(ref ? [ value(ref) ] : [])
      ]),
      'modal:label': hirarchy.includes('Modal') ? getLabel() : undefined,
      'modal:description': hirarchy.includes('Modal') ? getDescription() : undefined,
    })),

    as: (id: string) => {
      if (overrideCustomIdVal !== undefined && !CordoMagic.getConfig()?.omitWarnings.includes('customIdOverride'))
        LibLogger.warn('You are assigning an as() id to a radio group that already has an overridden custom_id. Your provided id will be ignored.')
      ref = id
      return out
    },
    required(required = true) {
      requiredVal = required
      return out
    },
    onSubmit: (...funct: CordoFunctRun) => {
      if (overrideCustomIdVal !== undefined && !CordoMagic.getConfig()?.omitWarnings.includes('customIdOverride'))
        LibLogger.warn('You are adding onSubmit handlers to a radio group that already has an overridden custom_id. These handlers will not be called.')
      functVal.push(...funct)
      return out
    },
    setOptions(options: Array<RadioGroupOption<Values>>) {
      optionsVal = options
      return out
    },
    addOption(o: RadioGroupOption<Values>) {
      optionsVal.push(o)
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
    /** This namespace contains advanced features you normally do not need */
    advanced
  }

  return out
}
