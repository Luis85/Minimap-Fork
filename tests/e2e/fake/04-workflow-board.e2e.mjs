import { expect, find, inPage, innerText, pause, test, waitUntil } from '../support/harness.mjs'
import { host } from '../support/driver.mjs'
import { showFeatures } from '../support/shared.mjs'
import { nordlicht } from '../support/nordlicht.mjs'
import { card, closeDetails, details, useBoardTickets } from '../support/workflow-board.mjs'

// Was von 04 bleibt, nachdem Job 07 „Backlog steuern“ nach tests/e2e/jobs/07-backlog-steuern/ zog (technik/212):
// Maße des Boards im echten Fenster, ohne eigenen Auslöser. Übergeben an technik/218 (Eigenschaften).

/** Ob Seite oder Board seitlich überlaufen. */
const overflows = () =>
  inPage(() =>
    [document.documentElement, document.querySelector('.workflow')].some(
      (element) => element.scrollWidth > element.clientWidth
    )
  )

/** Breite und Kopf der Liste. */
const listWidth = () =>
  inPage(() => {
    const wrap = document.querySelector('.list-wrap')
    return {
      scroll: wrap.scrollWidth,
      client: wrap.clientWidth,
      head: getComputedStyle(document.querySelector('.ticket-list thead')).position
    }
  })

/** Emuliert 1200 × 800: Die Bildschirme der CI-Runner sind kleiner, das Fenster ließe sich nicht so groß ziehen. */
async function at1200(run) {
  await host.viewport.set(1200, 800)
  try {
    await waitUntil(() => inPage(() => window.innerWidth === 1200 && window.innerHeight === 800), {
      timeoutMsg: 'Das Fenster wird nicht 1200 × 800.'
    })
    await pause(300)
    return await run()
  } finally {
    await host.viewport.clear()
  }
}

nordlicht(({ openProject }) => {
  test.describe('Workflow-Board (workflow-board/09)', () => {
    useBoardTickets()

    test('hält Filter, Liste, Details und schmales Fenster in ihrem Platz (workflow-board/28, 46)', async () => {
      await openProject()
      await showFeatures()
      await find('button.feature-row*=Alpha').click()
      await expect(find('h1=Alpha')).toBeVisible()

      // Der Schalter „Nur offene“ bleibt, wo er war, auch wenn der Zähler länger wird.
      const toggleTop = () =>
        inPage(() => Math.round(document.querySelector('.filters .toggle').getBoundingClientRect().top))
      const top = await toggleTop()
      await find('label*=Nur offene').click()
      await expect(find('.result-count')).toHaveText('2 von 3 Tickets · 1 geschlossen ausgeblendet', innerText)
      expect(await toggleTop()).toBe(top)
      await find('label*=Nur offene').click()
      await expect(find('.result-count')).toHaveText('3 von 3 Tickets', innerText)

      // Neben den Details ist die Liste schmal: Sie bricht in zwei Zeilen je Ticket um und rollt nicht seitlich.
      await find('button*=Liste', find('.layout')).click()
      await find('button*=Zwei', find('.ticket-list')).click()
      await expect(find('h2', details())).toHaveText('#02 Zwei', innerText)
      const narrow = await at1200(listWidth)
      expect(narrow.scroll).toBeLessThanOrEqual(narrow.client)
      expect(narrow.head).toBe('absolute')
      // Ohne Details die Tabelle: auch sie bleibt in ihrem Platz.
      await closeDetails()
      const wide = await at1200(listWidth)
      expect(wide.scroll).toBeLessThanOrEqual(wide.client)
      expect(wide.head).not.toBe('absolute')
      await find('button*=Board', find('.layout')).click()
      await expect(find('.columns')).toBeVisible()

      // 1200 × 800 mit offenem Ticket: „Neue Session“ und „Neues Ticket“ bleiben in einer Zeile (workflow-board/28).
      await find('.card-title', card('02')).click()
      await expect(details()).toBeVisible()
      const actions = await at1200(() =>
        inPage(() => {
          const topOf = (selector) => Math.round(document.querySelector(selector).getBoundingClientRect().top)
          return {
            height: document.querySelector('.board-page .actions').getBoundingClientRect().height,
            session: topOf('.board-page .actions .new-session'),
            ticket: topOf('.board-page .actions .new-split .main')
          }
        })
      )
      expect(actions.height).toBeLessThanOrEqual(36)
      expect(actions.ticket).toBe(actions.session)

      // Schmales Fenster: Board, Ticket und Liste laufen nicht seitlich über.
      const size = await host.window.size({ containing: 'Nordlicht' })
      if (!size) throw new Error('Das Fenster Nordlicht hat keine Größe.')
      const [width, height] = size
      const resize = (w, h) => host.window.resize({ containing: 'Nordlicht' }, w, h)
      try {
        await resize(640, height)
        await waitUntil(() => inPage(() => window.innerWidth <= 640), { timeoutMsg: 'Das Fenster wird nicht schmal.' })
        expect(await overflows()).toBe(false)
        await expect(details()).toBeVisible()
        await closeDetails()
        await find('button*=Liste', find('.layout')).click()
        await expect(find('.ticket-list')).toBeVisible()
        expect(await overflows()).toBe(false)
        await find('button*=Board', find('.layout')).click()
        await expect(find('.columns')).toBeVisible()
      } finally {
        await resize(width, height)
      }
    })
  })
})
