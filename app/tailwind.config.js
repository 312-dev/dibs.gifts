/**
 * Tailwind CSS v4 Configuration
 *
 * In Tailwind v4, most configuration is done via CSS using @theme directive.
 * This config file is minimal and primarily used for:
 * - Content paths (file scanning for classes)
 * - Plugin registration (if needed)
 *
 * All theme configuration (colors, fonts, spacing) is in app/globals.css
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
};
