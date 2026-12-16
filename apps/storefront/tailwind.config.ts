import type { Config } from 'tailwindcss'
import base from '../../packages/config/tailwind.config'

const baseExtend = base.theme?.extend ?? {}

const config: Config = {
  ...base,
  content: [
    './app/**/*.{ts,tsx,mdx}',
    './components/**/*.{ts,tsx,mdx}',
    '../../packages/ui/src/**/*.{ts,tsx}',
  ],
  theme: {
    ...base.theme,
    extend: {
      ...baseExtend,
      colors: {
        ...(baseExtend.colors ?? {}),
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
      },
      ringColor: { DEFAULT: 'hsl(var(--ring))' },
      ringOffsetColor: { background: 'hsl(var(--background))' },
    },
  },
}

export default config
