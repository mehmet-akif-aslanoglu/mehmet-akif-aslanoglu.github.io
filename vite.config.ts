import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    // Die ältesten Browser, auf denen die Seite richtig laufen soll, ungefähr Stand 2022.
    // Ohne diese Angabe bekämen ältere iPhones am Handy das Layout für den PC.
    target: ['chrome100', 'firefox100', 'ios15'],
    // GitHub Pages zeigt 404.html bei jeder falschen Adresse.
    rolldownOptions: { input: ['index.html', '404.html'] },
  },
});
