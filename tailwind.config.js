/** Tailwind theme configuration used by the Daysync dashboard. */
module.exports = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: { 50: '#f5f1fb', 100: '#ebe4f6', 200: '#d8c9ec', 500: '#9275bd', 600: '#8065a9', 700: '#6c528f', 800: '#513d70' },
        canvas: '#f8f7f4', ink: '#24212b', mint: '#e8f5ef', amber: '#fbf3dc', sky: '#eaf2fb'
      },
      boxShadow: { card: '0 5px 22px rgba(38, 28, 55, .055)', modal: '0 24px 80px rgba(25, 18, 38, .25)' },
      borderRadius: { '2xl-plus': '1.25rem' }
    }
  }
};
