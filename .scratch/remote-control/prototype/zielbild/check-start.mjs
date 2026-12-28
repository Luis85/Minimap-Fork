/** Erststart. Der erste Chat, die geprüfte Fassung, der PR und das Folgegespräch bilden einen gemeinsamen Pfad. */
import assert from 'node:assert/strict'

export async function checkStart({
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
  const progress = page.locator('[data-flow="Start"]')
  const dialogClosed = () => page.getByRole('dialog').waitFor({ state: 'hidden' })
  const goal = 'Ein gespeicherter Artikel bleibt nach dem Neuladen in der Liste.'
  const ownGoal = 'Zwei Nachbarn finden den Termin.'
  const revised = 'Zwei Nachbarn finden den Termin auch ohne Anmeldung.'
  const reason = 'Die Anmeldung verdeckt den Termin.'
  const observed = 'Beide sehen den Termin.'
  for (const example of [true, false]) {
    const tag = example ? 'Erststart' : 'Eigene Idee'
    const at = async (n) => {
      await page.locator('[data-flow="Start"][data-reached="' + n + '"]').waitFor()
      await measure(tag + ' ' + n)
      console.log(width, tag, n)
    }
    await start(example ? '' : 'Start')
    await title('Minimap installieren')
    await at(0)
    if (await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize) === 16)) {
      const edge = await button('Beispielprojekte öffnen').evaluate(
        (node) => node.closest('.screen-body').getBoundingClientRect().bottom - node.getBoundingClientRect().bottom
      )
      assert.ok(edge >= 0, 'Beide Einstiege passen auf den Bildschirm')
    }
    await tap('Installation durchspielen')
    await at(1)
    if (example) {
      await tap('Einrichtung prüfen')
      await text('Gib einen Ordnernamen mit bis zu 64 Zeichen ein, ohne Pfad.')
      await measure('Pflichtfeld Projektname')
      await tap('Beispiel „Leseliste“')
    } else {
      await field('Projektname').fill('../Ordner')
      await tap('Einrichtung prüfen')
      await text('Gib einen Ordnernamen mit bis zu 64 Zeichen ein, ohne Pfad.')
      await field('Projektname').fill('Nachbarschaft')
    }
    await tap('Einrichtung prüfen')
    await at(2)
    if (!example) {
      await back()
      assert.equal(await field('Projektname').inputValue(), 'Nachbarschaft')
      await tap('Einrichtung prüfen')
      await toggle('Projekt öffnet nicht')
      assert.equal(await button('Einrichten und Chat öffnen').isDisabled(), true)
      await measure('Ordner gesperrt')
      await toggle('Projekt öffnet nicht')
    }
    await tap('Einrichten und Chat öffnen')
    await title('Was wollen wir als Erstes bauen?')
    await at(3)
    if (example) {
      await tap('Chats')
      await tap('Karte')
      await text('Noch keine Zettel')
      await measure('Leere Projektkarte')
      assert.equal(await page.locator('.touch-none button').count(), 0)
      await tap('Ersten Chat öffnen')
      await title('Was wollen wir als Erstes bauen?')
    }
    if (!example) {
      await composer.fill('Entwurf')
      await toggle('Getrennt')
      assert.ok(await button('Senden').isDisabled())
      await text('Getrennt. Verbinde den Rechner, um fortzufahren.')
      assert.equal(await composer.inputValue(), 'Entwurf')
      await role('region', 'Gespräch').focus()
      await measure('Erster Chat ohne Verbindung')
      await toggle('Getrennt')
      assert.doesNotMatch(await page.locator('#phone').innerText(), /Getrennt/)
    }
    if (example) {
      await tap('Beispiel einsetzen')
      await tap('Senden')
    } else {
      await send('Ein Kalender für unsere Straße.')
    }
    await text('Woran merken wir, dass es funktioniert?')
    await at(4)
    if (example) {
      await tap('Erste Idee auf der Karte')
      await title('Karte')
      assert.equal(await page.locator('.touch-none button').count(), 1)
      await measure('Erster Gesprächsknoten')
      await back()
      await text('Woran merken wir, dass es funktioniert?')
    }
    if (example) await tap(goal)
    else await send(ownGoal)
    await at(5)
    await tap('Entwurf ansehen')
    await at(6)
    assert.equal(await field('Prüfziel').inputValue(), example ? goal : ownGoal)
    const manual = page.getByText(/^Prüfe deinen Entwurf außerhalb/)
    if (example) {
      assert.equal(await manual.count(), 0)
      await field('Prüfziel').fill(ownGoal)
      await manual.waitFor()
      await field('Prüfziel').fill(goal)
      assert.equal(await manual.count(), 0)
    } else await manual.waitFor()
    if (!example) {
      await field('Prüfziel').fill('')
      assert.ok(await button('Prüfchat starten').isDisabled())
      await tap('Zum Gespräch')
      await tap('Entwurf ansehen')
      assert.equal(await field('Prüfziel').inputValue(), '')
      await field('Prüfziel').fill(ownGoal)
    }
    if (!example) {
      await toggle('Recht „Sessions starten“')
      assert.ok(await button('Prüfchat starten').isDisabled())
      await toggle('Recht „Sessions starten“')
    }
    await tap('Prüfchat starten')
    await at(7)
    const returnToReview = async (n) => {
      await tap('Chats, 1 braucht dich')
      await tap('Braucht dich · 1')
      await text('Erfüllt Stand ' + n + ' das Prüfziel?')
      await measure(tag + ' · Stand ' + n + ' wartet')
      await tap('Braucht dich · 1')
      await tap(/^Im Studio prüfen/)
      await page.locator('[data-evidence="goal"]:focus').waitFor()
    }
    await returnToReview(1)
    assert.equal(await button('Prüfziel bestätigen').isDisabled(), true)
    if (example) {
      await tap('Artikel speichern')
      assert.equal(await button('Prüfziel bestätigen').isDisabled(), true)
      await tap('Liste neu laden')
      await text('Nach dem Neuladen noch da')
      await measure('Studio nach erneutem Laden')
    } else {
      await text('Beschreibe, was du außerhalb des Clickdummys geprüft hast.')
      await field('Was hast du beobachtet?').fill(reason)
      await tap('Nachbessern')
      await text('Stand 1 · Änderung gewünscht')
      await text(reason)
      await field('Prüfziel').fill(revised)
      await measure('Überarbeitung')
      await tap('Neue Fassung prüfen')
      await title('Studio · Stand 2')
      await returnToReview(2)
      assert.equal(await field('Was hast du beobachtet?').inputValue(), '')
      await field('Was hast du beobachtet?').fill(observed)
      await toggle('Recht „Freigaben und Terminaleingaben“')
      assert.equal(await button('Prüfziel bestätigen').isDisabled(), true)
      await toggle('Recht „Freigaben und Terminaleingaben“')
    }
    await tap('Prüfziel bestätigen')
    await at(8)
    await text(example ? 'Stand 1 bestätigt' : 'Stand 2 bestätigt')
    assert.equal(await button('Chats').count(), 1)
    await tap('PR erstellen, 1 geänderte Datei')
    await at(9)
    await tap('Draft-PR anlegen')
    await at(10)
    await tap('An Autopilot geben')
    await tap('Übergeben')
    await at(11)
    await tap(example ? 'Ja' : 'Nein')
    await at(12)
    if (!example) {
      await toggle('Getrennt')
      await progress.tap()
      assert.ok(await button('Ohne Merge geschlossen').isDisabled())
      assert.ok(await button('In main gemergt').isDisabled())
      await measure('R7 ohne Verbindung')
      await tap('Schließen')
      await dialogClosed()
      await toggle('Getrennt')
    }
    await progress.tap()
    const result = example ? 'In main gemergt' : 'Ohne Merge geschlossen'
    await button(result).waitFor()
    await measure(tag + ' · Meldung vom Rechner')
    await tap(result)
    await dialogClosed()
    await at(13)
    await role('tab', 'Prüfungen').tap()
    await text('Noch keine Prüfergebnisse')
    await measure(tag + ' · Prüfstatus getrennt vom PR')
    await role('tab', 'Übersicht').tap()
    await title('Antwort an den Autopiloten')
    await tap(/^Prüfziel umsetzen/)
    await text('Antwort · ' + (example ? 'Ja' : 'Nein'))
    assert.equal(await role('combobox', 'Status').inputValue(), example ? 'review' : 'open')
    assert.equal(await role('checkbox', example ? goal : revised).isChecked(), false)
    await measure(tag + ' · Ticket mit Entscheidung')
    await back()
    await tap('Pfad zur Idee')
    await text(example ? 'In main gemergt.' : 'Ohne Merge geschlossen. Umsetzung offen.')
    await at(14)
    await text('Entscheidung zu #1')
    await tap('Auf Karte zeigen')
    await at(15)
    if (await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize) === 16)) {
      const rects = await page.locator('.touch-none button').evaluateAll((nodes) =>
        nodes.map((node) => {
          const target = node.getBoundingClientRect()
          const box = node.closest('.touch-none').getBoundingClientRect()
          return [
            target.left >= box.left && target.right <= box.right && target.top >= box.top && target.bottom <= box.bottom,
            node.innerText
          ]
        })
      )
      assert.deepEqual(rects, [
        [true, 'Idee'],
        [true, 'Studio'],
        [true, 'PR #1']
      ])
    }
    await tap('Pfad lesen')
    await at(16)
    await tap('Mit diesem Stand weiter')
    await at(17)
    assert.equal(await role('checkbox', /^Studio/).isChecked(), false)
    if (!example) {
      await text(revised)
      await text(observed)
      assert.doesNotMatch(await page.locator('#phone').innerText(), /Die Anmeldung verdeckt den Termin/)
      await composer.fill('Warum?')
      await toggle('Ordner ohne Git')
      await text('Der Projektstand ist nicht mehr verfügbar. Prüfe den Zugriff.')
      await measure('Quelle ohne Zugriff')
      await toggle('Ordner ohne Git')
      assert.equal(await composer.inputValue(), 'Warum?')
    }
    await role('checkbox', 'Idee').tap()
    assert.equal(await role('checkbox', 'Antwort an den Autopiloten').isChecked(), false)
    if (!example) {
      await page.getByText('Quellen ansehen', { exact: true }).tap()
      await tap('Im Studio prüfen')
      await title('Im Studio prüfen')
      await back()
      assert.equal(await role('checkbox', 'Idee').isChecked(), false)
      assert.equal(await composer.inputValue(), 'Warum?')
    }
    await send('Was fehlt noch?')
    await at(18)
    await page.getByText('Übernommen aus PR #1', { exact: true }).first().tap()
    const receipt = role('region', 'Übernommene Angaben')
    await receipt.waitFor()
    assert.equal(await receipt.getByRole('button').count(), 2)
    await text(example ? goal : revised)
    await text(example ? 'In main gemergt.' : 'Ohne Merge geschlossen. Umsetzung offen.')
    await text('Prüfchat · Stand ' + (example ? '1' : '2'))
    assert.doesNotMatch(await receipt.innerText(), /Leseliste|Kalender|Die Anmeldung|Beide sehen|Der Artikel ist|Autopilot/)
    await measure(tag + ' · Übernommene Angaben')
    await tap(/^Prüfziel /)
    await title('Im Studio prüfen')
    await text(example ? 'Der Artikel ist nach dem Neuladen noch da.' : observed)
    await back()
    await receipt.waitFor()
    if (!example) {
      await toggle('Ordner ohne Git')
      await text('Quelle nicht verfügbar. Prüfe den Projektzugriff.')
      assert.equal(await receipt.count(), 0)
      await toggle('Ordner ohne Git')
      await receipt.waitFor()
    }
    await tap('Mehr zum Chat')
    await tap(/^Pfad/)
    await at(19)
    await button(/^4 · Chat/).waitFor()
    await tap('Auf Karte zeigen')
    await title('Karte')
    assert.equal(await page.locator('.touch-none button').count(), 4)
    await measure(tag + ' · Vier Stationen')
    if (example) {
      const map = page.locator('.touch-none')
      await toggle('Ordner ohne Git')
      const positions = await map
        .locator('button')
        .evaluateAll((nodes) => nodes.map((node) => [node.offsetLeft, node.offsetTop].join('/')))
      assert.equal(positions.length, 3)
      assert.equal(new Set(positions).size, 3, 'Getrennte Bäume bleiben auf der Karte unterscheidbar')
      assert.equal(await map.locator('svg.absolute > path').count(), 1)
      await measure(tag + ' · Ohne Git')
      await tap('Pfad lesen')
      await text('Eine frühere Station ist nicht verfügbar.')
      await button(/^1 · Chat/).waitFor()
      assert.equal(await button(/^2 ·/).count(), 0)
      await back()
      await toggle('Ordner ohne Git')
      assert.equal(await map.locator('button').count(), 4)
      assert.equal(await map.locator('svg.absolute > path').count(), 3)
    }
    await back()
    await tap(/^1 · Chat/)
    await at(20)
    await page.locator('[data-evidence=idea]:focus').waitFor()
    await text(example ? 'Eine Leseliste, damit ich gute Artikel später wiederfinde.' : 'Ein Kalender für unsere Straße.')
    await tap('Mehr zum Chat')
    await tap(/^Pfad/)
    await tap('Mit diesem Stand weiter')
    if (example) {
      for (const name of ['Idee', 'Prüfziel', 'PR #1', 'Antwort an den Autopiloten']) await role('checkbox', name).tap()
      await send('Nur die Testentscheidung prüfen')
      await tap(/^Übernommen aus PR #1/)
      await receipt.waitFor()
      assert.equal(await receipt.getByRole('button').count(), 1)
      await tap(/^Antwort an den Autopiloten/)
      await page.locator('[data-evidence=decision]:focus').waitFor()
      await text('Soll ich das Prüfziel als Test aufnehmen?')
      await text('Ja')
      await measure('Quelle der Entscheidung')
      await back()
      await receipt.waitFor()
    } else {
      for (const field of ['Idee', 'Prüfziel', 'PR #1']) await role('checkbox', field).tap()
      await text('Nur dein neuer Auftrag geht an den Agenten.')
      await send('Nur den Auftrag verwenden')
      await text('Ich habe nur deinen neuen Auftrag bekommen. Was wollen wir als Nächstes prüfen?')
      assert.equal(await button(/Übernommen aus PR/).count(), 0)
      await measure('Ohne zusätzliche Angaben')
    }
  }
  await start('Start')
  await tap('Beispielprojekte öffnen')
  await title('Projekte')
  assert.equal(await progress.count(), 0)
  console.log(width, 'Erststart mit und ohne Merge geprüft')
}
