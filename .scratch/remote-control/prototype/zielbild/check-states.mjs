/** Gegenproben aus der unabhängigen Durchsicht. Unterbrechungen treten auch zwischen Auswahl und Ausführung auf. */
import assert from 'node:assert/strict'

/** Simulierte Antworten gezielt zurückhalten. Damit hängt ein Verbindungswechsel nicht von der Tippgeschwindigkeit ab. */
export async function delayReplies(page, ...times) {
  const queue = await page.evaluateHandle((times) => {
    const schedule = window.setTimeout
    const pending = []
    window.setTimeout = (fn, delay, ...args) => {
      if (!times.includes(delay)) return schedule.call(window, fn, delay, ...args)
      pending.push(() => fn(...args))
      return 0
    }
    return () => {
      window.setTimeout = schedule
      pending.forEach((send) => send())
      return pending.length
    }
  }, times)
  return async () => {
    const responses = await queue.evaluate((release) => release())
    await queue.dispose()
    assert.equal(responses, times.length)
  }
}

export async function checkStates({
  page,
  width,
  measure,
  role,
  start,
  toggle,
  composer,
  field,
  button,
  tap,
  text,
  send,
  back,
  title
}) {
  const within = async (target) => {
    const rect = await target.boundingBox()
    const frame = await page.locator('#phone').boundingBox()
    assert.ok(
      rect && frame && rect.y >= frame.y - 1 && rect.y + rect.height <= frame.y + frame.height + 1,
      'Außerhalb des Handys · ' + (await target.innerText())
    )
    assert.equal(
      await target.evaluate((el) => {
        const area = el.getBoundingClientRect()
        const hit = document.elementFromPoint(area.x + area.width / 2, area.y + area.height / 2)
        return !!hit && (el.contains(hit) || hit.contains(el))
      }),
      true,
      'Verdeckt · ' + (await target.innerText())
    )
  }
  await start('Z1')
  const digits = field(/^PIN-Code, Zeichen [1-6] von 6$/)
  assert.equal(await digits.count(), 6)
  const pasteCode = async (value) =>
    digits.first().evaluate((field, code) => {
      const data = new DataTransfer()
      data.setData('text/plain', code)
      field.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))
    }, value)
  for (let attempt = 1; attempt <= 5; attempt++) {
    await pasteCode('100 002')
    if (attempt < 5) assert.ok(await digits.first().evaluate((field) => field === document.activeElement))
  }
  await text(/Diese Einladung ist zu Ende/)
  assert.ok(await digits.first().isDisabled())
  await tap('Neuen Code eingeben')
  assert.ok(await digits.first().evaluate((field) => field === document.activeElement))
  await pasteCode('426 813')
  await title('Jetzt am Rechner bestätigen')
  await tap('Am Rechner bestätigt (Beispiel)')
  for (const name of ['Chats', 'Backlog', 'Inbox']) {
    await tap(name)
    await title('Projekte')
    await text('Wähle zuerst ein Projekt.')
  }
  await tap('Einstellungen')
  await text('Dieses Gerät')
  await tap('Haus')
  await tap(/^Website/)
  for (const name of ['Backlog', 'Inbox', 'Chats']) {
    await tap('Haus')
    await tap(new RegExp('^' + name))
    await title(new RegExp('Website.*' + name))
    assert.equal(await page.getByText('Alle Projekte', { exact: true }).count(), 0)
  }

  await start('E2')
  await tap('Agent')
  await tap('Sichern')
  await within(page.getByText('Name fehlt.'))
  assert.ok(await field('Name').evaluate((input) => input === document.activeElement))
  await back()
  assert.equal(await button(/^Neuer Agent/).count(), 0)
  await tap('Agent')
  await field('Name').fill('Prüfer')
  await tap('Sichern')
  await text('Der Name ist in diesem Projekt schon vergeben.')
  await field('Name').fill('Redaktion')
  await field('Aufgabe').fill('Lies die Hilfetexte.')
  await tap('Sichern')
  await title('Redaktion')
  await tap('Freigeben')
  await tap(/^Redaktion/)
  await field('Aufgabe').fill('Prüfe auch die Fehlermeldungen.')
  await tap('Sichern')
  await within(button('Freigeben'))
  await measure('Agent mit geänderter Aufgabe')

  await start('C1')
  await within(page.locator('.waiting-question').first())
  await tap('Aktionen für Suche verbessern')
  for (const choice of ['Nach oben', 'Nach unten']) assert.ok(await role('menuitem', choice).isDisabled())
  await page.keyboard.press('Escape')
  await toggle('Recht „Freigaben und Terminaleingaben“')
  await text('Darf der Agent die Tests für die Suche ausführen?')
  await text('Wann soll der Shop die Adresse prüfen?')
  await text('Terminal · Fortfahren? [j/N]')
  await tap(/^Braucht dich/)
  assert.equal(await page.locator('.waiting-question').count(), 3)
  await tap(/^Suchindex bauen/)
  assert.equal(await button('Einmal erlauben').count(), 0)
  await toggle('Recht „Freigaben und Terminaleingaben“')
  await tap(/Für diese Session erlauben/)
  await text(/Für diese Session erlaubt/)
  assert.ok(await button(/^Nächste/).evaluate((element) => element === document.activeElement))
  await tap(/^Nächste/)
  assert.ok(await page.locator('[data-question]').evaluate((element) => element === document.activeElement))
  await back()
  // Der erledigte Eintrag ist aus dem Fragenfilter verschwunden. Es bleibt die Überschrift.
  assert.equal(await button(/^Suchindex bauen/).count(), 0)
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'H1')
  await tap(/^Braucht dich/)
  await tap(/^Suchindex bauen/)
  await back()
  assert.equal(await page.evaluate(() => document.activeElement.dataset.return), 'Suchindex bauen')

  await start('C3=terminal')
  await tap('J')
  await tap('Esc')
  await tap('Pfeil nach oben')
  await tap('Pfeil nach unten')
  assert.doesNotMatch(await page.locator('pre').innerText(), /j█/)
  await tap('Enter')
  await text(/Antwort N\./)
  await tap('Enter senden')
  await text('Das Skript ist beendet.')
  assert.match(await page.locator('pre').innerText(), /Nichts übertragen/)
  await start('C3=terminal')
  await tap('J')
  await tap('Enter')
  await text(/Antwort j\./)
  await tap('Enter senden')
  assert.match(await page.locator('pre').innerText(), /Übertrage … fertig/)

  // Am echten Feld aus #386 die sichtbaren Zeichen messen, auch nach Umbruch und beim Stoppen (267).
  const checkSymbols = async (expected) => {
    const actual = await page.locator('.remote.dock .phone-composer').evaluate((actions) =>
      Array.from(actions.querySelectorAll('.actions > button, .options > button, :scope > button.round')).flatMap((button) => {
        const area = button.getBoundingClientRect()
        if (!area.width || !area.height) return []
        const icon = button.querySelector('svg, .iconify')?.getBoundingClientRect()
        if (!icon) return [{ name: button.getAttribute('aria-label') }]
        return [
          {
            name: button.getAttribute('aria-label')?.replace(/^Hinzufügen$/, 'Anhängen'),
            size: [area.width, area.height],
            icon: [icon.width, icon.height],
            x: Math.abs(icon.x + icon.width / 2 - area.x - area.width / 2),
            y: Math.abs(icon.y + icon.height / 2 - area.y - area.height / 2),
            top: area.top
          }
        ]
      })
    )
    assert.deepEqual(actual.map((part) => part.name).sort(), [...expected].sort())
    for (const part of actual) {
      assert.deepEqual(part.size, [44, 44], part.name)
      const size = part.name === 'Unterbrechen' ? 14 : 20
      assert.deepEqual(part.icon, [size, size], part.name)
      assert.ok(part.x <= 0.5 && part.y <= 0.5, 'Mitte · ' + JSON.stringify(part))
    }
    const right = actual.filter((part) => part.name !== 'Anhängen')
    assert.ok(
      right.every((part) => Math.abs(part.top - right[0].top) <= 0.5),
      'Ausrichtung · ' + JSON.stringify(right)
    )
  }
  await start('C3=suche')
  const create = 'PR erstellen, 2 geänderte Dateien'
  const actions = ['Anhängen', create, 'Senden']
  await checkSymbols(actions)
  await composer.fill('Eine Zeile')
  await checkSymbols(actions)
  await composer.fill('Zeile eins\nZeile zwei\nZeile drei')
  await checkSymbols(actions)
  await start('C3=filter')
  await checkSymbols(['Anhängen', 'Unterbrechen'])
  await composer.fill('Weitere Angaben')
  await checkSymbols(['Anhängen', 'Senden'])

  // Der Link im Menü bleibt erreichbar. Nach Abschluss erscheint der Knopf wieder (270).
  await tap('Mehr zum Chat')
  await tap(/^#42 · Filter/)
  assert.equal(await button('Abschließen').count(), 0)
  await tap('Prototyp')
  await role('tab', 'Lagen').tap()
  await tap('Ohne Merge geschlossen')
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  await text('Ohne Merge geschlossen')
  await tap('Zur Session')
  await button(create).waitFor()
  assert.equal(await composer.inputValue(), 'Weitere Angaben')
  await checkSymbols(['Anhängen', create, 'Unterbrechen'])
  await composer.focus()
  await checkSymbols(actions)

  // Bei unklarem Ausgang nach dem Rückweg denselben Auftrag prüfen. Der Entwurf bleibt gesperrt.
  await start('C3=suche')
  await tap(create)
  await text('2 geänderte Dateien')
  await field('Titel').fill('Suchbegriff merken')
  await toggle('GitHub antwortet nicht')
  await tap('Draft-PR anlegen')
  await text('Unklar, ob es ankam')
  await tap('Zum Chat')
  await within(button('PR-Status prüfen'))
  assert.equal(await button(/^PR erstellen/).count(), 0)
  await tap(/^Angaben zum Chat/)
  await role('tabpanel', 'Stand').getByRole('button', { name: 'PR-Status prüfen', exact: true }).tap()
  assert.equal(await field('Titel').inputValue(), 'Suchbegriff merken')
  assert.ok(await field('Titel').isDisabled())
  await tap('Prüfen und weiter')
  await title('Suchbegriff merken')
  await tap('Zur Session')
  await title('Suche verbessern')
  assert.equal(await button(/^PR erstellen/).count(), 0)
  assert.equal(await button('PR-Status prüfen').count(), 0)
  await tap('Mehr zum Chat')
  await tap(/^#45 · Suchbegriff merken/)
  await title('Suchbegriff merken')

  // Auch ein alter Direktlink kann darüber keinen zweiten offenen PR erzeugen.
  await start('C7=filter')
  await title('Offener Pull Request')
  assert.equal(await button('Draft-PR anlegen').count(), 0)
  await tap('#42 · Filter')
  await title(/^#42/)

  // Ohne Ziffern im Kopf, aber mit Messwert und Stufe im zugänglichen Namen und unter „Stand“ (273).
  for (const [id, state, reading] of [
    ['suche', 'current', '38 % belegt'],
    ['adresse', 'high', 'ca. 88 % belegt · wird voll'],
    ['ton', 'full', '96 % belegt · fast voll'],
    ['fremd', 'past', '44 % belegt · zuletzt bekannt'],
    ['terminal', 'unknown', 'nicht gemessen'],
    ['startseite', 'current', '0 % belegt · leer']
  ]) {
    await start('C3=' + id)
    const trigger = button('Angaben zum Chat · Kontext ' + reading)
    await trigger.waitFor()
    const ring = trigger.locator('.context-ring')
    assert.equal(await ring.getAttribute('data-state'), state)
    assert.doesNotMatch(await trigger.innerText(), /\d|%|–/)
    const box = await trigger.boundingBox()
    const mark = await ring.boundingBox()
    assert.deepEqual([box.width, box.height, mark.width, mark.height], [44, 44, 20, 20])
    assert.ok(Math.abs(mark.x - box.x - 12) <= 0.5 && Math.abs(mark.y - box.y - 12) <= 0.5, 'Kreis mittig · ' + id)
    assert.equal(await ring.evaluate((el) => getComputedStyle(el, '::before').backgroundImage !== 'none'), state !== 'unknown')
    await trigger.tap()
    await text(reading)
    await measure('Kontext · ' + reading)
  }

  // Weder unser CSS noch das des eingebundenen Felds oder der Bibliothek hinterlässt Tippzustände (259).
  const feedback = await page.evaluate(() => {
    const selectors = []
    function visit(rules) {
      for (const rule of rules) {
        if (rule.selectorText) selectors.push(rule.selectorText)
        if (rule.cssRules) visit(rule.cssRules)
      }
    }
    for (const sheet of document.styleSheets) visit(sheet.cssRules)
    return {
      focus: selectors.some((one) => one.includes(':focus-visible')),
      transient: selectors.filter((one) => /(?<!\\):(?:active|hover)\b/.test(one))
    }
  })
  assert.equal(feedback.focus, true)
  // Vaul injiziert eine eigene Opazitätsregel erst zur Laufzeit. Den Griff am echten Blatt prüfen.
  const handleRule = '[data-vaul-handle]:hover, [data-vaul-handle]:active'
  assert.deepEqual(
    feedback.transient.filter((selector) => selector !== handleRule),
    []
  )
  await start('H1')
  await tap('Prototyp')
  const handle = page.locator('[data-vaul-handle]')
  await handle.waitFor()
  const opacity = () => handle.evaluate((el) => getComputedStyle(el).opacity)
  assert.equal(await opacity(), '1')
  await handle.hover()
  await page.mouse.down()
  assert.equal(await opacity(), '1')
  await page.mouse.up()

  await start('C3=suche')
  const reading = await delayReplies(page, 1400)
  await send('Lange Nachricht '.repeat(32))
  const history = page.locator('#phone .screen-body')
  assert.ok(await history.evaluate((box) => box.scrollTop > 100))
  await history.evaluate((box) => box.scrollTo(0, 12))
  await reading()
  const response = 'Ist notiert. Ich baue es ein und melde mich mit dem Ergebnis.'
  await text(response)
  assert.equal(await history.evaluate((box) => box.scrollTop), 12, 'Antwort verschiebt die Lesestelle')
  await send('Noch eine Sache')
  await within(page.getByText('Noch eine Sache', { exact: true }))

  await start('C3=suche')
  const deliver = await delayReplies(page, 1400)
  await send('Erster Auftrag')
  await toggle('Getrennt')
  await send('Bei Trennung versendet')
  await text(/Unbestätigt/)
  await deliver()
  assert.equal(await page.getByText(response).count(), 0)
  await toggle('Getrennt')
  await text(response)
  await text('Angekommen. Ich kümmere mich darum.')
  assert.equal(await page.getByText(response).count(), 1)
  assert.equal(await page.getByText(/Unbestätigt/).count(), 0)
  assert.equal(await button('Unterbrechen').count(), 0)
  await text('frei')

  await start('C3=suche')
  await composer.fill('Lokaler Entwurf')
  await tap('Mehr zum Chat')
  await measure('Mehr zum Chat')
  await tap('Umbenennen')
  await field('Name').fill('Neuer Titel')
  await tap('Abbrechen')
  await title('Suche verbessern')
  assert.equal(await composer.inputValue(), 'Lokaler Entwurf')
  await tap('Mehr zum Chat')
  await tap('Umbenennen')
  await field('Name').fill('Neuer Titel')
  await tap('Sichern')
  await title('Neuer Titel')
  await tap(/^Angaben zum Chat/)
  await role('tab', 'Verlauf').tap()
  await page.getByText('Suchen ohne Treffer', { exact: true }).tap()
  await text(/Von 214 Anfragen/)
  await measure('Bericht im Verlauf')
  await tap('Schließen')
  assert.equal(await composer.inputValue(), 'Lokaler Entwurf')
  await tap('Senden')
  await text('Lokaler Entwurf')
  await within(page.getByText('Lokaler Entwurf', { exact: true }))

  await start('C3=filter')
  await send('Preisgrenze mitprüfen')
  await tap('Unterbrechen')
  await measure('Unterbrechen mit wartendem Text')
  await tap('Abbrechen')
  await text('wartet auf das Ende des Laufs')
  await tap('Unterbrechen')
  await tap('Nachricht zurücknehmen')
  await text(/Nachricht zurückgenommen/)
  await send('Zweite Preisgrenze')
  await tap('Unterbrechen')
  await tap('Unterbrechen und senden')
  await text('Danke für die Ergänzung. Ich berücksichtige sie.')
  assert.equal(await page.getByText('Zweite Preisgrenze', { exact: true }).count(), 1)
  assert.equal(await page.getByText('Preisgrenze mitprüfen', { exact: true }).count(), 0)

  await start('C3=suche')
  await button('Abzweigen').first().tap()
  const branch = button('Abzweigen').first()
  assert.equal(await branch.getAttribute('aria-pressed'), 'true')
  await text('Zweig ab „Knapp die Hälfte …“')
  await measure('Vorschau der Ausgangsantwort')
  await branch.tap()
  assert.equal(await branch.getAttribute('aria-pressed'), 'false')
  await branch.tap()
  const subject = 'Projekt '.repeat(4) + 'Hilfe ·👩🏽‍💻'
  const note = subject + ' in der Redaktion'
  await composer.fill(note)
  await toggle('Recht „Sessions starten“')
  assert.ok(await button('Senden').isDisabled())
  await text('Erlaube am Rechner „Sessions starten“. Dein Entwurf bleibt stehen.')
  assert.equal(await composer.inputValue(), note)
  await title('Suche verbessern')
  await toggle('Recht „Sessions starten“')
  await tap('Senden')
  await title(subject + ' …')
  await text(note)
  await measure('Vollständiges Emoji am Ende des Titels')

  await start('UC4')
  await composer.fill('Belegter Ordner')
  await tap('Anhängen')
  const chosen = page.waitForEvent('filechooser')
  await tap('Foto oder Datei')
  await (await chosen).setFiles({ name: 'beispiel.txt', mimeType: 'text/plain', buffer: Buffer.from('Beispiel') })
  await text('beispiel.txt')
  await tap('Senden')
  await text('Hier arbeitet schon ein Chat')
  assert.ok(await button('Senden').isDisabled())
  assert.equal(await composer.inputValue(), 'Belegter Ordner')
  await text('beispiel.txt')
  await measure('Text und Anhang nach abgewiesenem Start')

  await start('B3')
  for (const item of ['Epic', 'Feature']) {
    await tap(item)
    await back()
    assert.equal(await button(new RegExp('^Neues ' + item)).count(), 0)
  }
  await start('B5')
  assert.equal(await button('PR planen').count(), 1)
  await tap('PR planen')
  await field('Titel').fill('Meine Tickets')
  await tap('Ticket hinzufügen')
  const free = page.getByRole('menuitem').first()
  const name = await free.innerText()
  await free.tap()
  await back()
  await tap('PR planen')
  assert.equal(await field('Titel').inputValue(), 'Meine Tickets')
  assert.ok((await page.locator('#phone').innerText()).includes(name.trim()))

  await start('B2=p44')
  await toggle('Getrennt')
  assert.ok(await button('An Autopilot geben').isDisabled())
  await toggle('Getrennt')
  assert.ok(await button('An Autopilot geben').isEnabled())

  await start('C7=p42')
  await field('Titel').fill('Neue Ergebnisse')
  await toggle('PR-Basis hat sich geändert', 'GitHub antwortet nicht')
  await page.getByText('Dateien', { exact: true }).scrollIntoViewIfNeeded()
  await within(page.getByText(/Öffentlich · beispiel/))
  await tap('Draft-PR anlegen')
  await within(page.getByText('Die Basis hat sich geändert', { exact: true }))
  assert.ok(await page.locator('section[aria-live]').evaluate((section) => section === document.activeElement))
  await tap('Vorschau erneuern')
  await within(page.getByText('Vorschau aktualisiert', { exact: true }))
  await tap('Draft-PR anlegen')
  await text('Unklar, ob es ankam')
  await within(page.getByText('Unklar, ob es ankam', { exact: true }))

  await start('I1')
  await role('combobox', 'Agent').selectOption({ label: 'Prüfer' })
  await composer.fill('Nur für Prüfer')
  await tap('Haus')
  await tap(/^Inbox/)
  assert.equal(await role('combobox', 'Agent').inputValue(), 'pruefer')
  assert.equal(await composer.inputValue(), 'Nur für Prüfer')
  await tap('Senden')
  await text('mit Prüfer')

  await start('I2')
  await send('Welche Alternativen gibt es?')
  await text('Welche Alternativen gibt es?')
  await tap('Rabatt einzeln zeigen')
  await within(button('Entscheidung senden'))
  await toggle('Getrennt', 'Neue Fassung der Seite')
  assert.ok(await button('Entscheidung senden').isDisabled())
  await measure('I2 mit beiden Hinweisen und Wahl')
  await within(button(/^Inbox/))
  await toggle('Getrennt', 'Neue Fassung der Seite')
  await tap('Lokal')
  await tap('Einschalten')
  await tap('Lokal')
  await toggle('Ordner ohne Git')
  assert.ok(await button('Lokal').isDisabled())
  await tap('Entscheidung senden')
  assert.equal(await button('Veröffentlichen').count(), 0)
  await text('Rabatt einzeln zeigen')
  assert.equal(await page.getByText('Veröffentlicht', { exact: true }).count(), 0)

  await start('I2=i2')
  await toggle('Getrennt')
  assert.ok(await button('Starten').isDisabled())
  await toggle('Getrennt')
  await tap('Starten')
  await toggle('Getrennt')
  assert.ok(await button('Stoppen').isDisabled())

  await start('F1')
  await composer.fill('Hier fehlt das Menü')
  assert.equal(await button('Ich habe eine Idee').count(), 0)
  assert.equal(await composer.inputValue(), 'Hier fehlt das Menü')
  await start('UC11')
  await tap('Senden')
  await composer.fill('Langer Entwurf '.repeat(44))
  await measure('UC11 mit 660 Zeichen')
  await within(button('Senden'))

  await start('C6')
  await within(button('Auf Karte zeigen'))
  await start('C2')
  await tap('Zusammenführen')
  await tap('Chat Suche verbessern frei')
  await tap(/^Auswahl prüfen/)
  await text('Suche verbessern')
  await tap('Schließen')
  await tap(/^Chats/)
  await tap(/^Suche verbessern/)
  await tap('Mehr zum Chat')
  assert.ok(await button('Archivieren').isDisabled())
  await text(/Ein Zweig arbeitet noch/)
  await measure('Schutz für laufende Zweige')
  console.log(width, 'Rechte, Fokus, Dateien, private Rückfragen, Empfänger, Wiederherstellung und Platz ✓')
}

/** Doppelte Browser-Standardschrift prüft den Umbruch unabhängig von der normalen Gerätebreite. */
export async function checkLarge({ page, width, start, measure, views }) {
  const tab = await page.context().newCDPSession(page)
  try {
    await tab.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 32 } })
    for (const id of [...views, 'C3=terminal', 'UC3', 'UC11']) {
      await start(id)
      assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize), '32px')
      await measure(id + ' · 200 % Schrift')
      if (id === 'C8') {
        for (const name of ['Verlauf', 'Umgebung']) {
          await page.getByRole('tab', { name, exact: true }).tap()
          await measure('Chat · ' + name + ' · 200 % Schrift')
        }
        await page.keyboard.press('Escape')
        await page.getByRole('button', { name: 'Mehr zum Chat', exact: true }).tap()
        await measure('Chat · Aktionen · 200 % Schrift')
      }
    }
    await start('UC3')
    await page.locator('[data-flow]').tap()
    await page.getByRole('button', { name: 'Schritt bewerten', exact: true }).tap()
    await page.getByRole('textbox', { name: 'Vorschlag', exact: true }).fill('Eine sehr lange Verbesserung '.repeat(15))
    await measure('Prüfhilfe · 200 % Schrift')
    await page.getByRole('textbox', { name: 'Vorschlag', exact: true }).clear()
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Prototyp', exact: true }).tap()
    await page.getByRole('dialog', { name: 'Prototyp', exact: true }).waitFor()
    for (const name of ['Ansichten', 'Lagen', 'Abläufe']) {
      const current = page.getByRole('tab', { name, exact: true })
      await current.tap()
      assert.equal(await current.getAttribute('aria-selected'), 'true')
      await measure('Menü · ' + name + ' · 200 % Schrift')
    }
    await page.keyboard.press('Escape')
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
    console.log(width, 'Große Schrift geprüft')
  } finally {
    await tab.send('Page.setFontSizes', { fontSizes: { standard: 16, fixed: 13 } })
    await tab.detach()
  }
}

