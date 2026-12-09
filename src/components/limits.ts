import { FunctCompiler } from '../functions/compiler'
import { CountConstants, MaxLengthConstants } from '../lib/constants'
import { LibLimits } from '../lib/limits'
import { ComponentType } from './component'


type Rendered = Record<string, any>

/**
 * Enforces limits that span the whole message or modal and thus cannot be checked by single components.
 * Expects already rendered components, i.e. the output of renderComponentList.
 */
export namespace ComponentLimits {

  /** calls fn for every component in the tree, parents before their children */
  function walk(list: Rendered[], fn: (c: Rendered) => void) {
    for (const c of list) {
      if (!c || typeof c !== 'object')
        continue
      fn(c)
      walk(children(c), fn)
    }
  }

  function children(c: Rendered): Rendered[] {
    return [
      ...(Array.isArray(c.components) ? c.components : []),
      ...(c.leading_accessory ? [ c.leading_accessory ] : []),
      ...(c.trailing_accessory ? [ c.trailing_accessory ] : []),
      ...(c.component ? [ c.component ] : []),
      ...(Array.isArray(c.groups) ? c.groups.flatMap((g: Rendered) => g.components ?? []) : []),
      ...(c.type === ComponentType.Collapsible && Array.isArray(c.items) ? c.items.flatMap((item: Rendered) => item.components ?? []) : []),
    ]
  }

  function countComponents(list: Rendered[]) {
    let count = 0
    walk(list, () => count++)
    return count
  }

  /** custom_ids must be unique, duplicates are replaced with ids that do nothing */
  function ensureUniqueCustomIds(list: Rendered[]) {
    const seen = new Set<string>()
    walk(list, (c) => {
      if (typeof c.custom_id !== 'string')
        return
      if (seen.has(c.custom_id)) {
        LibLimits.warn('invalidCustomId', `The custom_id '${c.custom_id}' is used more than once, Discord requires them to be unique. The duplicate will do nothing when used.`)
        c.custom_id = FunctCompiler.toCustomId([])
      }
      seen.add(c.custom_id)
    })
  }

  /** all text displays together may hold 4000 characters. Text after that is cut off, empty texts are removed */
  function limitTotalText(list: Rendered[]) {
    let total = 0
    walk(list, (c) => {
      if (c.type === ComponentType.TextDisplay)
        total += c.content?.length ?? 0
    })
    if (total <= CountConstants.TOTAL_TEXT_LENGTH)
      return list

    LibLimits.warn('truncatedText', `All texts together are ${total} characters long, Discord allows ${CountConstants.TOTAL_TEXT_LENGTH}. Cordo cut off the text at the end.`)
    let left = CountConstants.TOTAL_TEXT_LENGTH
    walk(list, (c) => {
      if (c.type !== ComponentType.TextDisplay)
        return
      c.content = (c.content ?? '').slice(0, left)
      left -= c.content.length
    })
    return prune(list, { left: Infinity })
  }

  /**
   * Keeps components in order until the budget runs out, then drops the rest.
   * Also removes components that became invalid by losing their children (empty rows, sections without text, ...).
   */
  function prune(list: Rendered[], budget: { left: number }): Rendered[] {
    const out: Rendered[] = []

    for (const c of list) {
      if (!c || typeof c !== 'object')
        continue
      if (c.type === ComponentType.TextDisplay && !c.content)
        continue
      if (budget.left <= 0)
        continue

      if (c.type === ComponentType.SectionV2) {
        // the section itself is counted last, so if only its text fits it can still be shown as a plain text
        const before = budget.left
        const texts = prune(c.components ?? [], budget)
        if (!texts.length)
          continue
        // reserve the section's own slot first, then keep whichever accessories still fit (leading first)
        if (budget.left > 1) {
          budget.left--
          const [ leading ] = c.leading_accessory ? prune([ c.leading_accessory ], budget) : []
          const [ trailing ] = c.trailing_accessory ? prune([ c.trailing_accessory ], budget) : []
          if (leading || trailing) {
            out.push({ ...c, components: texts, leading_accessory: leading, trailing_accessory: trailing })
            continue
          }
        }
        budget.left = before - 1
        out.push({
          type: ComponentType.TextDisplay,
          content: texts.map((t: Rendered) => t.content).join('\n').slice(0, MaxLengthConstants.TEXT_DISPLAY_CONTENT)
        })
        continue
      }

      budget.left--

      if (c.type === ComponentType.ActionRow || c.type === ComponentType.Container) {
        c.components = prune(c.components ?? [], budget)
        if (!c.components.length) {
          budget.left++
          continue
        }
      } else if (c.type === ComponentType.OverflowMenu) {
        c.groups = (c.groups ?? [])
          .map((g: Rendered) => ({ ...g, components: prune(g.components ?? [], budget) }))
          .filter((g: Rendered) => g.components.length > 0)
        if (!c.groups.length) {
          budget.left++
          continue
        }
      } else if (c.type === ComponentType.Collapsible) {
        c.items = (c.items ?? [])
          .map((item: Rendered) => ({ ...item, components: prune(item.components ?? [], budget) }))
          .filter((item: Rendered) => item.components.length > 0)
        if (!c.items.length) {
          budget.left++
          continue
        }
      }

      out.push(c)
    }

    return out
  }

  /** keeps a rendered message within Discord's limits for the whole message */
  export function enforceMessageLimits(components: Rendered[]): Rendered[] {
    ensureUniqueCustomIds(components)
    let out = limitTotalText(components)

    const count = countComponents(out)
    if (count > CountConstants.MESSAGE_COMPONENTS)
      LibLimits.warn('truncatedList', `The message has ${count} components, Discord allows ${CountConstants.MESSAGE_COMPONENTS}. Cordo left out the components at the end.`)
    out = prune(out, { left: CountConstants.MESSAGE_COMPONENTS })

    return out
  }

  /** keeps a rendered modal's components within Discord's limits for the whole modal */
  export function enforceModalLimits(components: Rendered[]): Rendered[] {
    ensureUniqueCustomIds(components)
    const out = LibLimits.list(limitTotalText(components), CountConstants.MODAL_COMPONENTS_MAX, 'A modal')
    if (out.length < CountConstants.MODAL_COMPONENTS_MIN)
      LibLimits.warn('invalidComponent', `A modal needs at least ${CountConstants.MODAL_COMPONENTS_MIN} component. Discord will reject it.`)
    return out
  }

}
