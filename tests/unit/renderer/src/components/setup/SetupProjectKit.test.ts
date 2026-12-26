/**
 * Das Projekt-Kit in „Projekt einrichten“ (geteilte-domaene/11): vier Zustände als Wort, der Diff vor jedem Schreiben, und
 * geschrieben wird erst mit der Antwort darin, nie mit „Einrichten“ des Dialogs.
 */
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import SetupDialog from '@src/renderer/src/components/setup/SetupDialog.vue'
import type { KitStatus } from '@src/shared/project-kit/install'
import type { SetupPlan } from '@src/shared/setup/model'
import { lineDiff } from '@src/shared/util/line-diff'
import { mountWithApp } from '@tests/unit/mount'

const TOKEN = 'a'.repeat(64)
const missing: KitStatus = {
  ...{ state: 'missing', deviation: null, installed: null, offered: 2 },
  ...{ writable: true, removable: false }
}
const current: KitStatus = { ...missing, state: 'current', installed: 2, writable: false, removable: true }
const outdated: KitStatus = { ...missing, state: 'outdated', installed: 1, removable: true }
const edited: KitStatus = { ...outdated, state: 'modified', deviation: 'edited', installed: 2 }
const foreign: KitStatus = { ...missing, state: 'modified', deviation: 'link', writable: false }
const plan: SetupPlan = { kind: 'ready', root: '.scratch', rootLocked: false, agentFile: 'AGENTS.md', items: [] }

async function mountKit(first: KitStatus, language: 'de' | 'en' = 'de', setupPlan: SetupPlan = plan) {
  let now = first
  const ok = <T>(value: T) => ({ ok: true as const, value })
  const change = (after: KitStatus) => vi.fn(async () => ok((now = after)))
  const projectKit = {
    status: vi.fn(async () => ok(now)),
    preview: vi.fn(async () => ok({ status: now, token: TOKEN, diff: lineDiff('alt\n', 'neu\n') })),
    write: change(current),
    remove: change(missing)
  }
  const mounted = mountWithApp(SetupDialog, {
    props: { environmentName: 'Ostlicht' },
    attach: true,
    language,
    api: { setup: { plan: async () => setupPlan }, projectKit: projectKit as never }
  })
  await flushPromises()
  const kit = () => mounted.wrapper.get('.project-kit')
  const click = async (text: string, within = '.project-kit') => {
    const button = mounted.wrapper.findAll(`${within} button`).find((one) => one.text() === text)
    if (!button) throw new Error(`Kein Knopf „${text}“`)
    await button.trigger('click')
    await flushPromises()
  }
  return {
    ...{ ...mounted, api: projectKit, kit, click },
    state: () => kit().get('.state').text(),
    buttons: () =>
      kit()
        .findAll('button')
        .map((one) => one.text()),
    diff: () => mounted.wrapper.find('dialog.mcp-diff-dialog'),
    answer: (text: string) => click(text, 'dialog.mcp-diff-dialog')
  }
}

describe('Zustand als Wort und seine Knöpfe', () => {
  it.each([
    [missing, 'nicht eingerichtet', ['Einrichten …'], 'not set up', ['Set Up …']],
    [current, 'aktuell · Fassung 2', ['Entfernen …'], 'current · version 2', ['Remove …']],
    [
      ...([outdated, 'veraltet · Fassung 1', ['Aktualisieren …', 'Entfernen …']] as const),
      ...(['outdated · version 1', ['Update …', 'Remove …']] as const)
    ],
    [
      ...([edited, 'abweichend · von Hand geändert · Fassung 2', ['Ersetzen …', 'Entfernen …']] as const),
      ...(['modified · edited by hand · version 2', ['Replace …', 'Remove …']] as const)
    ],
    [foreign, 'abweichend · Verweis', [], 'modified · link', []]
  ])('%#: $state', async (status, word, buttons, english, englishButtons) => {
    const german = await mountKit(status)
    expect([german.state(), german.buttons()]).toEqual([word, buttons])
    german.wrapper.unmount()
    const other = await mountKit(status, 'en')
    expect([other.state(), other.buttons()]).toEqual([english, englishButtons])
    other.wrapper.unmount()
  })

  it('steht auch da, wenn der Ordner schon eingerichtet ist', async () => {
    const { state, wrapper } = await mountKit(outdated, 'de', { kind: 'configured', newer: false })
    expect(state()).toBe('veraltet · Fassung 1')
    wrapper.unmount()
  })
})

