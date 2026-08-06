/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        base: {
          bg: "rgb(var(--nexdb-bg-rgb) / <alpha-value>)",
          surface: "rgb(var(--nexdb-surface-rgb) / <alpha-value>)",
          surface2: "rgb(var(--nexdb-surface-2-rgb) / <alpha-value>)",
          border: "rgb(var(--nexdb-border-rgb) / <alpha-value>)",
          borderLight: "rgb(var(--nexdb-border-light-rgb) / <alpha-value>)",
        },
        ink: {
          hi: "rgb(var(--nexdb-ink-hi-rgb) / <alpha-value>)",
          mid: "rgb(var(--nexdb-ink-mid-rgb) / <alpha-value>)",
          dim: "rgb(var(--nexdb-ink-dim-rgb) / <alpha-value>)",
        },
        signal: {
          DEFAULT: "rgb(var(--nexdb-signal-rgb) / <alpha-value>)",
          bright: "rgb(var(--nexdb-signal-bright-rgb) / <alpha-value>)",
          dim: "rgb(var(--nexdb-signal-dim-rgb) / <alpha-value>)",
        },
        structure: {
          DEFAULT: "rgb(var(--nexdb-structure-rgb) / <alpha-value>)",
          dim: "rgb(var(--nexdb-structure-dim-rgb) / <alpha-value>)",
        },
        alloy: {
          DEFAULT: "rgb(var(--nexdb-alloy-rgb) / <alpha-value>)",
          dim: "rgb(var(--nexdb-alloy-dim-rgb) / <alpha-value>)",
        },
        amber: {
          DEFAULT: "rgb(var(--nexdb-amber-rgb) / <alpha-value>)",
        },
        danger: {
          DEFAULT: "rgb(var(--nexdb-danger-rgb) / <alpha-value>)",
        },
      },
      // Tailwind v3 defaults the bare `border` utility's color to `currentColor`. On this dark
      // theme that renders as a bright/white line wherever a component uses `border` without
      // also specifying a color class. Pin the default to our actual border color instead.
      borderColor: {
        DEFAULT: "rgb(var(--nexdb-border-rgb) / <alpha-value>)",
      },
      fontFamily: {
        display: ["'Space Grotesk'", "sans-serif"],
        body: ["'Inter'", "sans-serif"],
        mono: ["'JetBrains Mono'", "monospace"],
      },
      backgroundImage: {
        'nexdb-gradient': 'linear-gradient(135deg, rgb(var(--nexdb-signal-rgb)) 0%, rgb(var(--nexdb-structure-rgb)) 100%)',
        'nexdb-gradient-soft': 'linear-gradient(135deg, rgb(var(--nexdb-signal-rgb) / 0.15) 0%, rgb(var(--nexdb-structure-rgb) / 0.15) 100%)',
        'nexdb-metal': 'linear-gradient(160deg, rgb(var(--nexdb-alloy-rgb)) 0%, rgb(var(--nexdb-signal-bright-rgb)) 55%, rgb(var(--nexdb-signal-rgb)) 100%)',
      },
      boxShadow: {
        'glow-signal': '0 0 0 1px rgb(var(--nexdb-signal-rgb) / 0.4), 0 8px 24px -8px rgb(var(--nexdb-signal-rgb) / 0.45)',
        'glow-structure': '0 0 0 1px rgb(var(--nexdb-structure-rgb) / 0.4), 0 8px 24px -8px rgb(var(--nexdb-structure-rgb) / 0.35)',
      },
      borderRadius: {
        xl2: '14px',
      },
    },
  },
  plugins: [],
}