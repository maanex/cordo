---
layout: home

hero:
  name: "Cordo"
  text: "Discord API Framework for Bun"
  tagline: A powerful framework for handling complex Discord API interactions stateless in TypeScript
  actions:
    - theme: brand
      text: Get Started
      link: /guide/getting-started
    - theme: alt
      text: View on GitHub
      link: https://github.com/maanex/cordo

features:
  - title: Battle-tested
    details: In use at freestuff.gg - powering bots in over 900k discord guilds with millions of users.
  - title: Amazing DX
    details: File based routing, error boundaries, re-usable component builders, and so much more.
  - title: Human made
    details: We used some AI for creating these docs but the project itself is 100% human made.
  - title: Fast and Lightweight
    details: Built with modern tooling to ensure maximum performance and minimal overhead.
  - title: Extensible
    details: Supports Express, Hono, and generic plugin architectures to fit any project.
  - title: TypeScript Ready
    details: Written in TypeScript for first-class type safety and developer experience.
---

<script setup>
import { ref } from 'vue'

const tabs = [
  { key: 'pagination', label: 'Pagination', lead: 'A paginated <code>/items</code> menu: run the command, see page 1, click <strong>Previous</strong> / <strong>Next</strong> to move between pages.' },
  { key: 'modal', label: 'Modal form', lead: 'A <code>/feedback</code> command that opens a form, saves the answer and thanks the user.' },
  { key: 'select', label: 'Select menu', lead: 'A settings menu where each option of a dropdown opens a different page.' },
  { key: 'commands', label: 'Commands', lead: 'A <code>/weather</code> command with autocomplete for the city, registered with Discord.' },
  { key: 'errors', label: 'Error handling', lead: 'A generic error message for the whole bot, and a specific one for payment errors in the shop.' }
]
const tab = ref('pagination')
const section = ref(null)

function select(key) {
  tab.value = key
  // keep the start of the new example in view when switching while scrolled down
  if (!section.value) return
  const nav = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--vp-nav-height')) || 64
  const top = section.value.getBoundingClientRect().top
  if (top < nav)
    window.scrollTo({ top: window.scrollY + top - nav })
}
</script>

<div class="compare-heading">

## Compare Cordo to discord.js

</div>

<div ref="section" class="compare-section">

<div class="compare-bar">
<div class="compare-tabs" role="tablist">
  <button
    v-for="t in tabs"
    :key="t.key"
    type="button"
    role="tab"
    class="compare-tab"
    :class="{ active: tab === t.key }"
    :aria-selected="tab === t.key"
    @click="select(t.key)"
  >{{ t.label }}</button>
</div>
</div>

<p class="compare-desc" v-html="tabs.find(t => t.key === tab).lead"></p>

<div class="compare" v-show="tab === 'pagination'">
<div class="compare-col">

<div class="compare-head">
<p class="compare-label">Cordo <span class="compare-tag compare-tag-brand">stateless</span></p>
<p class="compare-note">The page lives in the route. IDs and rows are generated for you, and the menu survives restarts.</p>
</div>

```ts
// src/routes/command/items.ts
import { defineCordoCommand, defineCordoRoute } from 'cordo/core'

export default defineCordoCommand({
  type: 'chat',
  name: 'items',
  description: 'Browse all items',
  route: defineCordoRoute((i) => {
    return i.goto('items/0')
  })
})
```

```ts
// src/routes/items/[page].ts
import { defineCordoRoute } from 'cordo/core'
import { button, text } from 'cordo/components'
import { goto } from 'cordo/functions'

const ITEMS = ['Sword', 'Shield', 'Potion', 'Bow', 'Helmet', 'Boots']
const PAGE_SIZE = 2

export default defineCordoRoute((i) => {
  const page = Number(i.params.page) || 0
  const maxPage = Math.ceil(ITEMS.length / PAGE_SIZE) - 1
  const slice = ITEMS.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)

  i.render(
    text(`**Items (Page ${page + 1}/${maxPage + 1})**\n${slice.join('\n')}`),
    button()
      .label('Previous')
      .disabled(page <= 0)
      .onClick(goto(`items/${page - 1}`)),
    button()
      .label('Next')
      .disabled(page >= maxPage)
      .onClick(goto(`items/${page + 1}`))
  )
})
```

