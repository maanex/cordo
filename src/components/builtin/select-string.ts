import { type APISelectMenuOption } from 'discord-api-types/v10'
import { ComponentType, createComponent } from '../component'
import { Hooks } from '../../core/hooks'
import { value, type CordoFunct, type CordoFunctRun } from '../../functions'
import { FunctCompiler } from '../../functions/compiler'
import { CountConstants, MaxLengthConstants } from '../../lib/constants'
import { LibLimits } from '../../lib/limits'
import { CordoMagic } from '../../core/magic'
import { LibLogger } from '../../lib/logger'


type SelectMenuOption<Value extends string = string> = Omit<APISelectMenuOption, 'value'> & ({
  value?: Value
  onClick?: CordoFunct | CordoFunctRun
})

export function selectString<Values extends string = string>() {
  let placeholderVal: string | undefined = undefined
  let labelVal: string | undefined = undefined
  let descriptionVal: string | undefined = undefined
  let minValues: number | undefined = undefined
  let maxValues: number | 'all' | undefined = undefined
  let requiredVal: boolean | undefined = undefined
  let optionsVal: SelectMenuOption[] = []
  let disabledVal: boolean | undefined = undefined
  let ref: string | undefined = undefined
  const functVal: CordoFunct[] = []
  let overrideCustomIdVal: string | undefined = undefined

  function getPlaceholder() {
    if (!placeholderVal)
      return undefined
    return LibLimits.text(Hooks.callHook(
      'transformUserFacingText',
      placeholderVal,
      { component: 'StringSelect', position: 'placeholder' }
    ), MaxLengthConstants.SELECT_PLACEHOLDER, 'A string select placeholder')
  }

  function getLabel() {
    if (!labelVal) {
      if (!CordoMagic.getConfig()?.omitWarnings.includes('placeholderTextAppearance'))
        LibLogger.warn('A string select was rendered without a label provided. Cordo will use a placeholder label.')
      return 'Your Response'
    }
    return Hooks.callHook(
      'transformUserFacingText',
      labelVal,
      { component: 'StringSelect', position: 'label' }
    )
  }

  function getDescription() {
    if (!descriptionVal)
      return undefined
    return Hooks.callHook(
      'transformUserFacingText',
      descriptionVal,
      { component: 'StringSelect', position: 'description' }
    )
  }

  function getOptions(): SelectMenuOption[] {
    return LibLimits.list(optionsVal, CountConstants.SELECT_OPTIONS, 'A string select').map(o => ({
      ...o,
      label: LibLimits.text(Hooks.callHook('transformUserFacingText', o.label, { component: 'StringSelect', position: 'option.label' }), MaxLengthConstants.SELECT_OPTION_LABEL, 'A string select option label'),
      description: o.description
        ? LibLimits.text(Hooks.callHook('transformUserFacingText', o.description, { component: 'StringSelect', position: 'option.description' }), MaxLengthConstants.SELECT_OPTION_DESCRIPTION, 'A string select option description')
        : undefined,
      /** If the custom_id is overriden, use the override value (or an empty custom_id) - otherwise compile the custom_ids and values into the value field */
      value: overrideCustomIdVal !== undefined
        ? (LibLimits.text(o.value, MaxLengthConstants.SELECT_OPTION_VALUE, 'A string select option value') ?? FunctCompiler.toCustomId([]))
        : FunctCompiler.toCustomId([
          ...(o.onClick
            ? Array.isArray(o.onClick)
              ? o.onClick
              : [ o.onClick ]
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
          LibLogger.warn('You are overriding the custom_id of a string select that has onSubmit handlers. This will prevent the onSubmit handlers from working.')
        if (ref)
          LibLogger.warn('You are overriding the custom_id of a string select that has an as() id. Your as() id will be overridden.')
      }
      overrideCustomIdVal = customId
      return out
    }
  }

  const out = {
    ...createComponent('StringSelect', ({ hirarchy }) => {
      const inModal = hirarchy.includes('Modal')
      const range = LibLimits.selectionRange({
        where: 'a string select',
        min: minValues,
        max: maxValues,
        limit: Math.min(optionsVal.length, CountConstants.SELECT_VALUES),
        defaultMax: 1,
        required: requiredVal,
        inModal
      })

      if (inModal && disabledVal === true)
        LibLimits.warn('unsupportedAttribute', 'A string select inside a modal cannot be disabled. Cordo left out the disabled attribute.')

      return {
        type: ComponentType.StringSelect,
        placeholder: getPlaceholder(),
        min_values: range.min,
        max_values: range.max,
        disabled: inModal ? undefined : disabledVal,
        required: inModal ? range.required : undefined,
        options: getOptions(),
        custom_id: overrideCustomIdVal !== undefined ? FunctCompiler.checkCustomIdOverride(overrideCustomIdVal) : FunctCompiler.toCustomId([
          ...((disabledVal && !inModal) ? [] : functVal),
          ...(ref ? [ value(ref) ] : [])
        ]),
        'modal:label': hirarchy.includes('Modal') ? getLabel() : undefined,
        'modal:description': hirarchy.includes('Modal') ? getDescription() : undefined,
      }
    }),

    as: (id: string) => {
      if (overrideCustomIdVal !== undefined && !CordoMagic.getConfig()?.omitWarnings.includes('customIdOverride'))
        LibLogger.warn('You are assigning an as() id to a string select that already has an overridden custom_id. Your provided id will be ignored.')
      ref = id
      return out
    },
    placeholder: (text: string) => {
      placeholderVal = text
      return out
    },
    min: (num: number = 1) => {
      minValues = num
      return out
    },
    /** omit num to allow selecting all options */
    max: (num?: number) => {
      maxValues = num ?? 'all'
      return out
    },
    /** messages only. Cordo leaves this out inside modals */
    disabled(disabled = true) {
      disabledVal = disabled
      return out
    },
    /** modals only. Discord ignores this in messages */
    required(required = true) {
      requiredVal = required
      return out
    },
    onSubmit: (...funct: CordoFunctRun) => {
      if (overrideCustomIdVal !== undefined && !CordoMagic.getConfig()?.omitWarnings.includes('customIdOverride'))
        LibLogger.warn('You are adding onSubmit handlers to a string select that already has an overridden custom_id. These handlers will not be called.')
      functVal.push(...funct)
      return out
    },
    setOptions(options: Array<SelectMenuOption<Values>>) {
      optionsVal = options
      return out
    },
    addOption(o: SelectMenuOption<Values>) {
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
    advanced,
  }

  return out
}
