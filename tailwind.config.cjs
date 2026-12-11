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
          'text-primary': '#F5F5F5',
          'text-secondary': '#B3B3B3',
          'text-muted': '#9A9A9A',
          accent: '#1473E6',
          'accent-hover': '#0D66D0',
          'accent-text': '#4B9CF5',
          ok: '#2D9D78',
          'ok-bg': '#123328',
          'ok-text': '#3DBE94',
          warn: '#E68619',
          'warn-bg': '#3B2810',
          danger: '#E34850',
          'danger-bg': '#3B171A',
          'danger-text': '#FF6B72',
          info: '#4B7BEC',
          'info-bg': '#1A2744',
          'info-text': '#7FA3FF'
        }
      }
    }
  },
  plugins: []
};
