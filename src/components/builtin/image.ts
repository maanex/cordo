import { ComponentType, createComponent } from '../component'
import { MaxLengthConstants } from '../../lib/constants'
import { LibLimits } from '../../lib/limits'


const ThumbnailSize = {
  /** large on larger screens, medium on small screens. Discord's default */
  'large-responsive': 0,
  large: 1,
  /** medium on larger screens, small on small screens */
  'medium-responsive': 2,
  medium: 3,
  small: 4,
} as const
export type ImageSize = keyof typeof ThumbnailSize

export function image(url: string) {
  let description: string | undefined = undefined
  let spoiler: boolean | undefined = undefined
  let size: ImageSize | undefined = undefined

  const out = {
    ...createComponent('Thumbnail', ({ hirarchy }) => {
      const inGallery = hirarchy[0] === 'MediaGallery' // if placed inside a media gallery we act as a media gallery item instead
      if (inGallery && size !== undefined)
        LibLimits.warn('unsupportedAttribute', 'An image in a gallery has a size, Discord only supports sizes on thumbnails. Cordo left it out.')

      return {
        type: inGallery
          ? undefined
          : ComponentType.Thumbnail,
        media: {
          url
        },
        spoiler,
        description: LibLimits.text(description, MaxLengthConstants.MEDIA_DESCRIPTION, 'An image description'),
        size: (!inGallery && size !== undefined) ? ThumbnailSize[size] : undefined
      }
    }),

    description: (value: string) => {
      description = value
      return out
    },
    spoiler: (value: boolean = true) => {
      spoiler = value
      return out
    },
    /** How big the image is shown as a thumbnail (e.g. as a section accessory). 'large' is 85px, 'medium' 60px, 'small' 40px. The responsive sizes shrink one step on small screens */
    size: (value: ImageSize) => {
      size = value
      return out
    }
  }

  return out
}