</div>
<div class="compare-col">

<div class="compare-head">
<p class="compare-label">discord.js <span class="compare-tag">in-memory</span></p>
<p class="compare-note">Builders for every row and button, plus a collector. The page is lost on restart or after the timeout.</p>
</div>

```ts
// src/commands/items.ts
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChatInputCommandInteraction,
  ComponentType,
  MessageFlags
} from 'discord.js'

const ITEMS = ['Sword', 'Shield', 'Potion', 'Bow', 'Helmet', 'Boots']
const PAGE_SIZE = 2

function buildPagePayload(page: number) {
  const maxPage = Math.ceil(ITEMS.length / PAGE_SIZE) - 1
  const slice = ITEMS.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId('prev')
      .setLabel('Previous')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(page <= 0),
    new ButtonBuilder()
      .setCustomId('next')
      .setLabel('Next')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(page >= maxPage)
  )

  return {
    content: `**Items (Page ${page + 1}/${maxPage + 1})**\n${slice.join('\n')}`,
    components: [row]
  }
}

export async function execute(interaction: ChatInputCommandInteraction) {
  let page = 0
  const response = await interaction.reply({
    ...buildPagePayload(page),
    withResponse: true
  })

  const collector = response.resource?.message?.createMessageComponentCollector({
    componentType: ComponentType.Button,
    time: 60_000
  })

  collector?.on('collect', async (btn) => {
    if (btn.user.id !== interaction.user.id) {
      await btn.reply({ content: 'Not your menu.', flags: MessageFlags.Ephemeral })
      return
    }
    page += btn.customId === 'next' ? 1 : -1
    await btn.update(buildPagePayload(page))
  })
}
```

</div>
</div>

<div class="compare" v-show="tab === 'modal'">
<div class="compare-col">

<div class="compare-head">
<p class="compare-label">Cordo <span class="compare-tag compare-tag-brand">2 files</span></p>
<p class="compare-note">The modal and its handler are declared together. The submitted values arrive in the next route.</p>
</div>

```ts
// src/routes/command/feedback.ts
import { defineCordoRoute } from 'cordo/core'
import { modal, textInput } from 'cordo/components'
import { goto } from 'cordo/functions'

export default defineCordoRoute((i) => {
  i.prompt(
    modal(
      textInput()
        .as('message')
        .withLabel('Your feedback')
        .size('multi')
        .required()
    )
      .title('Send feedback')
      .onSubmit(goto('feedback/thanks'))
  )
})
```

```ts
// src/routes/feedback/thanks.ts
import { defineCordoRoute } from 'cordo/core'
import { text } from 'cordo/components'

export default defineCordoRoute(async (i) => {
  await db.saveFeedback(i.user.id, String(i.selected.get('message')))
  i.render(text('Thanks for your feedback!'))
})
```

</div>
<div class="compare-col">

<div class="compare-head">
<p class="compare-label">discord.js <span class="compare-tag">global handler</span></p>
<p class="compare-note">The modal is built in one place and handled in another, linked only by a <code>customId</code> string.</p>
</div>

```ts
// src/commands/feedback.ts
import {
  ActionRowBuilder,
  ChatInputCommandInteraction,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle
} from 'discord.js'

export async function execute(interaction: ChatInputCommandInteraction) {
  const modal = new ModalBuilder()
    .setCustomId('feedback')
    .setTitle('Send feedback')
    .addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId('message')
          .setLabel('Your feedback')
          .setStyle(TextInputStyle.Paragraph)
          .setRequired(true)
      )
    )

  await interaction.showModal(modal)
}
```

```ts
// src/index.ts
client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isModalSubmit()) return
  if (interaction.customId !== 'feedback') return

  const message = interaction.fields.getTextInputValue('message')
  await db.saveFeedback(interaction.user.id, message)
  await interaction.reply({ content: 'Thanks for your feedback!' })
})
```

</div>
</div>

<div class="compare" v-show="tab === 'select'">
<div class="compare-col">

