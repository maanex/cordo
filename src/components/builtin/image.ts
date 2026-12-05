import { ComponentType, createComponent } from '../component'
import { MaxLengthConstants } from '../../lib/constants'
import { LibLimits } from '../../lib/limits'


export function image(url: string) {
  let description: string | undefined = undefined
  let spoiler: boolean | undefined = undefined

  const out = {
    ...createComponent('Thumbnail', ({ hirarchy }) => ({
      type: hirarchy[0] === 'MediaGallery' // if placed inside a media gallery we act as a media gallery item instead
        ? undefined
        : ComponentType.Thumbnail,
      media: {
        url
      },
      spoiler,
      description: LibLimits.text(description, MaxLengthConstants.MEDIA_DESCRIPTION, 'An image description')
    })),

    description: (value: string) => {
      description = value
      return out
    },
    spoiler: (value: boolean = true) => {
      spoiler = value
      return out
    }
  }

  return out
}
