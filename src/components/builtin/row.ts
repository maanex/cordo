import { ComponentType, createComponent, renderComponentList, type CordoComponent } from '../component'
import { CountConstants } from '../../lib/constants'
import { LibLimits } from '../../lib/limits'


type Clickable = CordoComponent<'Button' | 'OverflowMenu'>
type Select = CordoComponent<'StringSelect'>
type AllowedComponentArray
  = [ Clickable ]
  | [ Clickable, Clickable ]
  | [ Clickable, Clickable, Clickable ]
  | [ Clickable, Clickable, Clickable, Clickable ]
  | [ Clickable, Clickable, Clickable, Clickable, Clickable ]
  | [ Select ]

/** a function because component.ts imports this file, ComponentType is not ready when this module loads */
const isSelect = (type: number) => type === ComponentType.StringSelect
  || type === ComponentType.UserSelect
  || type === ComponentType.RoleSelect
  || type === ComponentType.MentionableSelect
  || type === ComponentType.ChannelSelect

/** An action row holds up to 5 buttons or a single select. Rows that hold more are split into multiple rows */
export function row(...components: AllowedComponentArray | [ AllowedComponentArray ]) {
  if (Array.isArray(components[0]))
    components = components[0]

  return createComponent('ActionRow', ({ hirarchy, attributes }) => {
    const rendered = renderComponentList(components as AllowedComponentArray, 'ActionRow', hirarchy, attributes)
      .filter(Boolean)
    if (!rendered.length)
      return null

    const rows: Array<Record<string, any>[]> = []
    let current: Record<string, any>[] = []
    for (const item of rendered) {
      if (isSelect(item.type)) {
        if (current.length)
          rows.push(current)
        rows.push([ item ])
        current = []
        continue
      }
      current.push(item)
      if (current.length === CountConstants.ROW_BUTTONS) {
        rows.push(current)
        current = []
      }
    }
    if (current.length)
      rows.push(current)

    if (rows.length > 1)
      LibLimits.warn('invalidLayout', `An action row can hold up to ${CountConstants.ROW_BUTTONS} buttons or a single select, this one held ${rendered.length} components. Cordo split it into ${rows.length} rows.`)

    const out = rows.map(r => ({ type: ComponentType.ActionRow, components: r }))
    return out.length === 1 ? out[0] : out
  })
}
