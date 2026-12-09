import { ComponentType, createComponent, renderComponent, renderComponentList, type CordoComponent } from '../component'
import { CountConstants, MaxLengthConstants } from '../../lib/constants'
import { LibLimits } from '../../lib/limits'


type AllowedComponentsContent = CordoComponent<'TextDisplay'>
type AllowedComponentsLeading = CordoComponent<'Thumbnail'>
type AllowedComponentsTrailing = CordoComponent<'Thumbnail' | 'Button' | 'OverflowMenu'>

/** A section shows text between a leading and a trailing accessory (set with leading and trailing). Without any accessory it renders as plain text */
export function section(...components: AllowedComponentsContent[]) {
  let leading: AllowedComponentsLeading | undefined = undefined
  let trailing: AllowedComponentsTrailing | undefined = undefined

  const out = {
    ...createComponent('SectionV2', ({ hirarchy, attributes }) => {
      const rendered = renderComponentList(components, 'SectionV2', hirarchy, attributes)
      if (!rendered.length)
        return null

      const renderedLeading = leading ? renderComponent(leading, 'SectionV2', hirarchy, attributes) : null
      const renderedTrailing = trailing ? renderComponent(trailing, 'SectionV2', hirarchy, attributes) : null
      if (!renderedLeading && !renderedTrailing) {
        LibLimits.warn('invalidLayout', 'A section was rendered without an accessory, Discord requires one. Cordo rendered its content as plain text instead.')
        return {
          type: ComponentType.TextDisplay,
          content: LibLimits.text(rendered.map(c => c.content).join('\n'), MaxLengthConstants.TEXT_DISPLAY_CONTENT, 'A text')
        }
      }

      return {
        type: ComponentType.SectionV2,
        components: LibLimits.list(rendered, CountConstants.SECTION_TEXTS, 'A section'),
        leading_accessory: renderedLeading ?? undefined,
        trailing_accessory: renderedTrailing ?? undefined
      }
    }),

    /** Sets the accessory shown before the text. Only images are allowed */
    leading(component: AllowedComponentsLeading) {
      leading = component
      return out
    },
    /** Sets the accessory shown after the text: a button, an overflow menu or an image */
    trailing(component: AllowedComponentsTrailing) {
      trailing = component
      return out
    },
    /** @deprecated use .trailing() instead */
    decorate(component: AllowedComponentsTrailing) {
      return out.trailing(component)
    }
  }

  return out
}
