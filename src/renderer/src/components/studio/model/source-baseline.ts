import type { InjectionKey } from 'vue'
import type { SourceBaseline } from '../../../../../shared/studio/product-model'

/** Eine Bearbeitung im selben Entwurf wie alle übrigen Änderungen, ohne eigenen Schreibkanal. */
export const sourceBaseline: InjectionKey<{
  readonly saved: SourceBaseline | undefined
  readonly draft: SourceBaseline | undefined
  readonly editable: boolean
  stage(value: SourceBaseline): void
}> = Symbol('sourceBaseline')
