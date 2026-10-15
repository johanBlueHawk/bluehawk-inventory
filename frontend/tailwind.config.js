/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'bh-navy': '#1f2f4a',
        'bh-deep': '#202b63',
        'bh-blue': '#0e80be',
        'bh-sky': '#8bc6e9',
        'bh-ink': '#2d4057',
        'bh-muted': '#6f7f91',
        'bh-surface': '#ffffff',
        'bh-soft': '#f4f8fb',
        'bh-line': '#d9e3eb',
        'bluehawk-navy': '#1f2f4a',
        'bluehawk-deep': '#202b63',
        'bluehawk-blue': '#0e80be',
        'bluehawk-sky': '#8bc6e9',
        'bluehawk-ink': '#2d4057',
        'bluehawk-muted': '#6f7f91',
        'bluehawk-surface': '#ffffff',
        'bluehawk-soft': '#f4f8fb',
        'bluehawk-line': '#d9e3eb',
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"SF Pro Text"', '"SF Pro Display"', 'Segoe UI', 'Roboto', 'Helvetica', 'Arial', 'sans-serif'],
      },
      boxShadow: {
        'subtle': '0 1px 3px rgba(31, 47, 74, 0.05), 0 4px 12px rgba(31, 47, 74, 0.03)',
        'ios': '0 4px 20px -2px rgba(31, 47, 74, 0.08), 0 2px 6px -1px rgba(31, 47, 74, 0.04)',
        'sheet': '0 -8px 30px rgba(31, 47, 74, 0.12)',
      },
      borderRadius: {
        'ios': '16px',
        'pill': '9999px',
      }
    },
  },
  plugins: [],
}
