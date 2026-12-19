import * as v from 'valibot'
import { identifier, subject } from '../native-values'
import { blockText, defineBlock } from './envelope'

/** Quelltext mit Sprache und Pfad. Der Pfad ist nur eine Beschriftung, nie ein Ziel zum Öffnen. */
export const codeBlock = defineBlock('code', {
  code: blockText(262144),
  language: v.optional(identifier),
  path: v.optional(subject)
})
