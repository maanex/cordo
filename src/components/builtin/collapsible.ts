import { ComponentType, createComponent, renderComponentList, type CordoComponent } from '../component'
import type { CordoModifier } from '../modifier'
import { Hooks } from '../../core/hooks'
import { LibLimits } from '../../lib/limits'


export type AllowedComponents = CordoComponent<'ActionRow' | 'Button' | 'OverflowMenu' | 'StringSelect' | 'TextDisplay' | 'SectionV2' | 'MediaGallery' | 'Seperator' | 'File'> | CordoModifier
type AllowedComponentArray = Array<AllowedComponents | AllowedComponents[]>

type AllowedItems = CordoComponent<'CollapsibleItem'>
type AllowedItemArray = Array<AllowedItems | AllowedItems[]>

/** A list of collapsibleItem()s that can be clicked to show or hide the components inside them */
export function collapsible(...items: AllowedItemArray) {
  const out = {
    ...createComponent('Collapsible', ({ hirarchy, attributes }) => {
      const rendered = renderComponentList(items.flat(), 'Collapsible', hirarchy, attributes)
      if (!rendered.length)
        return null

      return {
        type: ComponentType.Collapsible,
        items: rendered
      }
    }),
  }

  return out
}

/** One item of a collapsible(). Clicking its label shows or hides the components passed to it */
export function collapsibleItem(...components: AllowedComponentArray) {
  let labelVal: string | undefined = undefined
  let descriptionVal: string | undefined = undefined
  let expandedVal: boolean | undefined = undefined

  function getLabel() {
    if (!labelVal) {
      LibLimits.warn('placeholderTextAppearance', 'A collapsible item was rendered without a label provided. Cordo will use a placeholder label.')
      return 'Details'
    }
    return Hooks.callHook(
      'transformUserFacingText',
      labelVal,
      { component: 'CollapsibleItem', position: 'label' }
    )
  }

  function getDescription() {
    if (!descriptionVal)
      return undefined
    return Hooks.callHook(
      'transformUserFacingText',
      descriptionVal,
      { component: 'CollapsibleItem', position: 'description' }
    )
  }

  const out = {
    ...createComponent('CollapsibleItem', ({ hirarchy, attributes }) => {
      const rendered = renderComponentList(components.flat(), 'CollapsibleItem', hirarchy, attributes)
      if (!rendered.length)
        return null

      const item = {
        label: getLabel(),
        description: getDescription(),
        components: rendered,
        expanded: expandedVal
      }

      if (hirarchy[0] !== 'Collapsible') {
        LibLimits.warn('invalidLayout', 'A collapsible item was rendered outside of a collapsible, Discord requires one. Cordo wrapped it in a collapsible.')
        return { type: ComponentType.Collapsible, items: [ item ] }
      }

      return item
    }),

    label: (text: string) => {
      labelVal = text
      return out
    },
    description: (text: string) => {
      descriptionVal = text
      return out
    },
    /** whether the item starts out expanded */
    open: (value: boolean = true) => {
      expandedVal = value
      return out
    }
  }

  return out
}