describe('Schreiben nur auf Klick, nach dem Diff', () => {
  it('Öffnen und „Einrichten …“ zeigen nur; erst die Antwort schreibt, danach steht der neue Zustand da', async () => {
    const { answer, api, click, diff, state, wrapper } = await mountKit(missing)
    expect(api.preview).not.toHaveBeenCalled()
    await click('Einrichten …')
    expect(api.preview).toHaveBeenCalledWith({ action: 'write' })
    expect(diff().get('h1').text()).toBe('„.minimap/kit.mjs“ anlegen?')
    expect(diff().get('tr.added .text').text()).toBe('neu')
    expect(diff().get('tr.removed .text').text()).toBe('alt')
    expect(api.write).not.toHaveBeenCalled()
    await answer('Einrichten')
    expect(api.write).toHaveBeenCalledExactlyOnceWith({ token: TOKEN, replace: false })
    expect(diff().exists()).toBe(false)
    expect(state()).toBe('aktuell · Fassung 2')
    wrapper.unmount()
  })

  it('„Abbrechen“ im Diff ändert nichts', async () => {
    const { answer, api, click, diff, wrapper } = await mountKit(edited)
    for (const action of ['Ersetzen …', 'Entfernen …']) {
      await click(action)
      await answer('Abbrechen')
      expect(diff().exists()).toBe(false)
    }
    expect(api.write).not.toHaveBeenCalled()
    expect(api.remove).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('eine abweichende Datei: „Ersetzen“ und „Entfernen“ sind gefährlich und tragen die Bestätigung', async () => {
    const { answer, api, click, diff, wrapper } = await mountKit(edited)
    await click('Entfernen …')
    expect(diff().get('h1').text()).toBe('„.minimap/kit.mjs“ entfernen?')
    await answer('Abbrechen')
    await click('Ersetzen …')
    expect(diff().get('h1').text()).toBe('„.minimap/kit.mjs“ ersetzen?')
    expect(diff().get('.button.danger').text()).toBe('Ersetzen')
    await answer('Ersetzen')
    expect(api.write).toHaveBeenCalledExactlyOnceWith({ token: TOKEN, replace: true })
    wrapper.unmount()
  })

  it('„Einrichten“ des Dialogs schreibt das Kit nicht mit, auch nicht mit Strg+Enter im Diff', async () => {
    const { api, click, diff, wrapper } = await mountKit(missing)
    await click('Einrichten …')
    await diff().trigger('keydown', { key: 'Enter', ctrlKey: true })
    await flushPromises()
    expect(diff().exists()).toBe(true)
    expect(api.write).not.toHaveBeenCalled()
    expect(wrapper.find('dialog.setup-dialog dialog').exists()).toBe(false)
    wrapper.unmount()
  })

  it('hat sich die Datei nach dem Diff geändert, bleibt er offen und zeigt den neuen Stand', async () => {
    const { answer, api, click, diff, wrapper } = await mountKit(outdated)
    api.write.mockResolvedValueOnce({ reason: 'revision-changed' } as never)
    await click('Aktualisieren …')
    await answer('Aktualisieren')
    expect(api.preview).toHaveBeenCalledTimes(2)
    expect(diff().get('[role="status"]').text()).toBe('Die Datei hat sich geändert. Der Diff zeigt den neuen Stand.')
    wrapper.unmount()
  })

  it('geht es nicht, steht der Grund als Wort da', async () => {
    const { answer, api, click, kit, wrapper } = await mountKit(outdated)
    api.write.mockResolvedValueOnce({ reason: 'write-failed' } as never)
    await click('Aktualisieren …')
    await answer('Aktualisieren')
    expect(kit().get('[role="alert"]').text()).toBe('Nicht geändert: nicht gespeichert')
    api.preview.mockResolvedValueOnce({ reason: 'kit-foreign' } as never)
    await click('Aktualisieren …')
    expect(kit().get('[role="alert"]').text()).toBe('Nicht geändert: Kit nicht von Minimap')
    wrapper.unmount()
  })
})

describe('Fokus (Tastatur und Screenreader)', () => {
  const focused = () => (document.activeElement as HTMLElement | null)?.textContent?.trim()

  it('der Knopf behält ihn, während der Diff geholt wird; geöffnet ist „Abbrechen“ frei, danach geht er zurück', async () => {
    const { answer, api, kit, wrapper } = await mountKit(edited)
    const opened: boolean[] = []
    const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal').mockImplementation(function (this: Element) {
      opened.push(this.querySelector<HTMLButtonElement>('[autofocus]')!.disabled)
    })
    let arrive = (_shown: never): void => {}
    api.preview.mockReturnValueOnce(new Promise<never>((resolve) => (arrive = resolve)))
    const button = kit().get('button')
    ;(button.element as HTMLElement).focus()
    await button.trigger('click')
    expect(button.attributes()).toMatchObject({ 'aria-disabled': 'true' })
    expect(button.attributes()).not.toHaveProperty('disabled')
    expect(focused()).toBe('Ersetzen …')
    await button.trigger('click')
    expect(api.preview).toHaveBeenCalledOnce()
    arrive({ ok: true, value: { status: edited, token: TOKEN, diff: lineDiff('alt\n', 'neu\n') } } as never)
    await flushPromises()
    expect(opened).toEqual([false])
    await answer('Abbrechen')
    expect(focused()).toBe('Ersetzen …')
    showModal.mockRestore()
    wrapper.unmount()
  })

  it('gibt es den Knopf danach nicht mehr, bekommt ihn der nächste im Abschnitt', async () => {
    const { answer, click, kit, wrapper } = await mountKit(missing)
    ;(kit().get('button').element as HTMLElement).focus()
    await click('Einrichten …')
    await answer('Einrichten')
    expect(focused()).toBe('Entfernen …')
    wrapper.unmount()
  })
})
