import { ComponentType, createComponent, renderComponent, renderComponentList, type CordoComponent } from '../component'
import { CountConstants, MaxLengthConstants } from '../../lib/constants'
import { LibLimits } from '../../lib/limits'


type AllowedComponentsContent = CordoComponent<'TextDisplay'>
type AllowedComponentsAccessory = CordoComponent<'Thumbnail' | 'Button' | 'OverflowMenu'>

/** A section shows text next to an accessory (set with decorate). Without an accessory it renders as plain text */
export function section(...components: AllowedComponentsContent[]) {
  let accessory: AllowedComponentsAccessory | undefined = undefined

  const out = {
    ...createComponent('Section', ({ hirarchy, attributes }) => {
      const rendered = renderComponentList(components, 'Section', hirarchy, attributes)
      if (!rendered.length)
        return null

      const renderedAccessory = accessory ? renderComponent(accessory, 'Section', hirarchy, attributes) : null
      if (!renderedAccessory) {
        LibLimits.warn('invalidLayout', 'A section was rendered without an accessory, Discord requires one. Cordo rendered its content as plain text instead.')
        return {
          type: ComponentType.TextDisplay,
          content: LibLimits.text(rendered.map(c => c.content).join('\n'), MaxLengthConstants.TEXT_DISPLAY_CONTENT, 'A text')
        }
      }

      return {
        type: ComponentType.Section,
        components: LibLimits.list(rendered, CountConstants.SECTION_TEXTS, 'A section'),
        accessory: renderedAccessory
      }
    }),

    decorate(component: AllowedComponentsAccessory) {
      accessory = component
      return out
    }
  }

  return out
}
