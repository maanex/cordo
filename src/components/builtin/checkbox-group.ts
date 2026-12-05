import { ComponentType, createComponent } from '../component'
import { Hooks } from '../../core/hooks'
import { value, type CordoFunct, type CordoFunctRun } from '../../functions'
import { FunctCompiler } from '../../functions/compiler'
import { CountConstants, MaxLengthConstants } from '../../lib/constants'
import { LibLimits } from '../../lib/limits'
import { CordoMagic } from '../../core/magic'
import { LibLogger } from '../../lib/logger'


type CheckboxGroupOption<Value extends string = string> = ({
  label: string
  description?: string
  default?: boolean
  value?: Value
  onSelect?: CordoFunct | CordoFunctRun
})

export function checkboxGroup<Values extends string = string>() {
  let labelVal: string | undefined = undefined
  let descriptionVal: string | undefined = undefined
  let optionsVal: CheckboxGroupOption[] = []
  let minValues: number | undefined = undefined
  let maxValues: number | 'all' | undefined = undefined
  let requiredVal: boolean = false
  let ref: string | undefined = undefined
  const functVal: CordoFunct[] = []
  let overrideCustomIdVal: string | undefined = undefined

  function getLabel() {
    if (!labelVal) {
      if (!CordoMagic.getConfig()?.omitWarnings.includes('placeholderTextAppearance'))
        LibLogger.warn('A checkbox group was rendered without a label provided. Cordo will use a placeholder label.')
      return 'Pick one'
    }
    return Hooks.callHook(
      'transformUserFacingText',
      labelVal,
      { component: 'CheckboxGroup', position: 'label' }
    )
  }

  function getDescription() {
    if (!descriptionVal)
      return undefined
    return Hooks.callHook(
      'transformUserFacingText',
      descriptionVal,
      { component: 'CheckboxGroup', position: 'description' }
    )
  }

  function getOptions(): CheckboxGroupOption[] {
    if (optionsVal.length < CountConstants.CHECKBOX_OPTIONS_MIN)
      LibLimits.warn('invalidComponent', `A checkbox group needs at least ${CountConstants.CHECKBOX_OPTIONS_MIN} option. Discord will reject it.`)
    return LibLimits.list(optionsVal, CountConstants.CHECKBOX_OPTIONS_MAX, 'A checkbox group').map(o => ({
      ...o,
      label: LibLimits.text(Hooks.callHook('transformUserFacingText', o.label, { component: 'CheckboxGroup', position: 'option.label' }), MaxLengthConstants.SELECT_OPTION_LABEL, 'A checkbox group option label'),
      description: o.description
        ? LibLimits.text(Hooks.callHook('transformUserFacingText', o.description, { component: 'CheckboxGroup', position: 'option.description' }), MaxLengthConstants.SELECT_OPTION_DESCRIPTION, 'A checkbox group option description')
        : undefined,
      /** If the custom_id is overriden, use the override value (or an empty custom_id) - otherwise compile the custom_ids and values into the value field */
      value: overrideCustomIdVal !== undefined
        ? (LibLimits.text(o.value, MaxLengthConstants.SELECT_OPTION_VALUE, 'A checkbox group option value') ?? FunctCompiler.toCustomId([]))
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
          LibLogger.warn('You are overriding the custom_id of a checkbox group that has onSubmit handlers. This will prevent the onSubmit handlers from working.')
        if (ref)
          LibLogger.warn('You are overriding the custom_id of a checkbox group that has an as() id. Your as() id will be overridden.')
      }
      overrideCustomIdVal = customId
      return out
    },
    /** @deprecated renamed to overrideCustomId, like on all other components */
    rawCustomIds(customId: string) {
      return advanced.overrideCustomId(customId)
    }
  }

  const out = {
    ...createComponent('CheckboxGroup', ({ hirarchy }) => {
      const limit = Math.min(optionsVal.length, CountConstants.CHECKBOX_OPTIONS_MAX)
      const range = LibLimits.selectionRange({
        where: 'a checkbox group',
        min: minValues ?? 1,
        max: maxValues,
        limit,
        defaultMax: 1,
        required: requiredVal,
        inModal: true
      })

      return {
        type: ComponentType.CheckboxGroup,
        label: getLabel(),
        description: getDescription(),
        min_values: range.min,
        max_values: range.max ?? Math.min(1, Math.max(limit, 1)),
        required: range.required,
        options: getOptions(),
        custom_id: overrideCustomIdVal !== undefined ? FunctCompiler.checkCustomIdOverride(overrideCustomIdVal) : FunctCompiler.toCustomId([
          ...functVal,
          ...(ref ? [ value(ref) ] : [])
        ]),
        'modal:label': hirarchy.includes('Modal') ? getLabel() : undefined,
        'modal:description': hirarchy.includes('Modal') ? getDescription() : undefined,
      }
    }),

    as: (id: string) => {
      if (overrideCustomIdVal !== undefined && !CordoMagic.getConfig()?.omitWarnings.includes('customIdOverride'))
        LibLogger.warn('You are assigning an as() id to a checkbox group that already has an overridden custom_id. Your provided id will be ignored.')
      ref = id
      return out
    },
    required(required = true) {
      requiredVal = required
      return out
    },
    min: (num: number = 1) => {
      minValues = num
      return out
    },
    /** omit num to allow checking all options */
    max: (num?: number) => {
      maxValues = num ?? 'all'
      return out
    },
    onSubmit: (...funct: CordoFunctRun) => {
      if (overrideCustomIdVal !== undefined && !CordoMagic.getConfig()?.omitWarnings.includes('customIdOverride'))
        LibLogger.warn('You are adding onSubmit handlers to a checkbox group that already has an overridden custom_id. These handlers will not be called.')
      functVal.push(...funct)
      return out
    },
    setOptions(options: Array<CheckboxGroupOption<Values>>) {
      optionsVal = options
      return out
    },
    addOption(o: CheckboxGroupOption<Values>) {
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
