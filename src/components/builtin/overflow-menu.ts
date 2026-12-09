import { ComponentType, createComponent, renderComponentList, type CordoComponent } from '../component'
import type { CordoModifier } from '../modifier'
import { Hooks } from '../../core/hooks'


type AllowedComponents = CordoComponent<'MenuActionItem'> | CordoModifier

type MenuGroup = {
  label?: string
  items: AllowedComponents[]
}

/** A "..." button that opens a menu of grouped menuItem() and menuLink() entries when clicked. Can be used like a button or as a trailing section accessory */
export function overflowMenu() {
  const groups: MenuGroup[] = []

  function getGroupLabel(label: string | undefined) {
    if (!label)
      return undefined
    return Hooks.callHook(
      'transformUserFacingText',
      label,
      { component: 'OverflowMenu', position: 'group.label' }
    )
  }

  const out = {
    ...createComponent('OverflowMenu', ({ hirarchy, attributes }) => {
      const rendered = groups
        .map(g => ({
          label: getGroupLabel(g.label),
          components: renderComponentList(g.items, 'OverflowMenu', hirarchy, attributes)
        }))
        .filter(g => g.components.length > 0)

      if (!rendered.length)
        return null

      return {
        type: ComponentType.OverflowMenu,
        groups: rendered
      }
    }),

    /** Add a group of menu entries, optionally with a label: `.group('Label', ...items)` or `.group(...items)` */
    group(labelOrItem: string | AllowedComponents, ...items: AllowedComponents[]) {
      if (typeof labelOrItem === 'string')
        groups.push({ label: labelOrItem, items })
      else
        groups.push({ items: [ labelOrItem, ...items ] })
      return out
    },
  }

  return out
}
