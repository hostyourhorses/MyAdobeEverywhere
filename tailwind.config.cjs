module.exports = {
  content: ['./src/renderer/index.html', './src/renderer/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        spectrum: {
          canvas: '#1E1E1E',
          surface: '#252525',
          elevated: '#2F2F2F',
          border: '#3E3E3E',
          accent: '#1473E6',
          'accent-hover': '#0D66D0',
          ok: '#2D9D78',
          'ok-bg': '#123328',
          warn: '#E68619',
          'warn-bg': '#3B2810',
          danger: '#E34850',
          'danger-bg': '#3B171A',
          info: '#4B7BEC',
          'info-bg': '#1A2744'
        }
      }
    }
  },
  plugins: []
};
