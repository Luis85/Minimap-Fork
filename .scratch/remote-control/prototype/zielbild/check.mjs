/** Prüft die gebaute Einzeldatei ohne Server. Ein Durchgang je Breite, immer nur ein Browserfenster. */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { checkFlowDocs } from './check-flow-docs.mjs'
import { checkCurrent } from './check-current.mjs'
import { checkStudio, checkEditions } from './check-studio.mjs'
import { checkStart } from './check-start.mjs'
import { checkProduct } from './check-product.mjs'
import { checkReview } from './check-review.mjs'
import { checkStates, checkLarge, checkGestures } from './check-states.mjs'

const views = await checkFlowDocs()
const html = await readFile(new URL('dist/clickdummy.html', import.meta.url))
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
const failures = []
try {
  for (const [width, height] of [
    [320, 568],
    [390, 844]
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' })
    page.setDefaultTimeout(10_000)
    // Der Test liest nie die echte Zwischenablage.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', { value: { readText: async () => 'die ' } })
    })
    page.on('pageerror', (error) => failures.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error') failures.push([width, page.url(), message.text().slice(0, 250)])
    })
    await page.route('**/*', (route) => {
      if (route.request().url().startsWith('http://localhost/clickdummy.html')) {
        return route.fulfill({ contentType: 'text/html', body: html })
      }
      failures.push('Unerwartete Anfrage: ' + route.request().url())
      return route.abort()
    })
    await check(page, width)
    await page.close()
  }
} finally {
  await browser.close()
}
assert.deepEqual(failures, [])

