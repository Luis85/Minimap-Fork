import { GUARD_MS } from '@src/renderer/src/phone/composables/use-tap-guard'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PhoneComposer from '@src/renderer/src/phone/components/composer/PhoneComposer.vue'

const composer = (props: Partial<InstanceType<typeof PhoneComposer>['$props']> = {}) =>
  mount(PhoneComposer, {
    attachTo: document.body,
    props: { label: 'Nachricht', placeholder: 'Nachricht', ready: true, modelValue: 'Weiter', ...props }
  })
enableAutoUnmount(afterEach)
afterEach(() => vi.restoreAllMocks())
const send = 'button[aria-label="Senden"]'
const stop = 'button[aria-label="Unterbrechen"]'

it('sendet mit dem Knopf, nicht solange nichts bereit oder etwas unterwegs ist', async () => {
  const view = composer()
  await view.get('form').trigger('submit')
  expect(view.emitted('send')).toHaveLength(1)
  await view.setProps({ locked: true })
  await view.get('form').trigger('submit')
  expect(view.get('textarea').attributes('readonly')).toBeDefined()
  await view.setProps({ locked: false, ready: false })
  await view.get('form').trigger('submit')
  expect(view.emitted('send')).toHaveLength(1)
  expect(view.get(send).attributes('disabled')).toBeDefined()
})

it('zeigt statt des Pfeils ein Ladezeichen, solange der Chat lädt oder etwas unterwegs ist', async () => {
  const view = composer({ waits: true, ready: false })
  const busy = () => view.get(send).attributes('aria-busy')
  expect([busy(), view.get(send).attributes('title')]).toEqual(['true', 'Lädt …'])
  await view.setProps({ waits: false, ready: true, locked: true })
  expect(busy()).toBe('true')
  await view.setProps({ locked: false })
  expect(busy()).toBeUndefined()
})

it('zeigt im Lauf an einem Platz „Unterbrechen“ oder, sobald jemand im Feld schreibt, „Senden“', async () => {
  vi.useFakeTimers()
  const view = composer({ interruptible: true, modelValue: 'Weiter' })
  const shown = () => [view.find(stop).exists(), view.find(send).exists()]
  expect(shown()).toEqual([true, false])
  await vi.advanceTimersByTimeAsync(GUARD_MS)
  await view.get('textarea').trigger('focusin')
  expect(shown()).toEqual([false, true])
  expect(view.get(send).attributes('disabled')).toBeUndefined()
  // Der Weg mit der Tastatur zum Knopf verlässt das Eingabefeld nicht.
  await view.get('textarea').trigger('focusout', { relatedTarget: view.get(send).element })
  expect(shown()).toEqual([false, true])
  await view.setProps({ modelValue: ' ' })
  expect(shown()).toEqual([true, false])
  await view.setProps({ modelValue: 'Weiter' })
  await view.get('textarea').trigger('focusout')
  expect(shown()).toEqual([true, false])
  await view.get(stop).trigger('click')
  expect(view.emitted('interrupt')).toBeUndefined()
  await vi.advanceTimersByTimeAsync(GUARD_MS)
  await view.get(stop).trigger('click')
  expect(view.emitted('interrupt')).toHaveLength(1)
  vi.useRealTimers()
})

it('sendet den Entwurf nicht, wenn der Lauf endet, während jemand „Unterbrechen“ antippt', async () => {
  vi.useFakeTimers()
  const view = composer({ interruptible: true, modelValue: 'Entwurf' })
  await view.setProps({ interruptible: false })
  await view.get('form').trigger('submit')
  expect(view.emitted('send')).toBeUndefined()
  await vi.advanceTimersByTimeAsync(GUARD_MS)
  await view.get('form').trigger('submit')
  expect(view.emitted('send')).toHaveLength(1)
  vi.useRealTimers()
})

it('nennt die Länge erst kurz vor der Grenze des Rechners', async () => {
  const view = composer()
  expect(view.text()).toBe('')
  await view.setProps({ modelValue: 'x'.repeat(3900) })
  expect(view.text()).toBe('3.900 / 4.000')
})

it('lässt die Eingabetaste eine neue Zeile beginnen', async () => {
  const view = composer()
  const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
  view.get('textarea').element.dispatchEvent(enter)
  expect([enter.defaultPrevented, view.emitted('send')]).toEqual([false, undefined])
})

