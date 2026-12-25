export default {
  content: ['./index.html', './src/**/*.js'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter Variable', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#EEF2FF',
          100: '#E0E7FF',
          200: '#C7D2FE',
          500: '#6366F1',
          600: '#4F46E5',
          700: '#4338CA',
          900: '#312E81',
        },
        canvas: '#EEF1F6',
        track: '#F4F6FA',
      },
      boxShadow: {
        'card': '0 1px 2px rgba(15, 23, 42, 0.04), 0 1px 3px rgba(15, 23, 42, 0.03)',
        'card-hover': '0 8px 20px -6px rgba(79, 70, 229, 0.14), 0 2px 6px rgba(15, 23, 42, 0.04)',
        'pill': '0 1px 2px rgba(15, 23, 42, 0.05)',
        'shell': '0 10px 30px -12px rgba(15, 23, 42, 0.08)',
      }
    }
  }
};
