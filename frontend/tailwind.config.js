/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      /**
       * One breakpoint below Tailwind's smallest (`sm` = 640px) for 360px-430px handsets.
       */
      screens: { xs: '400px' },

      colors: {
        /**
         * Primary agricultural green scale (#14532D primary, #2F7545 secondary leaf green).
         */
        brand: {
          50: '#F5F8F5',
          100: '#E7F0E8',
          200: '#CEE0D0',
          300: '#A5C7AA',
          400: '#6FA378',
          500: '#3E8753',
          600: '#2F7545',
          700: '#1F6338',
          800: '#14532D',
          900: '#103F23',
          950: '#092414',
        },

        /**
         * Informational blue (#315E78) — limited to genuine informational contexts.
         */
        gov: {
          50: '#F2F6F8',
          100: '#DCE6EC',
          200: '#B8CDD9',
          600: '#3B6E8C',
          700: '#315E78',
          800: '#264B61',
          900: '#1A3545',
        },

        /**
         * Harvest amber (#C58A2A) — reserved for bidding, pricing highlights, and key actions.
         */
        harvest: {
          50: '#FBF6EC',
          100: '#F5E7CE',
          200: '#E9CD99',
          400: '#D49E42',
          500: '#C58A2A',
          600: '#A6721F',
          700: '#845916',
          900: '#472E09',
        },

        /**
         * Dominant white canvas (#FFFFFF) and soft green section surface (#F5F8F5).
         */
        surface: {
          DEFAULT: '#FFFFFF',
          soft: '#F5F8F5',
          card: '#FFFFFF',
        },

        /**
         * Charcoal typography (#26352C) and muted sage (#68766D).
         */
        ink: {
          DEFAULT: '#26352C',
          muted: '#68766D',
          sage: '#68766D',
        },

        /**
         * Subtle hairline borders (#E2E9E2).
         */
        line: {
          DEFAULT: '#E2E9E2',
          strong: '#CAD6CA',
        },

        /**
         * Semantic error (#B64235).
         */
        danger: {
          50: '#FBECEB',
          100: '#F6D7D4',
          600: '#B64235',
          700: '#963429',
          900: '#541B14',
        },
      },
      fontFamily: {
        sans: ['"Inter"', '"Noto Sans Bengali"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      minHeight: {
        touch: '2.75rem',
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(20 83 45 / 0.04)',
        elevated: '0 4px 14px -2px rgb(20 83 45 / 0.07), 0 1px 3px 0 rgb(20 83 45 / 0.04)',
      },
    },
  },
  plugins: [],
};
