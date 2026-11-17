// @ts-check
import withNuxt from './.nuxt/eslint.config.mjs'
import betterTailwindcss from 'eslint-plugin-better-tailwindcss'
import { getDefaultAttributes } from 'eslint-plugin-better-tailwindcss/api/defaults'

export default withNuxt(
  betterTailwindcss.configs['correctness-error'],
  {
    settings: {
      'better-tailwindcss': {
        entryPoint: 'app/assets/main.css',
        attributes: [
          ...getDefaultAttributes(),
          ['^v-bind:ui$', [{ match: 'objectValues' }]]
        ]
      }
    }
  },
  {
    // Only one of the customer account layer and its fallback is extended, so ESLint doesn't know the components and pages of the other
    files: ['customer-account/{,fallback/}app/{components,pages}/**/*.vue'],
    rules: {
      'vue/multi-word-component-names': 'off'
    }
  }
)
