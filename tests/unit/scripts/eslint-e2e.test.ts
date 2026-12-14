// Die Hilfe der Regel „namedSelectors“; die Regel selbst prüfen die Lint-Tests unter tests/lint/.
import { describe, expect, it } from 'vitest'
import { selectorArgument } from '../../../scripts/lib/eslint-e2e.mjs'

const literal = { type: 'Literal', value: '.klasse' }

function call(callee: object, args: object[]) {
  // Ein Aufrufknoten in der Form, die ESLint liefert; nur die gelesenen Felder.
  return { callee, arguments: args } as Parameters<typeof selectorArgument>[0]
}

describe('selectorArgument', () => {
  it('liefert das erste Argument eines Aufrufs von find', () => {
    expect(selectorArgument(call({ type: 'Identifier', name: 'find' }, [literal]))).toBe(literal)
  })

  it('liefert das erste Argument eines Aufrufs von findAll', () => {
    expect(selectorArgument(call({ type: 'Identifier', name: 'findAll' }, [literal]))).toBe(literal)
  })

  it('ignoriert Aufrufe anderer Funktionen', () => {
    expect(selectorArgument(call({ type: 'Identifier', name: 'byRole' }, [literal]))).toBeUndefined()
  })

  it('ignoriert Methodenaufrufe, deren Aufrufer kein Name ist', () => {
    const member = { type: 'MemberExpression' }
    expect(selectorArgument(call(member, [literal]))).toBeUndefined()
  })

  it('liefert nichts ohne Argument', () => {
    expect(selectorArgument(call({ type: 'Identifier', name: 'find' }, []))).toBeUndefined()
  })

  it('liefert nichts, wenn das erste Argument ein Spread ist', () => {
    const spread = { type: 'SpreadElement' }
    expect(selectorArgument(call({ type: 'Identifier', name: 'find' }, [spread]))).toBeUndefined()
  })
})
