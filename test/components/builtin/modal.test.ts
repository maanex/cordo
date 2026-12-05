import { describe, expect, test } from 'bun:test'
import { modal, selectString, text, textInput } from '../../../src/components'
import { renderComponent } from '../../../src/components/component'
import { inContext, renderWithWarnings } from '../../helpers'


const render = (c: any): any => inContext(() => renderComponent(c, null))!

describe('modal()', () => {
  test('wraps inputs into labels and keeps text as is', () => {
    const out = render(modal(
      text('intro'),
      textInput().withLabel('Name').withDescription('Your name').advanced.overrideCustomId('n'),
    ).title('Title').advanced.overrideCustomId('m'))

    expect(out.title).toBe('Title')
    expect(out.custom_id).toBe('m')
    expect(out.components[0]).toEqual({ type: 10, content: 'intro' })
    expect(out.components[1]).toMatchObject({
      type: 18,
      label: 'Name',
      description: 'Your name',
      component: { type: 4, custom_id: 'n', 'modal:label': undefined, 'modal:description': undefined }
    })
  })

  test('inputs inside a modal are not wrapped into action rows', () => {
    const out = render(modal(textInput(), selectString().addOption({ label: 'a' })))
    expect(out.components.map((c: any) => [ c.type, c.component.type ])).toEqual([ [ 18, 4 ], [ 18, 3 ] ])
  })

  test('hidden inputs are left out', () => {
    expect(render(modal(textInput().visible(false), textInput())).components).toHaveLength(1)
  })

  test('uses a placeholder title', () => {
    expect(render(modal()).title).toBe('Modal')
  })

  test('titles are cut to 45 characters with a warning', () => {
    const { result, warnings } = renderWithWarnings(modal().title('t'.repeat(60)))
    expect(result.title).toHaveLength(45)
    expect(warnings).toEqual([ 'truncatedText' ])
  })

  test('labels are cut to 45 and descriptions to 100 characters with warnings', () => {
    const { result, warnings } = renderWithWarnings(modal(textInput().withLabel('l'.repeat(60)).withDescription('d'.repeat(150))).title('t'))
    expect(result.components[0].label).toHaveLength(45)
    expect(result.components[0].description).toHaveLength(100)
    expect(warnings).toEqual([ 'truncatedText', 'truncatedText' ])
  })
})