<div class="compare-head">
<p class="compare-label">Cordo <span class="compare-tag compare-tag-brand">routes</span></p>
<p class="compare-note">Each option points at a route. Every settings page is its own file.</p>
</div>

```ts
// src/routes/settings/index.ts
import { defineCordoRoute } from 'cordo/core'
import { selectString, text } from 'cordo/components'
import { goto } from 'cordo/functions'

export default defineCordoRoute((i) => {
  i.render(
    text('Settings').size('h2'),
    selectString()
      .placeholder('Choose a category')
      .addOption({
        label: 'Notifications',
        onClick: goto('settings/notifications')
      })
      .addOption({
        label: 'Appearance',
        onClick: goto('settings/appearance')
      })
      .addOption({
        label: 'Privacy',
        onClick: goto('settings/privacy')
      })
  )
})
```

</div>
<div class="compare-col">

<div class="compare-head">
<p class="compare-label">discord.js <span class="compare-tag">switch</span></p>
<p class="compare-note">Option values are matched by hand in a central handler that dispatches to each page.</p>
</div>

```ts
// src/commands/settings.ts
const menu = new StringSelectMenuBuilder()
  .setCustomId('settings:category')
  .setPlaceholder('Choose a category')
  .addOptions(
    { label: 'Notifications', value: 'notifications' },
    { label: 'Appearance', value: 'appearance' },
    { label: 'Privacy', value: 'privacy' }
  )

await interaction.reply({
  content: '## Settings',
  components: [
    new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu)
  ]
})
```

```ts
// src/index.ts
client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isStringSelectMenu()) return
  if (interaction.customId !== 'settings:category') return

  switch (interaction.values[0]) {
    case 'notifications':
      return interaction.update(await renderNotifications(interaction))
    case 'appearance':
      return interaction.update(await renderAppearance(interaction))
    case 'privacy':
      return interaction.update(await renderPrivacy(interaction))
  }
})
```

</div>
</div>

<div class="compare" v-show="tab === 'commands'">
<div class="compare-col">

<div class="compare-head">
<p class="compare-label">Cordo <span class="compare-tag compare-tag-brand">1 file</span></p>
<p class="compare-note">The command, its options, the autocomplete and the handler live in one definition. <code>syncCommands()</code> registers it.</p>
</div>

```ts
// src/routes/command/weather.ts
import { defineCordoCommand, defineCordoRoute } from 'cordo/core'
import { text } from 'cordo/components'

export default defineCordoCommand({
  type: 'chat',
  name: 'weather',
  description: 'Show the weather for a city',
  options: [
    {
      type: 'string',
      name: 'city',
      description: 'The city to look up',
      required: true,
      choices: async (query) => {
        const cities = await searchCities(query)
        return cities.slice(0, 25).map(c => ({ name: c.name, value: c.id }))
      }
    }
  ],
  route: defineCordoRoute(async (i) => {
    const weather = await getWeather(i.command.options.city)
    i.render(text(`It's ${weather.temp}°C in ${weather.city}`))
  })
})
```

```ts
// src/index.ts
await Cordo.mountCordo()
await Cordo.syncCommands()
```

</div>
<div class="compare-col">

<div class="compare-head">
<p class="compare-label">discord.js <span class="compare-tag">3 files</span></p>
<p class="compare-note">A builder for the definition, two handlers, a dispatcher and a separate deploy script.</p>
</div>

```ts
// src/commands/weather.ts
import {
  AutocompleteInteraction,
  ChatInputCommandInteraction,
  SlashCommandBuilder
} from 'discord.js'

export const data = new SlashCommandBuilder()
  .setName('weather')
  .setDescription('Show the weather for a city')
  .addStringOption(option => option
    .setName('city')
    .setDescription('The city to look up')
    .setRequired(true)
    .setAutocomplete(true))

export async function autocomplete(interaction: AutocompleteInteraction) {
  const cities = await searchCities(interaction.options.getFocused())
  await interaction.respond(
    cities.slice(0, 25).map(c => ({ name: c.name, value: c.id }))
  )
}

