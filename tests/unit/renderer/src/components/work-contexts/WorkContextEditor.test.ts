import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import type { WorkContextDraftState } from '@src/shared/work-contexts/entries'
import { DRAFT_DELAY_MS, useWorkContextDraftsStore } from '@src/renderer/src/stores/work-context-drafts'
import { workContexts as englishWorkContexts } from '@src/shared/i18n/en/work-contexts'
import { useViewStore } from '@src/renderer/src/stores/view'
import WorkContextPage from '@src/renderer/src/components/work-contexts/WorkContextPage.vue'

const projectId = '0c1a5f2e-62d6-4f7b-9a26-0e0f7a6f5e11'
const a = '7d444840-9dc0-41e8-a0e4-6c3b2b4b6f11'
const b = '8e555951-9dc0-41e8-a0e4-6c3b2b4b6f22'
const entryA = '5e1f0a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b'
const entryB = '6e1f0a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b'
const other = 'af777b73-9dc0-41e8-a0e4-6c3b2b4b6f44'
const context = (id: string, title: string, entry: string) => ({
  id,
  projectId,
  title,
  revision: 1,
  created: 1,
  updated: 1,
  entries: [{ id: entry, section: 'notes', text: `Text ${title}` }],
  conflicts: []
})
const contexts: Record<string, ReturnType<typeof context>> = {
  [a]: context(a, 'A', entryA),
  [b]: context(b, 'B', entryB)
}

let mounted: { unmount(): void } | undefined
let opened: ReturnType<typeof useWorkContextDraftsStore> | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
  // Ein offener Entwurf sichert sich verzögert: Sonst liefe seine Uhr in einen späteren Test (testarchitektur/121).
  for (const id of Object.keys(opened?.drafts ?? {})) opened?.forget(id)
  opened = undefined
  vi.useRealTimers()
})

async function editor(id: string | undefined, stored: Record<string, WorkContextDraftState[]> = {}) {
  const { wrapper, api, pinia } = mountWithApp(WorkContextPage, {
    attach: true,
    props: { id },
    api: {
      workContexts: {
        read: ({ id: wanted }) => Promise.resolve({ value: contexts[wanted]! }),
        list: () => Promise.resolve({ value: [] }),
        drafts: ({ id: wanted }) => Promise.resolve({ value: stored[wanted] ?? [] }),
        saveDraft: ({ draft }) => Promise.resolve({ value: { ...draft, saved: 9 } }),
        discardDraft: () => Promise.resolve({ value: true as const }),
        structure: () => Promise.resolve({ value: [] }),
        access: () => Promise.resolve({ value: { sections: [], grants: [] } }),
        update: ({ id: wanted, changes }) =>
          Promise.resolve({
            value: {
              ...contexts[wanted]!,
              revision: 2,
              entries: changes.flatMap((change) =>
                change.kind === 'edit' ? [{ id: change.id, section: 'notes', text: change.text }] : []
              )
            }
          })
      }
    }
  })
  mounted = wrapper
  const drafts = (opened = useWorkContextDraftsStore(pinia))
  await flushPromises()
  return { wrapper, api, drafts }
}
type Wrapper = Awaited<ReturnType<typeof editor>>['wrapper']
const textarea = (wrapper: Wrapper) => wrapper.get<HTMLTextAreaElement>('.panel textarea')
/** Öffnet den Abschnitt „Notizen“ zum Bearbeiten (Stift im Kopf des Abschnitts). */
const editNotes = (wrapper: Wrapper) => wrapper.get('button[aria-label="Notizen bearbeiten"]').trigger('click')

