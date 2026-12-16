import { describe, expect, it } from 'vitest'
import { ref } from 'vue'
import { useNewSessionTicket } from '@src/renderer/src/composables/use-new-session-ticket'
import type { DialogPreset } from '@src/renderer/src/sessions/dialog-preset'
import { NEW_WORKTREE, NO_WORKTREE } from '@src/renderer/src/sessions/worktree-choice'

const withTicket = {
  name: '',
  prompt: '',
  ticket: {
    path: 'a/03.md',
    label: '#03',
    moveTo: { id: 'doing', title: 'In Arbeit' },
    defaultMove: true,
    alreadyLinked: false,
    phase: { action: 'Umsetzen', explain: '' }
  }
} as DialogPreset

function setup(preset?: DialogPreset, features = [{ sunset: false }]) {
  const choice = ref(NO_WORKTREE)
  const ticket = useNewSessionTicket(preset, { features: () => features, worktreeChoice: () => choice.value })
  return { ticket, choice }
}

describe('useNewSessionTicket: Ticket und Verknüpfung im Dialog (technik/249)', () => {
  it('mit Ticket: Phase unter dem Titel, Zielspalte vorgewählt, kein Feld zum Verknüpfen', () => {
    const { ticket } = setup(withTicket)
    expect(ticket.subtitle.value).toContain('#03')
    expect(ticket.moveTitle).toBe('In Arbeit')
    expect(ticket.moveTicket.value).toBe(true)
    expect(ticket.linkField.value).toBe(false)
    expect(ticket.directLink.value).toBe(true)
  })

  it('ohne Ticket: verknüpfen nur mit einem offenen Feature, direkt nur ohne Worktree und Link', () => {
    const { ticket, choice } = setup()
    expect(ticket.subtitle.value).toBeUndefined()
    expect(ticket.linkField.value).toBe(true)
    expect(ticket.directLink.value).toBe(false)
    choice.value = NEW_WORKTREE
    expect(ticket.directLink.value).toBe(true)
    choice.value = NO_WORKTREE
    ticket.link.value = { kind: 'feature', feature: 'f' } as never
    expect(ticket.directLink.value).toBe(true)
    expect(setup(undefined, [{ sunset: true }]).ticket.linkField.value).toBe(false)
  })

  it('aus dem Board eines Features steht die Verknüpfung schon da', () => {
    const link = { kind: 'feature', feature: 'f' } as never
    expect(setup({ name: '', prompt: '', link } as DialogPreset).ticket.link.value).toEqual(link)
  })
})
