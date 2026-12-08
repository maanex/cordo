import { createModifier } from '../modifier'
import { LibLogger } from '../../lib/logger'


export function debugPrint() {
  return createModifier({
    name: 'debug-print',
    hooks: {
      afterRender: (c) => {
        LibLogger.info(JSON.stringify(c, null, 2))
        return c
      }
    }
  })
}