/** Prüft auch Zustände zwischen den Ansichten, etwa das Blatt über der Unterhaltung. */
async function check(page, width) {
  const role = (type, name) => page.getByRole(type, { name, exact: typeof name === 'string' })
  // Je nach Stand von #386 stammt das Menü vom Composer selbst oder aus dem Slot.
  const button = (name) => {
    if (name === 'Anhängen') return role('button', /^(Anhängen|Hinzufügen)$/)
    if (name === 'Foto oder Datei' || name === 'Einfügen') return role('button', name).or(role('menuitem', name))
    return role('button', name)
  }
  const tap = (name) => button(name).tap()
  const field = (name) => role('textbox', name)
  const text = (value) => page.getByText(value, { exact: true }).filter({ visible: true }).first().waitFor()
  const title = (name) => role('heading', name).first().waitFor()
  const back = () => tap('Zurück')
  const toggle = async (...names) => {
    await tap('Prototyp')
    await role('tab', 'Lagen').tap()
    for (const name of names) await role('switch', name).tap()
    await tap('Schließen')
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
  }
  const composer = page.locator('.phone-composer textarea')
  const send = async (value) => {
    await composer.fill(value)
    await tap('Senden')
  }
  const start = async (name) => {
    await page.goto('about:blank')
    await page.goto('http://localhost/clickdummy.html#' + name)
    await page.locator('#app button:visible').first().waitFor()
    await page.evaluate(() => document.fonts.ready)
    if (name.split('=')[0] === 'B9') {
      await button('Bearbeiten').waitFor()
      await page.frameLocator('iframe').locator('#phone .surface > header').waitFor()
    }
  }
  const measured = { states: 0, targets: 0, min: Infinity }
  const measure = async (id) => {
    for (const scope of page.frames()) {
      const { errors, count, min } = await scope.evaluate(() => {
        const result = []
        let count = 0
        let min = Infinity
        const targets = 'button, a[href], input, textarea, select, summary, [role=tab], [role=option], [role=menuitem]'
        for (const el of document.querySelectorAll(targets)) {
          const { width, height, left, right } = el.getBoundingClientRect()
          if (!width || !height || getComputedStyle(el).visibility === 'hidden' || el.closest('[aria-hidden=true]')) continue
          const name = el.getAttribute('aria-label') || el.innerText || el.tagName
          count++
          min = Math.min(min, width, height)
          if (width < 43.99 || height < 43.99) result.push([name, width, height])
          // Die frei verschiebbare Karte hat einen eigenen Ausschnitt.
          if (!el.closest('.touch-none') && (left < -0.5 || right > innerWidth + 0.5)) result.push([name, left, right])
          if (el.tagName === 'BUTTON' && el.scrollWidth > el.clientWidth + 2) result.push([name, 'Überlauf'])
          if (el.tagName === 'BUTTON' && getComputedStyle(el).overflowY === 'hidden' && el.scrollHeight > el.clientHeight + 2)
            result.push([name, 'Höhe', el.scrollHeight, el.clientHeight])
        }
        // Der Knopf kann groß genug sein und trotzdem seine Beschriftung abschneiden.
        for (const part of document.querySelectorAll('button span, [role=tab] span, #phone header div')) {
          if (part.clientWidth <= 3 || !part.clientHeight || part.closest('[aria-hidden=true]') || !part.textContent?.trim())
            continue
          const style = getComputedStyle(part)
          const clips = (axis) => axis === 'hidden' || axis === 'clip'
          const wide = part.scrollWidth > part.clientWidth + 2 && (clips(style.overflowX) || part.matches('header div'))
          const tall = part.scrollHeight > part.clientHeight + 2 && clips(style.overflowY)
          if (wide || tall) result.push(['Beschriftung', part.textContent.trim().slice(0, 60), wide ? 'Breite' : 'Höhe'])
        }
        for (const el of document.querySelectorAll(
          'body, #phone, header, nav, dialog, .dock, .overflow-y-auto, [popover], [role=dialog], [role=tablist], [role=tabpanel]'
        )) {
          if (el.scrollWidth > el.clientWidth + 2) result.push([el.tagName, el.scrollWidth, el.clientWidth])
          if (getComputedStyle(el).overflowY === 'hidden' && el.scrollHeight > el.clientHeight + 2) {
            result.push([el.tagName, 'vertikal abgeschnitten', el.scrollHeight, el.clientHeight])
          }
        }
        const frame = document.querySelector('#phone')
        if (frame) {
          const header = frame.querySelector('.surface > header')
          if (header && Number.parseFloat(getComputedStyle(header).borderBottomWidth) > 0) result.push(['Linie unter dem Kopf'])
          const nav = frame.querySelector('nav[aria-label="Bereiche"]')
          const body = frame.querySelector('.screen-body')
          if (body && body.clientHeight < 44) result.push(['Lesebereich', body.clientHeight])
          if (nav && nav.getBoundingClientRect().bottom > frame.getBoundingClientRect().bottom + 1)
            result.push(['Navigation abgeschnitten'])
        }
        return { errors: result, count, min }
      })
      measured.states++
      measured.targets += count
      measured.min = Math.min(measured.min, min)
      if (errors.length) failures.push({ width, id: scope === page.mainFrame() ? id : id + ' · Vorschau', errors })
    }
  }
  if (process.argv.includes('--seiten')) {
    await checkEditions({ page, width, views, measure, role, start, field, button, tap, title })
    console.log(width, measured.states, 'Messungen mit', measured.targets, 'Zielen, kleinste Kante', measured.min.toFixed(2), 'px')
    return
  }
  const pin = async (digits) => {
    await page.locator('input').first().tap()
    await page.keyboard.type(digits)
  }
  const cases = [
    async () => {
      await pin('111111')
      await text(/Noch 4 Versuche/)
      await pin('426813')
      await tap('Am Rechner bestätigt (Beispiel)')
      assert.equal(await button(/Weiter, wo du warst/).count(), 0)
      await tap(/^Website/)
      await title(/Website.*Chats/)
    },
    async () => {
      await tap(/Weiter, wo du warst/)
      assert.match(await composer.inputValue(), /Aufbau des Index/)
      await tap('Haus')
      await tap(/^Archiv/)
      await text('Noch keine Chats')
      await tap('Haus')
      await tap(/^Website/)
      await tap(/^Inbox/)
      await tap(/^Startseite auf dem Handy/)
      await tap('Haus')
      await tap(/Weiter, wo du warst.*Startseite auf dem Handy/)
      await back()
      await title(/Website.*Inbox/)
      await tap(/^Backlog/)
      await tap(/^Startseite /)
      await tap('Haus')
      await tap(/Weiter, wo du warst.*Startseite/)
      await back()
      await title(/Website.*Backlog/)
    },
    async () => {
      await tap(/^UC3 · 1\/4 Befehl prüfen/)
      await text('Du bist bei C3 · Chat')
      await measure('Schritte')
      await tap('Weiter ausprobieren')
      assert.equal(await composer.count(), 0)
      await tap('Alles erlauben')
      await tap('Abbrechen')
      await measure('Freigabe C')
      await tap('Einmal erlauben')
      await tap(/^Nächste/)
      await tap('Beim Eintippen')
      await back()
      await title(/Shop.*Chats/)
      assert.equal(await button('Chats').count(), 1)
    },
    async () => {
      await composer.fill('Prüfe Suche')
      await composer.evaluate((item) => item.setSelectionRange(6, 6))
      const plus = button('Anhängen')
      const before = await plus.boundingBox()
      await plus.tap()
      await button('Foto oder Datei').waitFor()
      assert.deepEqual(await plus.boundingBox(), before)
      assert.deepEqual(await page.locator('[popover]:popover-open button').allInnerTexts(), ['Einfügen', 'Foto oder Datei'])
      await measure('Plus-Menü')
      await tap('Einfügen')
      await page.waitForFunction(() => document.querySelector('textarea').value === 'Prüfe die Suche')
      await plus.tap()
      await page.keyboard.press('Escape')
      await button('Foto oder Datei').waitFor({ state: 'hidden' })
      await plus.tap()
      const chosen = page.waitForEvent('filechooser')
      await tap('Foto oder Datei')
      await (await chosen).setFiles({ name: 'notiz.txt', mimeType: 'text/plain', buffer: Buffer.from('Beispiel') })
      await text('notiz.txt')
      await measure('Textdatei am ersten Auftrag')
      await tap('Senden')
      await text('notiz.txt')
      await measure('C4 mit Übernahme der Datei')
      assert.equal(await role('combobox', 'Arbeitsordner').locator(':checked').textContent(), 'Hauptordner')
      await tap('Neuer Worktree')
      await tap('Senden')
      await tap('Ja, umsetzen')
      await button('Abzweigen').first().tap()
      await send('Nur den Index prüfen')
      await title('Nur den Index prüfen')
      await back()
      await title('Prüfe die Suche')
    },
    async () => {
      await tap('Auswahl prüfen · 2')
      await text('Ursprung')
      await text('Weitere Quelle')
      await tap('Schließen')
      await page.getByRole('dialog').waitFor({ state: 'hidden' })
      await tap('2 zusammenführen')
      await tap('Adresse prüfen')
      await tap('Mehr zum Chat')
      await tap(/^Pfad/)
      await tap(/^1 · Chat Lieferadresse prüfen/)
      await title('Lieferadresse prüfen')
      await back()
      await title('Pfad')
      await tap('Ton der Fehlermeldungen')
      await title('Ton der Fehlermeldungen')
      await back()
      await title('Pfad')
      await back()
      await tap('Entwurf ansehen')
      await tap('PR-Entwurf prüfen')
      await text('alle, das Repository ist öffentlich')
      await tap('Draft-PR anlegen')
      await tap('An Autopilot geben')
      await tap('Übergeben')
      await tap('Ja')
      await text('zur Prüfung')
      await tap(/^Backlog/)
      await text('Arbeit zur Prüfung bereitgestellt')
    },
    async () => {
      await tap('PR abzweigen')
      await field('Titel').fill('Ergebnisse merken')
      await text('#42 · feature/filter')
      await tap('Draft-PR anlegen')
      await tap('Zur Session')
      await title('Ergebnisse merken')
      assert.equal(await button('PR erstellen').count(), 0)
      await tap('Mehr zum Chat')
      await tap(/^Pfad/)
      await text('3 · Pull Request #42')
      await tap('Auf Karte zeigen')
      await title('Karte')
      await text('Ergebnisse merken')
      await measure('Kartenansicht')
      await back()
      await title('Pfad')
      await back()
      await title('Ergebnisse merken')
      await back()
      await title('Ergebnisse merken')
    },
    async () => {
      await tap('Epic')
      await field('Name').fill('Kaufabschluss')
      await tap('Feature anlegen')
      await field('Name').fill('Lieferadresse')
      for (const name of ['Straße prüfen', 'Ort prüfen']) {
        await field('Neues Ticket').fill(name)
        await tap('Anlegen')
        await role('checkbox', new RegExp(name)).tap()
      }
      await tap(/PR planen mit 2/)
      await field('Titel').fill('Adresse prüfen')
      await tap('Als Entwurf sichern')
      await tap(/^Adresse prüfen/)
      await tap('In Arbeitsstände übernehmen')
      await tap(/^Adresse prüfen.*lokal/)
      await tap(/^Straße prüfen/)
      await role('combobox', 'Status').selectOption({ label: 'erledigt' })
      await back()
      await back()
      await text('1 von 2 erledigt')
      await text('Ticket „Straße prüfen“ jetzt erledigt')
    },
    async () => {
      await tap('Watcher')
      await tap(/^Ticket erstellt/)
      await role('combobox', 'Agent').selectOption('triage')
      await field('Prompt').fill('Prüfe das Ticket')
      await tap('Agent ansehen')
      await tap('Freigeben')
      assert.equal(await field('Prompt').inputValue(), 'Prüfe das Ticket')
      await tap('Watcher aktivieren')
      await tap('Aktivieren')
      await tap(/^Ticket erstellt.*gerade eben/)
      await tap('Session öffnen')
      await text('Gelten mehrere Gutscheine zugleich?')
      await back()
      await title('Watcher')
    },
    async () => {
      await tap(/^Rabatt an der Kasse/)
      await tap('Rabatt einzeln zeigen')
      await composer.fill('Im Warenkorb')
      await tap('Lokal')
      await tap('Einschalten')
      assert.equal(await button('Rabatt einzeln zeigen').getAttribute('aria-pressed'), 'true')
      await tap('Lokal')
      await measure('Vorschau der Reichweite')
      await tap('Senden')
      await text('Rabatt einzeln zeigen. Im Warenkorb')
      await measure('Teilen')
      await tap('Schließen')
      assert.equal(await composer.inputValue(), 'Im Warenkorb')
      await tap('Senden')
      await tap('Veröffentlichen')
      await text('Veröffentlicht')
      await back()
      await title(/Shop.*Inbox/)
    },
    async () => {
      await tap('Mehr zum Chat')
      await tap('Feedback zu Minimap')
      await send('Frage fehlt')
      await tap('Überspringen und prüfen')
      await field(/^Beschreibung/).fill('Die offene Frage fehlt.')
      await back()
      await tap('Weiter zum Entwurf')
      assert.equal(await field(/^Beschreibung/).inputValue(), 'Die offene Frage fehlt.')
      await tap('Veröffentlichen')
      await text('Issue #412 ist angelegt')
      await tap('Zurück zur Arbeit')
      assert.equal(await composer.inputValue(), 'Bitte noch die Umlaute prüfen.')
    },
    async () => {
      await measure('Verbindung und Update')
      await tap('Senden')
      await text(/Unbestätigt/)
      await tap('Prototyp')
      await role('tab', 'Lagen').tap()
      await measure('Prototyp · Lagen')
      await role('switch', 'Getrennt').tap()
      await tap('Schließen')
      await text('Angekommen. Ich kümmere mich darum.')
      await composer.fill('Entwurf')
      await tap('Anhängen')
      const chosen = page.waitForEvent('filechooser')
      await tap('Foto oder Datei')
      await (await chosen).setFiles({ name: 'test.txt', mimeType: 'text/plain', buffer: Buffer.from('Text') })
      await text('test.txt')
      await tap('Neu laden')
      await measure('Warnung vor Verlust der Datei')
      await tap('Trotzdem neu laden')
      assert.equal(await composer.inputValue(), 'Entwurf')
      assert.equal(await page.getByText('test.txt').count(), 0)
      await tap('Prototyp')
      await tap('Zugriff entziehen')
      await tap('Neu koppeln')
      await pin('426813')
      await tap('Am Rechner bestätigt (Beispiel)')
      assert.equal(await button(/Weiter, wo du warst/).count(), 0)
    },
    async () => {
      for (const number of [41, 42, 43]) {
        await tap(new RegExp('^#' + number))
        await title(new RegExp('^#' + number))
        await text('Produktsuche')
        await back()
        await text('3 Pull Requests')
      }
    }
  ]
  for (const [index, run] of cases.entries()) {
    const id = 'UC' + (index + 1)
    try {
      await start(id)
      const progress = page.locator('[data-flow="' + id + '"]')
      assert.equal(await progress.getAttribute('data-reached'), '0')
      const trace = await progress.evaluateHandle((button) => {
        const reached = []
        const observer = new MutationObserver(() => reached.push(Number(button.dataset.reached)))
        observer.observe(button, { attributes: true, attributeFilter: ['data-reached'] })
        return () => {
          observer.disconnect()
          return reached
        }
      })
      await run()
      const count = Number(await progress.getAttribute('data-reached'))
      assert.deepEqual(
        await trace.evaluate((steps) => steps()),
        Array.from({ length: count }, (_, i) => i + 1),
        'Schritt übersprungen'
      )
      await trace.dispose()
      assert.equal(await progress.getAttribute('data-complete'), 'true', 'Letztes Ziel verfehlt · ' + (await progress.innerText()))
      await measure(id)
      console.log(width, id, '✓')
    } catch (error) {
      console.error(width, id, error.message.slice(0, 360), (await page.locator('body').innerText()).slice(-400))
      failures.push([width, id])
    }
  }
  for (const id of [
    ...views,
    'C3=fehlt',
    'C3=suche',
    'C3=fremd',
    'C3=terminal',
    'C3=adresse',
    'C7=p42',
    'styleguide',
    'design-system'
  ]) {
    await start(id)
    await measure(id)
    if (id === 'H1') {
      const tabs = page.getByRole('navigation').getByRole('button')
      const names = await tabs.evaluateAll((items) => items.map((item) => item.getAttribute('aria-label').split(',')[0]))
      assert.deepEqual(names, ['Haus', 'Chats', 'Backlog', 'Inbox', 'Einstellungen'])
      assert.equal(await tabs.first().getAttribute('aria-current'), 'page')
      await toggle('Inbox aus', 'Backlog aus')
      assert.equal(await tabs.count(), 3)
      await measure('Drei Reiter')
      await toggle('Kein Projekt freigegeben')
      await text('Kein Projekt freigegeben')
      await tap('Chats')
      await text('Wähle zuerst ein Projekt.')
      assert.equal(await page.getByText('Shop', { exact: true }).count(), 0)
      await tap('Einstellungen')
      await title('Einstellungen')
      await text('Dieses Gerät')
      assert.equal(await button(/^Agenten/).count(), 0)
      await tap('Haus')
      await measure('Leeres Haus')
      await toggle('Kein Projekt freigegeben', 'Projekt öffnet nicht')
      await tap(/^Archiv/)
      await text(/Öffnen fehlgeschlagen/)
      await measure('Fehlgeschlagener Projektstart')
      await toggle('Projekt öffnet nicht')
      await tap(/^Archiv/)
      await title(/Archiv.*Chats/)
    } else if (id === 'C1') {
      await tap('Ordnen')
      await measure('Ordnen')
      await tap('Fertig')
      await tap(/^Braucht dich/)
      await tap(/^Suchindex bauen/)
      await back()
      assert.equal(await button(/^Braucht dich/).getAttribute('aria-pressed'), 'true')
      await tap(/^Braucht dich/)
      await tap('Aktionen für Suche verbessern')
      await role('menuitem', 'Gruppe wählen').waitFor()
      await measure('Zeilenmenü')
      await role('menuitem', 'Gruppe wählen').tap()
      await field('Gruppenname').fill('Heute')
      await measure('Neue Gruppe')
      await tap('In Gruppe verschieben')
      await title('Heute')
    } else if (id === 'C2') {
      const firstChat = button('Chat Suche verbessern frei')
      await firstChat.waitFor()
      assert.equal(await firstChat.getAttribute('aria-pressed'), 'true')
      await tap('Nächster Baum')
      await text('Baum 2 von 4')
      await tap('Voriger Baum')
      for (let times = 0; times < 5; times++) await tap('Verkleinern')
      await measure('Kleinster Kartenmaßstab')
      await firstChat.waitFor()
      await tap('Auswahl zentrieren')
      await tap('Nur Pfad')
      assert.equal(await button('Nur Pfad').getAttribute('aria-pressed'), 'true')
      await text('Gefiltert')
      await tap('Nur Pfad')
      assert.equal(await button('Nur Pfad').getAttribute('aria-pressed'), 'false')
      await tap('Pfad lesen')
      await title('Pfad')
      await back()
      await title('Karte')
    } else if (id === 'C3') {
      await tap('Mehr zum Chat')
      await tap(/^#41 · Suchindex/)
      await title(/^#41/)
      await back()
      await role('dialog', 'Mehr zum Chat').waitFor()
      await tap('Schließen')
      await title('Suchindex bauen')
      await toggle('Recht „Freigaben und Terminaleingaben“')
      assert.equal(await button('Einmal erlauben').count(), 0)
      await text('Erlaube am Rechner „Freigaben und Terminaleingaben“.')
      await measure('Fehlendes Recht')
    } else if (id === 'C3=fremd') {
      await tap('In neuem Chat fortsetzen')
      await role('checkbox', 'Letzte Antwort').tap()
      await role('checkbox', 'Geänderte Dateien').tap()
      await send('Prüfe den Bestand')
      await tap(/^Übernommen aus/)
      await text(/Gleiche die Lagerbestände/)
      await text(/lager\/abweichungen\.md/)
      assert.equal(await page.getByText(/Von 312 Artikeln/).count(), 0)
      await measure('Gewählter Kontext')
      await back()
      await title('Lager abgleichen')
    } else if (id === 'C3=terminal') {
      const output = role('region', 'Terminalausgabe')
      await output.focus()
      assert.ok(await output.evaluate((node) => document.activeElement === node))
      await tap('Enter')
      await title('Enter senden?')
      await measure('Enter bestätigen')
      await tap('Abbrechen')
      await button('Enter').waitFor()
    } else if (id === 'C3=fehlt') {
      await text('Nicht mehr verfügbar')
      await back()
      await title(/Shop.*Chats/)
    } else if (id === 'C7=p42') {
      await field('Titel').fill('Neuer Filter')
      await toggle('PR-Basis hat sich geändert', 'GitHub antwortet nicht')
      await tap('Draft-PR anlegen')
      await text('Die Basis hat sich geändert')
      await tap('Vorschau erneuern')
      await text('Vorschau aktualisiert')
      await tap('Draft-PR anlegen')
      await text('Unklar, ob es ankam')
      await measure('Antwort auf PR fehlt')
      await tap('Zu #42')
      await tap('PR-Status prüfen')
      assert.equal(await field('Titel').inputValue(), 'Neuer Filter')
      await tap('Prüfen und weiter')
      await title('Neuer Filter')
    } else if (id === 'C7') {
      await field('Titel').fill('Planung bleibt lokal')
      await toggle('Ordner ohne Git')
      await tap('Lokal planen')
      assert.equal(await field('Titel').inputValue(), 'Planung bleibt lokal')
    } else if (id === 'C8') {
      await text('72 % übrig')
      const sheet = role('dialog', 'Angaben zum Chat')
      const initialHeight = (await sheet.boundingBox()).height
      assert.equal(await role('tab', 'Stand').getAttribute('aria-selected'), 'true')
      await role('tab', 'Verlauf').tap()
      await text('Suchen ohne Treffer')
      await page.getByText('Aktive Abos · 1').tap()
      await text('Prüfungen von #41 abgeschlossen')
      await text('30.805')
      assert.equal((await sheet.boundingBox()).height, initialHeight)
      await measure('Erstellte Seiten, Aktivität und Token')
      await role('tab', 'Umgebung').tap()
      await text('Opus')
      assert.equal((await sheet.boundingBox()).height, initialHeight)
      await measure('Anbieter und Umgebung')
      await tap('Schließen')
      await tap(/^Bericht öffnen/)
      await text(/Von 214 Anfragen/)
      await tap('Schließen')
      await tap(/^Angaben zum Chat/)
      assert.equal(await role('tab', 'Stand').getAttribute('aria-selected'), 'true')
      await sheet.getByRole('button', { name: 'PR erstellen', exact: true }).tap()
      await title('Draft-PR anlegen')
      await tap('Abbrechen')
      await title('Suche verbessern')
    } else if (id === 'B2') {
      for (const name of ['Änderungen', 'Prüfungen', 'Diskussion']) {
        await role('tab', name).tap()
        await measure('B2 · ' + name)
      }
    } else if (id === 'E1') {
      await tap('Feedback zu Minimap')
      await title('Feedback zu Minimap')
      await back()
      await title('Einstellungen')
      await tap('Abmelden')
      await measure('Abmelden bestätigen')
      await tap('Abmelden')
      await title('Mit deinem Rechner verbinden')
      assert.equal(await page.getByRole('navigation').count(), 0)
    } else if (id === 'design-system') {
      await tap(/^Angaben zum Chat · Kontext/)
      await role('dialog', 'Angaben zum Chat').waitFor()
      await tap('Schließen')
      await page.getByRole('dialog').waitFor({ state: 'hidden' })
      await tap('Mehr zum Chat')
      await role('dialog', 'Mehr zum Chat').waitFor()
      await tap('Schließen')
      await page.getByRole('dialog').waitFor({ state: 'hidden' })
      await tap(/^Backlog/)
      assert.equal(await button(/^Backlog/).getAttribute('aria-current'), 'page')
      assert.match(page.url(), /#design-system$/)
      await tap('Unterbrechen')
      await text('Unterbrochen')
      await role('combobox', 'Beispiel').selectOption({ label: 'Langer Inhalt' })
      await measure('Lange Freigabe')
      await tap('Ablehnen')
      await text('Noch einmal ansehen')
    } else if (id === 'styleguide') {
      const ratios = await page.locator('[data-pair] > b').allTextContents()
      assert.ok(ratios.length >= 12 && ratios.every((value) => Number(value.replace(',', '.')) >= 4.5))
      const outline = await page.locator('[data-outline]').innerText()
      assert.ok(Number(outline.replace(',', '.')) >= 3, 'Kontrast der Feldkante')
    }
  }
  console.log(width, views.length, 'Ansichten geprüft')
  await checkStates({ page, width, measure, role, start, toggle, composer, field, button, tap, text, send, back, title })
  await checkGestures({ page, width, start, tap, composer, role })
  await checkLarge({ page, width, start, measure, views })
  await checkStart({ page, width, measure, role, start, toggle, composer, field, button, tap, text, send, back, title })
  await checkStudio({ page, width, measure, role, start, toggle, composer, field, button, tap, text, send, back, title })
  await checkCurrent({ page, width, measure, role, start, toggle, composer, field, button, tap, text, send, back, title })
  await checkProduct({ page, width, measure, role, start, toggle, composer, field, button, tap, text, send, back, title })
  await checkReview({ page, width, role, tap, button, field, start, text, measure, toggle, composer })
  console.log(width, measured.states, 'Messungen mit', measured.targets, 'Zielen, kleinste Kante', measured.min.toFixed(2), 'px')
}
