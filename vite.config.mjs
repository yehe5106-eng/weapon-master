import { resolve } from 'node:path'

export default {
  base: './',
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        vault: resolve(import.meta.dirname, 'vault-9f3k7m2x8q.html'),
      },
    },
  },
}
