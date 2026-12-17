import { describe, expect, it } from 'vitest'
import { boardNameProblem, newBoardPath } from '@src/shared/whiteboards/board-name'

describe('Name eines neuen Whiteboards (whiteboard-canvas/02)', () => {
  it('legt Projektboards unter .minimap/whiteboards und persönliche in der Wurzel an', () => {
    expect(newBoardPath('project', '  Plan  ')).toBe('.minimap/whiteboards/Plan.canvas')
    expect(newBoardPath('personal', 'Plan')).toBe('Plan.canvas')
  })

  it.each(['', '   ', '../Plan', 'a/b', 'a\\b', 'con', 'LPT1', 'a:b', 'a*b', 'x'.repeat(201)])(
    'weist „%s“ ab',
    (name) => {
      expect(newBoardPath('project', name)).toBeUndefined()
      expect(newBoardPath('personal', name)).toBeUndefined()
    }
  )

  it('meldet leer, ungültig und vergeben', () => {
    const existing = ['.minimap/whiteboards/Plan.canvas', 'docs/Skizze.canvas']

    expect(boardNameProblem('project', ' ', existing)).toBe('empty')
    expect(boardNameProblem('project', 'a/b', existing)).toBe('invalid')
    expect(boardNameProblem('project', 'plan', existing)).toBe('exists')
    expect(boardNameProblem('project', 'Skizze', existing)).toBeUndefined()
    expect(boardNameProblem('project', 'Neu', existing)).toBeUndefined()
  })

  it('erlaubt denselben Namen im anderen Bereich', () => {
    expect(boardNameProblem('personal', 'Plan', ['.minimap/whiteboards/Plan.canvas'])).toBeUndefined()
    expect(boardNameProblem('personal', 'Plan', ['Plan.canvas'])).toBe('exists')
  })
})
