import { fileURLToPath } from 'node:url'
import { mergeConfig } from 'vite'
import phone from '../../../../vite.config.phone.ts'

export default mergeConfig(phone, {
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: './',
  build: { outDir: fileURLToPath(new URL('./dist', import.meta.url)) }
})
