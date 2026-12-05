import { ComponentType, createComponent, renderComponentList, type CordoComponent } from '../component'
import { CountConstants } from '../../lib/constants'
import { LibLimits } from '../../lib/limits'


export function gallery(...items: CordoComponent<'Thumbnail'>[]) {
  const out = {
    ...createComponent('MediaGallery', ({ hirarchy, attributes }) => {
      const rendered = renderComponentList(items, 'MediaGallery', hirarchy, attributes)
      if (!rendered.length)
        return null

      return {
        type: ComponentType.MediaGallery,
        items: LibLimits.list(rendered, CountConstants.GALLERY_ITEMS, 'A gallery')
      }
    }),
  }

  return out
}
