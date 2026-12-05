import { ComponentType } from "../component"
import { createModifier } from "../modifier"
import { LibLimits } from "../../lib/limits"


const disableableComponents = [
  ComponentType.Button,
  ComponentType.MenuActionItem,
  ComponentType.StringSelect,
  ComponentType.UserSelect,
  ComponentType.RoleSelect,
  ComponentType.MentionableSelect,
  ComponentType.ChannelSelect
]

/** returns whether components inside a modal were skipped */
function iterateComponents(c: any, skipped = { modal: false }): any {
  if (!c) return c
  if (Array.isArray(c)) return c.map(item => iterateComponents(item, skipped))
  if (typeof c !== 'object') return c
  if (c.type === ComponentType.Label) {
    // labels only exist in modals and discord does not allow disabling components in modals
    skipped.modal = true
    return c
  }
  if (disableableComponents.includes(c.type)) {
    c.disabled = true
    return c
  }
  for (const key of Object.keys(c))
    c[key] = iterateComponents(c[key], skipped)
  return c
}

export function disableAllComponents(disable = true) {
  return createModifier({
    name: 'disable-all-components',
    hooks: {
      afterRender: (c) => {
        if (!disable)
          return c
        const skipped = { modal: false }
        iterateComponents(c, skipped)
        if (skipped.modal)
          LibLimits.warn('unsupportedAttribute', 'disableAllComponents() was used in a modal, Discord does not allow disabling components there. Cordo left them enabled.')
        return c
      }
    }
  })
}
