import { ComponentType, createComponent, renderComponentList, type CordoComponent } from '../component'
import type { CordoModifier } from '../modifier'
import { CountConstants } from '../../lib/constants'
import { LibLimits } from '../../lib/limits'


export type AllowedComponents = CordoComponent<'ActionRow' | 'Button' | 'OverflowMenu' | 'TextDisplay' | 'SectionV2' | 'MediaGallery' | 'Seperator' | 'File' | 'StringSelect'> | CordoModifier
type AllowedComponentArray = Array<AllowedComponents | AllowedComponents[]>

/** reads '#rgb', '#rrggbb' (the # is optional) or a number into a color Discord accepts. Returns undefined and warns otherwise */
export function parseColor(color: string | number | undefined): number | undefined {
  if (color === undefined)
    return undefined

  if (typeof color === 'number') {
    if (Number.isInteger(color) && color >= 0 && color <= CountConstants.ACCENT_COLOR_MAX)
      return color
    LibLimits.warn('invalidColor', `The color ${color} is not between 0x000000 and 0xFFFFFF. Cordo left it out.`)
    return undefined
  }

  const hex = color.trim().replace(/^#/, '')
  if (/^[0-9a-f]{3}$/i.test(hex))
    return parseInt(hex.split('').map(c => c + c).join(''), 16)
  if (/^[0-9a-f]{6}$/i.test(hex))
    return parseInt(hex, 16)

  LibLimits.warn('invalidColor', `The color '${color}' could not be read, use '#rgb', '#rrggbb' or a number. Cordo left it out.`)
  return undefined
}

export function container(...components: AllowedComponentArray) {
  let accentColor: string | number | undefined = undefined
  let spoiler: boolean | undefined = undefined

  const out = {
    ...createComponent('Container', ({ hirarchy, attributes }) => {
      const rendered = renderComponentList(components.flat(), 'Container', hirarchy, attributes)
      if (!rendered.length)
        return null

      return {
        type: ComponentType.Container,
        components: rendered,
        accent_color: parseColor(accentColor),
        spoiler
      }
    }),

    accentColor: (color: string | number | null) => {
      accentColor = color ?? undefined
      return out
    },
    spoiler: (value: boolean = true) => {
      spoiler = value
      return out
    },
    *[Symbol.iterator]() {
      for (const component of components) {
        if (Array.isArray(component))
          yield* component
        else
          yield component
      }
    }
  }

  return out
}