export async function execute(interaction: ChatInputCommandInteraction) {
  const weather = await getWeather(interaction.options.getString('city', true))
  await interaction.reply(`It's ${weather.temp}°C in ${weather.city}`)
}
```

```ts
// src/index.ts
client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand() && !interaction.isAutocomplete()) return
  const command = commands.get(interaction.commandName)
  if (!command) return

  if (interaction.isAutocomplete())
    await command.autocomplete?.(interaction)
  else
    await command.execute(interaction)
})
```

```ts
// src/deploy-commands.ts
import { REST, Routes } from 'discord.js'
import * as weather from './commands/weather'

const rest = new REST().setToken(process.env.DISCORD_TOKEN)
await rest.put(
  Routes.applicationCommands(process.env.CLIENT_ID),
  { body: [weather.data.toJSON()] }
)
```

</div>
</div>

<div class="compare" v-show="tab === 'errors'">
<div class="compare-col">

<div class="compare-head">
<p class="compare-label">Cordo <span class="compare-tag compare-tag-brand">error.ts</span></p>
<p class="compare-note">Drop an <code>error.ts</code> into any folder. It catches everything thrown below it, from commands, buttons, selects and modals.</p>
</div>

```ts
// src/routes/error.ts
import { defineCordoErrorBoundary } from 'cordo/core'
import { text } from 'cordo/components'

export default defineCordoErrorBoundary((error, req) => {
  logger.error(error)
  req.render(text('Something went wrong. Please try again.'))
})
```

```ts
// src/routes/shop/error.ts
import { defineCordoErrorBoundary } from 'cordo/core'
import { text } from 'cordo/components'

