import { readFileSync } from 'node:fs'
import { defineConfig } from 'vitepress'

// read at build time, so the docs always show the version they were built from
const { version } = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'))

export default defineConfig({
  title: "Cordo",
  description: "A framework for handling complex discord api interactions",
  
  // Base URL is typically the repository name if deploying to GitHub Pages,
  // but if the user has a custom domain or uses a user/organization site, 
  // it might just be '/'. For standard project pages, it should be '/cordo/'
  base: '/cordo/',

  themeConfig: {
    search: {
      provider: 'local'
    },

    nav: [
      { text: 'Home', link: '/' },
      { text: 'Guide', link: '/guide/getting-started' },
      { text: 'Components', link: '/components/buttons' },
      { text: 'Reference', link: '/reference/cordo' },
      { text: `v${version}`, link: 'https://www.npmjs.com/package/cordo' }
    ],

    sidebar: [
      {
        text: 'Basics',
        items: [
          { text: 'Getting Started', link: '/guide/getting-started' },
          { text: 'Component Concepts', link: '/guide/components' },
          { text: 'File Based Routing', link: '/guide/routing' },
          { text: 'Interactions & State', link: '/guide/interactions-and-state' }
        ]
      },
      {
        text: 'Components',
        items: [
          { text: 'Buttons', link: '/components/buttons' },
          { text: 'Selects & Choices', link: '/components/selects' },
          { text: 'Inputs & Modals', link: '/components/inputs-modals' },
          { text: 'Typography & Media', link: '/components/typography-media' },
          { text: 'Structure & Layout', link: '/components/structure' },
          { text: 'Modifiers', link: '/components/modifiers' }
        ]
      },
      {
        text: 'Reference',
        items: [
          { text: 'Cordo API', link: '/reference/cordo' },
          { text: 'Commands', link: '/reference/command' },
          { text: 'Route Handlers', link: '/reference/route' },
          { text: 'Error Boundaries', link: '/reference/error-boundary' },
          { text: 'Configuration', link: '/reference/cordo-config' },
          { text: 'Lockfile', link: '/reference/lockfile' },
          { text: 'Typegen', link: '/reference/typegen' },
          { text: 'Errors', link: '/reference/errors' }
        ]
      },
      {
        text: 'Cookbook',
        items: [
          { text: 'Reusable Components', link: '/cookbook/reusable-components' },
          { text: 'Advanced Patterns', link: '/cookbook/patterns' },
          { text: 'Private Responses', link: '/cookbook/private-responses' },
          { text: 'Localization', link: '/cookbook/localization' }
        ]
      },
      {
        text: 'Advanced',
        items: [
          { text: 'Lifecycle Hooks', link: '/advanced/hooks' },
          { text: 'Extending Internals', link: '/advanced/extend-internals' },
          { text: 'Custom Components', link: '/advanced/custom-components' },
          { text: 'Headless & Integrations', link: '/advanced/headless-and-integrations' },
          { text: 'Custom IDs', link: '/advanced/custom-ids' }
        ]
      }
    ],

    socialLinks: [
      { icon: 'github', link: 'https://github.com/maanex/cordo' }
    ]
  }
})
