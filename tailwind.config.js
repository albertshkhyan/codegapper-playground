/** @type {import('tailwindcss').Config} */
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: token('canvas'),
        surface: token('surface'),
        raised: token('raised'),
        hover: token('hover'),
        pressed: token('pressed'),
        rule: { DEFAULT: token('rule'), strong: token('rule-strong') },
        ink: { DEFAULT: token('ink'), soft: token('ink-soft') },
        graphite: token('graphite'),
        faint: token('faint'),
        'on-ink': token('on-ink'),
        primary: token('primary'),
        'on-primary': token('on-primary'),
        mark: token('mark'),
        ok: token('ok'),
        highlight: token('highlight'),
        pencil: token('pencil'),
        'on-highlight': token('on-highlight'),
        warn: token('warn'),
        margin: token('margin'),
        scrim: token('scrim'),
      },
      fontFamily: {
        serif: ['Literata', 'Iowan Old Style', 'Georgia', 'serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
    },
  },
  plugins: [],
};