// remote-control/243
describe('das Menü am Plus', () => {
  const add = 'button[aria-label="Hinzufügen"]'
  const words = (view: ReturnType<typeof composer>) => view.findAll('[role=menuitem]').map((item) => item.text())

  it('bietet genau zwei Wege, ohne dem Text Fokus und Schreibmarke zu nehmen', async () => {
    const view = composer()
    const { element } = view.get('textarea')
    element.focus()
    element.setSelectionRange(3, 3)
    await view.get(add).trigger('click', { detail: 1 })
    expect(words(view)).toEqual(['Einfügen', 'Foto oder Datei'])
    expect([document.activeElement, element.selectionStart]).toEqual([element, 3])
    await view.get('.layer').trigger('click')
    expect(words(view)).toEqual([])
    expect([element.value, document.activeElement]).toEqual(['Weiter', element])
  })

  it('nennt den Grund, wo nur Text geht, und lässt das Einfügen weg, wo der Browser es nicht kann', async () => {
    vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue({} as Clipboard)
    const view = composer()
    await view.get(add).trigger('click', { detail: 1 })
    expect(words(view)).toEqual(['Foto oder Datei'])
    expect(view.get('[role=menuitem]').attributes('disabled')).toBeDefined()
    expect(view.get('[role=menu]').text()).toContain('Hier geht nur Text.')
  })

  it('geht mit der Tastatur auf den ersten Eintrag und mit Esc zurück ans Plus', async () => {
    const view = composer()
    view.get<HTMLButtonElement>(add).element.focus()
    await view.get(add).trigger('click', { detail: 0 })
    expect(document.activeElement?.textContent).toBe('Einfügen')
    await view.get('[role=menuitem]').trigger('keydown', { key: 'Escape' })
    expect([words(view), document.activeElement]).toEqual([[], view.get(add).element])
  })
})

// remote-control/231
it('ist in Ruhe eine Kapsel und zeigt den Fokus deutlich, wenn die Tab-Taste hineinführt', async () => {
  const view = composer({ modelValue: '' })
  const form = view.get('form')
  expect(form.classes()).not.toContain('open')
  await view.get('textarea').trigger('focusin')
  await view.get('textarea').trigger('keyup', { key: 'Tab' })
  expect(form.classes()).toEqual(expect.arrayContaining(['open', 'tabbed']))
  await view.get('textarea').trigger('pointerdown')
  expect(form.classes()).not.toContain('tabbed')
})

describe('Bewegung der Textzeile (278)', () => {
  function moving(reduced = false) {
    const finish = vi.fn()
    const animate = vi.fn((_frames: Keyframe[], _timing: unknown) => ({ finish }) as unknown as Animation)
    vi.stubGlobal('matchMedia', () => ({ matches: reduced }))
    const view = composer({ modelValue: '' })
    view.get<HTMLElement>('.editor').element.animate = animate as never
    view.get<HTMLElement>('form').element.animate = vi.fn(() => ({ finish })) as never
    return { view, finish, frames: () => animate.mock.calls.map(([frames]) => frames[0]) }
  }
  afterEach(() => vi.unstubAllGlobals())

  it('gleitet beim Öffnen und blendet den Platzhalter beim Schließen an seinem Platz ein', async () => {
    const { view, finish, frames } = moving()
    await view.get('textarea').trigger('focusin')
    expect(frames()).toEqual([{ transform: expect.stringContaining('translate('), offset: 0 }])
    await view.get('textarea').trigger('focusout')
    // Feld und Zeile halten an, bevor die neue Höhe gemessen wird.
    expect(finish).toHaveBeenCalledTimes(2)
    expect(frames()[1]).toEqual({ opacity: 0, offset: 0 })
  })

  it('bleibt mit wiederhergestelltem Entwurf in Ruhe und wächst erst beim Fokussieren', async () => {
    const { view, frames } = moving()
    await view.setProps({ placeholder: 'Nachricht nachreichen' })
    expect(frames()).toEqual([])
    await view.setProps({ modelValue: 'Weiter' })
    expect(frames()).toEqual([])
    await view.get('textarea').trigger('focusin')
    expect(frames()[0]).toHaveProperty('transform')
  })

  it('blendet mit „Bewegung reduzieren“ nichts ein', async () => {
    const { view, frames } = moving(true)
    await view.get('textarea').trigger('focusin')
    await view.get('textarea').trigger('focusout')
    expect(frames()).toEqual([])
  })
})
