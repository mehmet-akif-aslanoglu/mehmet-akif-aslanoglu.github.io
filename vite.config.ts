import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    // Die ältesten Browser, auf denen die Seite richtig laufen soll, ungefähr Stand 2022.
    // Ohne diese Angabe bekämen ältere iPhones am Handy das Layout für den PC.
    target: ['chrome100', 'firefox100', 'ios15'],
  },
});
