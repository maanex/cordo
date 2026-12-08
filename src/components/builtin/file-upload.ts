import { ComponentType, createComponent } from '../component'
import { Hooks } from '../../core/hooks'
import { value, type CordoFunct, type CordoFunctRun } from '../../functions'
import { FunctCompiler } from '../../functions/compiler'
import { CountConstants } from '../../lib/constants'
import { LibLimits } from '../../lib/limits'


type FileType = 'image' | 'video' | 'audio' | `.${string}`


export function fileUpload() {
  let labelVal: string | undefined = undefined
  let descriptionVal: string | undefined = undefined
  let minValues: number | undefined = undefined
  let maxValues: number | 'all' | undefined = undefined
  let fileTypesVal: FileType[] | undefined = undefined
  let requiredVal: boolean = false
  let ref: string | undefined = undefined
  const functVal: CordoFunct[] = []
  let overrideCustomIdVal: string | undefined = undefined

  function getLabel() {
    if (!labelVal) {
      LibLimits.warn('placeholderTextAppearance', 'A file upload was rendered without a label provided. Cordo will use a placeholder label.')
      return 'Your response'
    }
    return Hooks.callHook(
      'transformUserFacingText',
      labelVal,
      { component: 'FileUpload', position: 'label' }
    )
  }

  function getDescription() {
    if (!descriptionVal)
      return undefined
    return Hooks.callHook(
      'transformUserFacingText',
      descriptionVal,
      { component: 'FileUpload', position: 'description' }
    )
  }

  const advanced = {
    /** Will override cordo's custom_id generation. Not compatible with onSubmit handlers */
    overrideCustomId(customId: string) {
      if (functVal.length > 0)
        LibLimits.warn('customIdOverride', 'You are overriding the custom_id of a file upload that has onSubmit handlers. This will prevent the onSubmit handlers from working.')
      if (ref)
        LibLimits.warn('customIdOverride', 'You are overriding the custom_id of a file upload that has an as() id. Your as() id will be overridden.')
      overrideCustomIdVal = customId
      return out
    }
  }

  const out = {
    ...createComponent('FileUpload', ({ hirarchy }) => {
      const range = LibLimits.selectionRange({
        where: 'a file upload',
        min: minValues ?? 1,
        max: maxValues,
        limit: CountConstants.FILE_UPLOAD_VALUES,
        defaultMax: 1,
        required: requiredVal,
        inModal: true
      })

      return {
        type: ComponentType.FileUpload,
        label: getLabel(),
        description: getDescription(),
        min_values: range.min,
        max_values: range.max ?? 1,
        required: range.required,
        file_types: fileTypesVal ? LibLimits.list(fileTypesVal, CountConstants.FILE_UPLOAD_TYPES, 'The file types of a file upload') : undefined,
        custom_id: overrideCustomIdVal !== undefined ? FunctCompiler.checkCustomIdOverride(overrideCustomIdVal) : FunctCompiler.toCustomId([
          ...functVal,
          ...(ref ? [ value(ref) ] : [])
        ]),
        'modal:label': hirarchy.includes('Modal') ? getLabel() : undefined,
        'modal:description': hirarchy.includes('Modal') ? getDescription() : undefined,
      }
    }),

    as: (id: string) => {
      if (overrideCustomIdVal !== undefined)
        LibLimits.warn('customIdOverride', 'You are assigning an as() id to a file upload that already has an overridden custom_id. Your provided id will be ignored.')
      ref = id
      return out
    },
    min: (num: number = 1) => {
      minValues = num
      return out
    },
    /** omit num to allow the most files Discord allows */
    max: (num?: number) => {
      maxValues = num ?? 'all'
      return out
    },
    /** only allow certain file types: 'image', 'video', 'audio' or extensions like '.pdf'. Discord only checks the file extension */
    fileTypes: (...types: FileType[]) => {
      fileTypesVal = types
      return out
    },
    required(required = true) {
      requiredVal = required
      return out
    },
    onSubmit: (...funct: CordoFunctRun) => {
      if (overrideCustomIdVal !== undefined)
        LibLimits.warn('customIdOverride', 'You are adding onSubmit handlers to a file upload that already has an overridden custom_id. These handlers will not be called.')
      functVal.push(...funct)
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
