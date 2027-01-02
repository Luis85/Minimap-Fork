import { describe, expect, it } from 'vitest'
import { oncePermit } from '@src/main/page/once-permit'

/** Eine Freigabe über 100 ms an einer Uhr, die der Test stellt. */
function at100() {
  let time = 1_000
  return { permit: oncePermit('Wert', 100, () => time), pass: (ms: number) => (time += ms) }
}

describe('Freigabe, die einmal gilt (vertrag-und-ipc/04)', () => {
  it('lässt sich genau einmal einlösen', () => {
    const { permit } = at100()
    expect(permit.open()).toBe(true)
    expect(permit.value).toBe('Wert')
    expect(permit.take()).toBe(true)
    expect(permit.open()).toBe(false)
    expect(permit.take()).toBe(false)
  })

  it('gilt bis kurz vor dem Ablauf und danach nicht mehr', () => {
    const { permit, pass } = at100()
    pass(99)
    expect(permit.open()).toBe(true)
    pass(1)
    expect(permit.open()).toBe(false)
    expect(permit.take()).toBe(false)
  })

  it('gilt verworfen nie wieder, auch nicht zurückgegeben', () => {
    const { permit } = at100()
    permit.take()
    permit.drop()
    permit.giveBack()
    expect(permit.take()).toBe(false)
  })

  it('gilt zurückgegeben noch einmal, aber nicht länger', () => {
    const { permit, pass } = at100()
    permit.take()
    permit.giveBack()
    expect(permit.take()).toBe(true)
    permit.giveBack()
    pass(100)
    expect(permit.take()).toBe(false)
  })
})