/** Eine echte Touchfolge prüft auch Ziehen und die Ausnahme an der Kartenkante (224, 225, 260). */
export async function checkGestures({ page, width, start, tap, composer, role }) {
  const client = await page.context().newCDPSession(page)
  const touch = (type, x, y) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 0 }]
    })
  const drag = async (x, y, dx, dy, hold = 0) => {
    await touch('touchStart', x, y)
    if (hold) await page.waitForTimeout(hold)
    for (let i = 1; i <= 6; i++) await touch('touchMove', x + (dx * i) / 6, y + (dy * i) / 6)
    await touch('touchEnd')
  }
  try {
    await start('C3=suche')
    await composer.fill('Bleibt im Chat')
    const offset = () => page.locator('#phone .screen-body').evaluate((box) => box.scrollTop)
    await page.locator('#phone .screen-body').evaluate((box) => box.scrollTo(0, 28))
    const before = await offset()
    await tap('Mehr zum Chat')
    const menu = role('dialog', 'Mehr zum Chat')
    const header = await menu.locator('header').boundingBox()
    await drag(83, header.y + 32, 132, 0)
    await menu.waitFor({ state: 'hidden' })
    assert.match(page.url(), /#C3=suche$/)
    assert.equal(await composer.inputValue(), 'Bleibt im Chat')
    assert.equal(await offset(), before)
    await drag(120, 150, 132, 0)
    await page.waitForURL(/#C1$/)
    await drag(180, 152, -140, 0)
    await page.waitForURL(/#C3=suche$/)
    assert.equal(await composer.inputValue(), 'Bleibt im Chat')
    await start('C2')
    const card = role('button', 'Chat Suche verbessern frei')
    const rect = await card.boundingBox()
    const midX = rect.x + rect.width / 2
    const midY = rect.y + rect.height / 2
    // Viele kleine Bewegungen sind eine einzige Verschiebung. Beim Loslassen darf sich kein Chat öffnen.
    await page.mouse.move(midX, midY)
    await page.mouse.down()
    await page.mouse.move(midX + 26, midY, { steps: 18 })
    await page.mouse.up()
    assert.match(page.url(), /#C2$/)
    assert.ok((await card.boundingBox()).x > rect.x + 20)
    await card.focus()
    await page.keyboard.press('Tab')
    await page.waitForFunction(() => {
      const area = document.activeElement?.closest('.touch-none')?.getBoundingClientRect()
      const current = document.activeElement?.getBoundingClientRect()
      return (
        area &&
        current &&
        current.top >= area.top &&
        current.bottom <= area.bottom &&
        current.left >= area.left &&
        current.right <= area.right
      )
    })
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Enter')
    await page.waitForURL(/#C3=suche$/)
    await start('C2')
    await drag(116, 142, 120, 0)
    assert.match(page.url(), /#C2$/)
    await drag(8, 160, 119, 0)
    await page.waitForURL(/#C1$/)
    const last = page.locator('.chat-row').last()
    await last.scrollIntoViewIfNeeded()
    const row = await last.boundingBox()
    await drag(92, row.y + 30, 0, -78, 570)
    await page.waitForFunction(() =>
      Array.from(document.querySelectorAll('.chat-row')).at(-1)?.innerText.includes('Lager abgleichen')
    )
    assert.match(page.url(), /#C1$/)
    console.log(width, 'Wischen aus der Mitte, offenes Blatt, Kartenrand, langer Druck und Reihenfolge ✓')
  } finally {
    await client.detach()
  }
}
