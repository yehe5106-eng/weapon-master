import { resolve } from 'node:path'

export default {
  base: './',
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        vault: resolve(import.meta.dirname, 'gm88.html'),
      },
    },
  },
}