describe('Editor eines Arbeitsstands im Hauptbereich (M15, Ticket 53)', () => {
  it('zeigt Titel als Überschrift mit Fokus, Zustand als Wort und die Einträge nach Abschnitten', async () => {
    const { wrapper } = await editor(a)
    expect(wrapper.get('h1').text()).toBe('A')
    expect(document.activeElement).toBe(wrapper.get('h1').element)
    expect(wrapper.get('.meta').text()).toBe('Aktiv · Bestätigt · Version 1')
    // Der Auftragsentwurf über den Reitern ist vom Inhaltseditor unabhängig.
    expect(wrapper.find('.pr-home textarea').exists()).toBe(true)
    expect(wrapper.findAll('h2').map((heading) => heading.text())).toEqual(['Notizen'])
    expect(wrapper.find('.panel textarea').exists()).toBe(false)
    expect(wrapper.get('.section .read').text()).toBe('Text A')
    expect(wrapper.find('.actions .button.primary').exists()).toBe(false)
    await editNotes(wrapper)
    expect(textarea(wrapper).element.value).toBe('Text A')
    expect(textarea(wrapper).attributes('aria-label')).toBe('Notizen, Eintrag 1')
  })

  it('Eingaben gehen in den Entwurf und bleiben beim Wechsel zu einem anderen Stand und zurück erhalten', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const { wrapper, api } = await editor(a)
    await editNotes(wrapper)
    await textarea(wrapper).setValue('Neu in A')
    expect(wrapper.get('.meta').text()).toContain('Entwurf nicht gesichert')
    await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS)
    await flushPromises()
    expect(api.workContexts.saveDraft).toHaveBeenCalledOnce()
    expect(wrapper.get('.meta').text()).toContain('Entwurf gesichert')
    await wrapper.setProps({ id: b })
    await flushPromises()
    expect(wrapper.get('h1').text()).toBe('B')
    expect(wrapper.get('.section .read').text()).toBe('Text B')
    await wrapper.setProps({ id: a })
    await flushPromises()
    // Der Entwurf hält den Abschnitt offen.
    expect(textarea(wrapper).element.value).toBe('Neu in A')
    // Bestätigen führt den Entwurf in eine neue Version.
    await wrapper.get('.actions .button.primary').trigger('click')
    await flushPromises()
    expect(api.workContexts.update).toHaveBeenCalledWith(
      expect.objectContaining({ id: a, base: 1, changes: [expect.objectContaining({ id: entryA, text: 'Neu in A' })] })
    )
    expect(wrapper.get('.meta').text()).toBe('Aktiv · Bestätigt · Version 2')
  })

  it.each([
    ['operation-reused', 'Vorgang schon verwendet'],
    ['invalid', 'Eingabe ungültig']
  ] as const)(
    'bei abgelehnter Bestätigung bleibt die Eingabe sichtbar als Entwurf mit Fehler %s',
    async (reason, message) => {
      const { wrapper, api } = await editor(a)
      await editNotes(wrapper)
      await textarea(wrapper).setValue('Noch offen')
      vi.mocked(api.workContexts.update).mockResolvedValueOnce({ reason })
      await wrapper.get('.actions .button.primary').trigger('click')
      await flushPromises()
      expect(textarea(wrapper).element.value).toBe('Noch offen')
      expect(wrapper.get('.meta').text()).toContain('Entwurf gesichert')
      expect(wrapper.get('.meta').text()).toContain(message)
      expect(wrapper.get('.meta').text()).not.toContain('Bestätigt')
    }
  )

  it('der sichtbare Knopf bestätigt den gezeigten Text, auch wenn der Store vor dem nächsten Bild weiter ist', async () => {
    const { wrapper, api, drafts } = await editor(a)
    await editNotes(wrapper)
    await textarea(wrapper).setValue('Gezeigt')
    const confirm = wrapper.get<HTMLButtonElement>('.actions .button.primary')
    drafts.change(a, 1, { kind: 'edit', id: entryA, text: 'Danach' })
    expect(textarea(wrapper).element.value).toBe('Gezeigt')
    confirm.element.click()
    await flushPromises()
    expect(api.workContexts.update).toHaveBeenCalledWith(
      expect.objectContaining({ id: a, changes: [expect.objectContaining({ id: entryA, text: 'Gezeigt' })] })
    )
    expect(textarea(wrapper).element.value).toBe('Danach')
    expect(drafts.drafts[a]?.changes).toEqual([{ kind: 'edit', id: entryA, text: 'Danach', base: 2 }])
  })

  it('Einträge anlegen und entfernen, Namen ändern: alles im Entwurf, bis bestätigt', async () => {
    const { wrapper, drafts } = await editor(a)
    await editNotes(wrapper)
    await wrapper.get('.section .button.add').trigger('click')
    expect(wrapper.findAll('.panel textarea')).toHaveLength(2)
    await wrapper.findAll('.entry .icon-button')[0]!.trigger('click')
    expect(wrapper.findAll('.panel textarea')).toHaveLength(1)
    // Der Name steht unter „Name und Verknüpfungen“, aufgeklappt aus dem Kopf.
    await wrapper.get('.refs button').trigger('click')
    await wrapper.get('.details input[type="text"]').setValue('Umbenannt')
    expect(wrapper.get('h1').text()).toBe('Umbenannt')
    expect(drafts.drafts[a]).toMatchObject({ title: 'Umbenannt' })
    await wrapper.get('.actions .button:not(.primary)').trigger('click')
    await flushPromises()
    expect(wrapper.get('h1').text()).toBe('A')
    expect(wrapper.findAll('.panel textarea')).toHaveLength(1)
  })

  it('Text in einem neuen Eintrag geht mit dem Anlegen in den Entwurf und in die Bestätigung', async () => {
    const { wrapper, api, drafts } = await editor(a)
    await editNotes(wrapper)
    await wrapper.get('.section .button.add').trigger('click')
    await wrapper.findAll('.panel textarea')[1]!.setValue('Neuer Text')
    const added = drafts.drafts[a]?.changes
    expect(added).toEqual([{ kind: 'add', entry: expect.objectContaining({ section: 'notes', text: 'Neuer Text' }) }])
    await wrapper.get('.actions .button.primary').trigger('click')
    await flushPromises()
    expect(api.workContexts.update).toHaveBeenCalledWith(
      expect.objectContaining({
        changes: [{ kind: 'add', entry: expect.objectContaining({ text: 'Neuer Text' }) }]
      })
    )
  })

  it('bietet die Entwürfe anderer Fenster an, nicht nur den neuesten, und übernimmt einen davon', async () => {
    const mine = {
      id: a,
      base: 1,
      operationId: a,
      saved: 5,
      changes: [{ kind: 'edit' as const, id: entryA, text: 'eigen', base: 1 }]
    }
    const foreign = {
      ...mine,
      id: other,
      operationId: other,
      saved: 3,
      changes: [{ kind: 'edit' as const, id: entryA, text: 'fremd', base: 1 }]
    }
    const { wrapper } = await editor(a, { [a]: [foreign, mine] })
    // Der neueste ist der offene Entwurf (Ticket 50), der andere steht darunter.
    expect(textarea(wrapper).element.value).toBe('eigen')
    const offered = wrapper.findAll('.others li')
    expect(wrapper.get('.others h2').text()).toBe('Weitere Entwürfe')
    expect(offered).toHaveLength(1)
    expect(offered[0]!.text()).toMatch(/^Entwurf von .+Übernehmen$/)
    await offered[0]!.get('button').trigger('click')
    await flushPromises()
    expect(textarea(wrapper).element.value).toBe('fremd')
  })

  it.each([
    ['Übernehmen', 'neu'],
    ['Verwerfen', undefined]
  ])(
    'sagt nach dem Verwerfen, dass eine neuere Fassung blieb, und lässt den Nutzer entscheiden: %s',
    async (choice, shown) => {
      const row = { id: other, base: 1, operationId: other, saved: 5 }
      const texted = (text: string) => ({ ...row, changes: [{ kind: 'edit' as const, id: entryA, text, base: 1 }] })
      const stored: Record<string, WorkContextDraftState[]> = { [a]: [texted('alt')] }
      const { wrapper, api, drafts } = await editor(a, stored)
      vi.mocked(api.workContexts.discardDraft).mockImplementation(({ draftSaved }) => {
        if (draftSaved !== stored[a]![0]!.saved) return Promise.resolve({ reason: 'newer-draft' })
        stored[a] = []
        return Promise.resolve({ value: true })
      })
      // Ein anderes Fenster schreibt weiter; dieses kennt nur „alt“.
      stored[a] = [{ ...texted('neu'), saved: 6 }]
      await wrapper.get('.actions .button:not(.primary)').trigger('click')
      await flushPromises()
      expect(wrapper.get('.meta [role="status"]').text()).toBe('Neuere Fassung aus anderem Fenster')
      const offered = wrapper.findAll('.others li')
      expect(offered).toHaveLength(1)
      expect(offered[0]!.text()).toMatch(/^Neuere Fassung aus anderem Fenster · .+Übernehmen\s*Verwerfen$/)
      const buttons = offered[0]!.findAll('button')
      await buttons.find((button) => button.text() === choice)!.trigger('click')
      await flushPromises()
      expect(wrapper.find('.others').exists()).toBe(false)
      expect(drafts.drafts[a]?.changes[0]).toEqual(shown && texted(shown).changes[0])
      expect(wrapper.get('.meta').text()).not.toContain('Neuere Fassung')
    }
  )

  it.each(['weitergeschrieben', 'entfernt'])(
    'nach verlorener Bestätigung ist der Inhalt bestätigt, die Zeile aber %s',
    async (row) => {
      const texted = (text: string, saved: number) => ({
        id: other,
        base: 1,
        operationId: other,
        saved,
        changes: [{ kind: 'edit' as const, id: entryA, text, base: 1 }]
      })
      const stored: Record<string, WorkContextDraftState[]> = { [a]: [texted('eigener Text', 5)] }
      const { wrapper, api } = await editor(a, stored)
      const next = row === 'weitergeschrieben'
      stored[a] = next ? [texted('anderer Text', 6)] : []
      vi.mocked(api.workContexts.update).mockResolvedValueOnce({ reason: 'storage' })
      vi.mocked(api.workContexts.saveDraft).mockResolvedValueOnce({ reason: 'newer-draft' })
      await wrapper.get('.actions .button.primary').trigger('click')
      await flushPromises()
      for (const focused of [false, true]) {
        if (focused) {
          window.dispatchEvent(new Event('focus'))
          await flushPromises()
        }
        expect(textarea(wrapper).element.value).toBe('eigener Text')
        expect(wrapper.get('.meta [role="status"]').text()).toBe('Bestätigt · Abgleich ausstehend')
        expect(wrapper.get('.meta').text()).not.toContain('Nicht gesichert')
        expect(wrapper.findAll('.others li')).toHaveLength(next ? 1 : 0)
      }
      if (!next) return
      await wrapper.get('.others li button').trigger('click')
      await flushPromises()
      expect(textarea(wrapper).element.value).toBe('anderer Text')
      expect(wrapper.get('.meta [role="status"]').text()).toBe('Entwurf gesichert')
      expect(wrapper.findAll('.others li')).toHaveLength(0)
      expect(api.workContexts.update).toHaveBeenCalledTimes(1)
    }
  )

  it('nennt die neuere Fassung auch englisch', () => {
    const { newerDraft, newerFrom, discardNewer } = englishWorkContexts.editor
    expect([newerDraft, newerFrom('10:00'), discardNewer]).toEqual([
      'Newer version from another window',
      'Newer version from another window · 10:00',
      'Discard'
    ])
  })

  it('ohne ID die Übersicht mit Anlegen; ein Stand führt in den Editor', async () => {
    const { wrapper } = await editor(undefined)
    expect(wrapper.get('h1').text()).toBe('Arbeitsstände')
    expect(wrapper.get('.notice').text()).toBe('Noch keine Arbeitsstände')
    await wrapper.get('.actions .button.primary').trigger('click')
    expect(wrapper.find('form input').exists()).toBe(true)
    await wrapper.setProps({ id: a })
    await flushPromises()
    await wrapper.get('.back-link').trigger('click')
    await flushPromises()
    expect(useViewStore().view).toEqual({ kind: 'workContext' })
  })
})
