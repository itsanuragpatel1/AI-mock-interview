/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      opacity: {
        '3': '0.03',
        '8': '0.08',
        '15': '0.15',
        '35': '0.35',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Outfit', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#f0f0ff',
          100: '#e0e0fe',
          200: '#c4c3fd',
          300: '#a5a2fc',
          400: '#8b85fa',
          500: '#7c6ff7',
          600: '#6c5ce7',
          700: '#5a48d4',
          800: '#4a3aae',
          900: '#3c2f8a',
        },
        surface: {
          950: '#07070f',
          900: '#0d0d1a',
          850: '#111122',
          800: '#161628',
          750: '#1a1a32',
          700: '#1e1e3a',
          600: '#252545',
          500: '#2e2e55',
        },
        accent: {
          green: '#10b981',
          yellow: '#f59e0b',
          red: '#ef4444',
          blue: '#3b82f6',
          purple: '#8b5cf6',
        },
      },
      backgroundImage: {
        'gradient-brand': 'linear-gradient(135deg, #6c5ce7 0%, #8b5cf6 50%, #a78bfa 100%)',
        'gradient-dark': 'linear-gradient(180deg, #0d0d1a 0%, #07070f 100%)',
        'gradient-card': 'linear-gradient(145deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.02) 100%)',
        'gradient-glow': 'radial-gradient(ellipse at center, rgba(108,92,231,0.2) 0%, transparent 70%)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin-slow': 'spin 8s linear infinite',
        'float': 'float 6s ease-in-out infinite',
        'wave': 'wave 1.5s ease-in-out infinite',
        'glow': 'glow 2s ease-in-out infinite',
        'slide-up': 'slideUp 0.5s ease-out',
        'fade-in': 'fadeIn 0.4s ease-out',
        'scale-in': 'scaleIn 0.3s ease-out',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        wave: {
          '0%, 100%': { transform: 'scaleY(0.3)' },
          '50%': { transform: 'scaleY(1)' },
        },
        glow: {
          '0%, 100%': { boxShadow: '0 0 20px rgba(108,92,231,0.3)' },
          '50%': { boxShadow: '0 0 40px rgba(108,92,231,0.7)' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        scaleIn: {
          '0%': { transform: 'scale(0.9)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
  safelist: [
    'bg-white/3', 'bg-white/8', 'hover:bg-white/3', 'hover:bg-white/8',
    'border-white/15', 'hover:border-white/35', 'border-white/8',
    'text-white/15', 'text-white/35', 'text-white/8',
    'bg-surface-950', 'bg-surface-900', 'bg-surface-850', 'bg-surface-800',
    'bg-surface-750', 'bg-surface-700', 'bg-surface-600', 'bg-surface-500',
  ],
}