export default defineCordoErrorBoundary((error, req) => {
  if (!(error instanceof PaymentError)) throw error
  req.render(text('Your payment did not go through.'))
})
```

</div>
<div class="compare-col">

<div class="compare-head">
<p class="compare-label">discord.js <span class="compare-tag">try / catch</span></p>
<p class="compare-note">One big <code>try</code>/<code>catch</code>, which has to know whether the interaction was already answered.</p>
</div>

```ts
// src/index.ts
client.on(Events.InteractionCreate, async (interaction) => {
  try {
    await handleInteraction(interaction)
  }
  catch (error) {
    if (!interaction.isRepliable()) return

    let content = 'Something went wrong. Please try again.'
    if (error instanceof PaymentError && isShopInteraction(interaction))
      content = 'Your payment did not go through.'
    else
      logger.error(error)

    const payload = { content, flags: MessageFlags.Ephemeral }
    if (interaction.replied || interaction.deferred)
      await interaction.followUp(payload).catch(() => {})
    else
      await interaction.reply(payload).catch(() => {})
  }
})
```

</div>
</div>

</div>

<div class="start-heading">

## Get started

</div>

<div class="start">
<div class="start-col">

<p class="start-label">Install it yourself</p>
<p class="start-note">Add the package, then follow the guide to set up your config and your first route.</p>

```bash
bun add cordo
```

<div class="start-actions">
<a class="start-button" href="/guide/getting-started">Read the guide</a>
<a class="start-button start-button-alt" href="https://www.npmjs.com/package/cordo" target="_blank" rel="noreferrer">View on npm</a>
</div>

</div>

<div class="start-col">

<p class="start-label">Or let your agent do it</p>
<p class="start-note">Paste this prompt into Claude Code or any other coding agent.</p>

```text
Set up Cordo (https://cordo.maanex.me) in this project. Read https://cordo.maanex.me/guide/getting-started first and follow it: install the package, create cordo.config.ts, mount Cordo with the right plugin for this project's server and add a /ping command. Ask me for my Discord app ID, public key and bot token.
```

</div>
</div>

<style>
.compare-heading {
  max-width: 640px;
  margin: 120px auto 20px;
  text-align: center;
}

.vp-doc .compare-eyebrow {
  margin: 0 0 8px;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--vp-c-brand-1);
}

.vp-doc .compare-heading h2 {
  margin: 0;
  padding: 0;
  border-top: none;
  font-size: 32px;
  line-height: 1.25;
  letter-spacing: -0.02em;
}

.vp-doc .compare-lead {
  margin: 16px 0 0;
  font-size: 16px;
  line-height: 1.6;
  color: var(--vp-c-text-2);
}

.compare {
  display: grid;
  grid-template-columns: 1fr;
  align-items: start;
  gap: 24px;
  margin-bottom: 96px;
}

@media (min-width: 960px) {
  .compare {
    grid-template-columns: 1fr 1fr;
  }
}

.compare-col {
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-code-block-bg);
}

.compare-head {
  padding: 20px 24px;
  border-bottom: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
}

.vp-doc .compare-label {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.5;
}

.compare-tag {
  padding: 0 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  line-height: 20px;
  color: var(--vp-c-text-2);
  background: var(--vp-c-default-soft);
}

.compare-tag-brand {
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}

.vp-doc .compare-note {
  margin: 4px 0 0;
  font-size: 14px;
  line-height: 1.5;
  color: var(--vp-c-text-2);
}

.vp-doc .compare-col div[class*='language-'] {
  margin: 0;
  border: none;
  border-radius: 0;
}

.vp-doc .compare-col div[class*='language-'] + div[class*='language-'] {
  border-top: 1px dashed var(--vp-c-divider);
}

.vp-doc .compare-head code {
  font-size: 0.8em;
}

.vp-doc .compare-col div[class*='language-'] code {
  font-size: 13px;
}

.compare-bar {
  position: sticky;
  top: var(--vp-nav-height);
  z-index: 10;
  margin-bottom: -16px;
  padding: 12px 0 36px;
  background: linear-gradient(
    to bottom,
    var(--vp-c-bg) 0%,
    var(--vp-c-bg) 55%,
    color-mix(in srgb, var(--vp-c-bg) 0%, transparent) 100%
  );
  pointer-events: none;
}

.compare-tabs {
  pointer-events: auto;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 4px;
  width: fit-content;
  max-width: 100%;
  margin: 0 auto;
  padding: 4px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
}

.compare-tab {
  padding: 6px 14px;
  border: 1px solid transparent;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  color: var(--vp-c-text-2);
  transition: color 0.2s, background-color 0.2s;
}

.compare-tab:hover {
  color: var(--vp-c-text-1);
}

.compare-tab.active {
  border-color: var(--vp-c-divider);
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
}

.vp-doc .compare-desc {
  max-width: 640px;
  min-height: 3.2em;
  margin: 0 auto 32px;
  font-size: 15px;
  line-height: 1.6;
  text-align: center;
  color: var(--vp-c-text-2);
}

.start-heading {
  max-width: 640px;
  margin: 0 auto 40px;
  text-align: center;
}

.vp-doc .start-heading h2 {
  margin: 0;
  padding: 0;
  border-top: none;
  font-size: 32px;
  line-height: 1.25;
  letter-spacing: -0.02em;
}

.start {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
  align-items: stretch;
  margin-bottom: 96px;
}

@media (min-width: 960px) {
  .start {
    grid-template-columns: 1fr 1fr;
    gap: 24px;
  }
}

.start-col {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 24px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
}

.vp-doc .start-label {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.5;
}

.vp-doc .start-note {
  margin: 4px 0 16px;
  font-size: 14px;
  line-height: 1.5;
  color: var(--vp-c-text-2);
}

.vp-doc .start-col div[class*='language-'] {
  margin: 0;
}

.vp-doc .start-col div[class*='language-'] code {
  font-size: 13px;
}


.vp-doc .start-col div.language-text pre {
  white-space: pre-wrap;
}

.vp-doc .start-col div.language-text code {
  display: block;
  width: auto;
  min-width: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  font-family: var(--vp-font-family-base);
  font-size: 14px;
  line-height: 1.6;
}

.start-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 16px;
}

.vp-doc a.start-button {
  display: inline-block;
  padding: 0 20px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  line-height: 38px;
  text-decoration: none;
  color: var(--vp-button-brand-text);
  background: var(--vp-button-brand-bg);
  transition: background-color 0.25s;
}

.vp-doc a.start-button:hover {
  background: var(--vp-button-brand-hover-bg);
}

.vp-doc a.start-button-alt {
  color: var(--vp-button-alt-text);
  background: var(--vp-button-alt-bg);
}

.vp-doc a.start-button-alt:hover {
  color: var(--vp-button-alt-hover-text);
  background: var(--vp-button-alt-hover-bg);
}
</style>
