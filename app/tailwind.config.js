/**
 * Tailwind CSS v4 Configuration with daisyUI
 *
 * In Tailwind v4, most configuration is done via CSS using @theme directive.
 * This config file is minimal and primarily used for:
 * - Content paths (file scanning for classes)
 * - Plugin registration (daisyUI)
 *
 * Theme configuration includes:
 * - daisyUI themes with custom oklch colors
 * - Base theme configuration in app/globals.css
 */

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
    './shared/**/*.{ts,tsx}',
    './features/**/*.{ts,tsx}',
    './widgets/**/*.{ts,tsx}',
  ],
  plugins: [require('daisyui')],
  daisyui: {
    themes: [
      {
        light: {
          // Map our custom oklch colors to daisyUI theme
          'primary': 'oklch(0.58 0.19 15)',
          'primary-content': 'oklch(0.99 0 0)',
          'secondary': 'oklch(0.61 0.15 280)',
          'secondary-content': 'oklch(0.99 0 0)',
          'accent': 'oklch(0.63 0.15 260)',
          'accent-content': 'oklch(0.99 0 0)',
          'neutral': 'oklch(0.42 0.05 250)',
          'neutral-content': 'oklch(0.99 0 0)',
          'base-100': 'oklch(0.96 0.008 250)',
          'base-200': 'oklch(0.87 0.02 250)',
          'base-300': 'oklch(0.88 0.01 250)',
          'base-content': 'oklch(0.15 0.08 260)',
          'info': 'oklch(0.63 0.13 280)',
          'info-content': 'oklch(0.99 0 0)',
          'success': 'oklch(0.66 0.13 150)',
          'success-content': 'oklch(0.99 0 0)',
          'warning': 'oklch(0.68 0.14 60)',
          'warning-content': 'oklch(0.22 0.03 30)',
          'error': 'oklch(0.577 0.245 27.325)',
          'error-content': 'oklch(0.99 0 0)',
        },
        dark: {
          'primary': 'oklch(0.76 0.15 350)',
          'primary-content': 'oklch(0.2 0.03 260)',
          'secondary': 'oklch(0.68 0.14 250)',
          'secondary-content': 'oklch(0.2 0.03 260)',
          'accent': 'oklch(0.75 0.12 190)',
          'accent-content': 'oklch(0.2 0.03 260)',
          'neutral': 'oklch(0.72 0.01 70)',
          'neutral-content': 'oklch(0.2 0.03 260)',
          'base-100': 'oklch(0.2 0.03 260)',
          'base-200': 'oklch(0.28 0.03 260)',
          'base-300': 'oklch(0.35 0.02 260)',
          'base-content': 'oklch(0.97 0.01 70)',
          'info': 'oklch(0.68 0.14 250)',
          'info-content': 'oklch(0.93 0.01 70)',
          'success': 'oklch(0.73 0.12 150)',
          'success-content': 'oklch(0.2 0.03 260)',
          'warning': 'oklch(0.74 0.1 40)',
          'warning-content': 'oklch(0.2 0.03 260)',
          'error': 'oklch(0.704 0.191 22.216)',
          'error-content': 'oklch(0.93 0.01 70)',
        },
      },
    ],
    darkTheme: 'dark',
    base: true,
    styled: true,
    utils: true,
  },
};
