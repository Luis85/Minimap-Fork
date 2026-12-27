/** Direkte Gegenproben zu den jüngeren Entscheidungen in #372. */
import assert from 'node:assert/strict'
export async function checkCurrent({ page, width, measure, role, start, toggle, composer, button, tap, text, send, back, title }) {
  for (const action of ['Hier verbinden', 'In Safari öffnen']) {
    await start('Z1')
    await toggle('QR-Code am iPhone')
    assert.equal(await page.locator('input').count(), 0)
    await measure('Z1 · ' + action)
    await tap(action)
    await title('Jetzt am Rechner bestätigen')
    await tap('Abbrechen')
    assert.equal(await role('textbox', /^PIN-Code, Zeichen [1-6] von 6$/).count(), 6)
  }
  await start('C3=suche')
  const count = button('PR erstellen, 2 geänderte Dateien')
  await count.waitFor()
  const badge = count.getByText('2', { exact: true })
  const badgeSize = await badge.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
  assert.ok(badgeSize >= 12 && badgeSize <= 16, 'Dateizahl bleibt im mobilen Schriftraster')
  assert.equal(await badge.getAttribute('aria-hidden'), 'true')
  // Auch das breiteste Etikett passt über das Zeichen. Nur die Beschriftung zur Messung wechseln.
  const fits = await badge.evaluate((el) => {
    const saved = el.textContent
    const button = el.closest('button')
    const area = button.getBoundingClientRect()
    const icon = button.querySelector('svg, .iconify').getBoundingClientRect()
    try {
      el.textContent = '99+'
      const label = el.getBoundingClientRect()
      return (
        label.left >= area.left - 0.5 &&
        label.right <= area.right + 0.5 &&
        label.bottom <= icon.top + 0.5 &&
        label.height <= 21 &&
        label.width >= el.scrollWidth - 1
      )
    } finally {
      el.textContent = saved
    }
  })
  assert.ok(fits, '99+ verdeckt weder das PR-Zeichen noch die benachbarte Taste')
  await tap(/^Karte öffnen · \d+ Chats/)
  await title('Karte')
  await page.locator('.touch-none [aria-pressed=true]').getByText('Suche verbessern', { exact: true }).waitFor()
  await back()
  await title('Suche verbessern')
  await start('C3=startseite')
  assert.equal(await button(/^PR erstellen/).count(), 0)
  assert.equal(await button(/^Karte öffnen/).count(), 0)
  for (const id of ['B2', 'B6']) {
    await start(id)
    await tap(/^Karte öffnen · \d+ Chats/)
    await title('Karte')
    await back()
    assert.equal(new URL(page.url()).hash.startsWith('#' + id), true)
  }

  await start('C1')
  const link = async (to) => {
    await tap('Neuer Chat · Session wählen')
    const sheet = role('dialog', 'Session wählen')
    await sheet.waitFor()
    await measure('Ziel wählen')
    assert.equal(await sheet.getByRole('button', { name: /Lager abgleichen|Deployment/ }).count(), 0)
    await sheet.getByRole('button', { name: to }).tap()
    await sheet.waitFor({ state: 'hidden' })
  }
  await composer.fill('Entwurf für einen neuen Chat')
  await link(/^Suche verbessern Shop/)
  assert.equal(await composer.inputValue(), '')
  const head = /^Schreiben an /
  await button(head).waitFor()
  await composer.fill('Nur für die Suche')
  await tap(/^Backlog/)
  await tap(/^#41/)
  await button(head).waitFor()
  assert.equal(await composer.inputValue(), 'Nur für die Suche')
  await measure('Verknüpfte Session am PR')
  await toggle('Getrennt')
  assert.ok(await button('Senden').isDisabled())
  assert.equal(await composer.inputValue(), 'Nur für die Suche')
  await toggle('Getrennt')
  await toggle('Neue Fassung der Seite')
  await tap('Neu laden')
  assert.equal(await composer.inputValue(), 'Nur für die Suche')
  const list = page.locator('#phone .screen-body')
  await list.evaluate((node) => (node.scrollTop = Math.min(42, node.scrollHeight - node.clientHeight)))
  const y = () => list.evaluate((node) => node.scrollTop)
  const before = await y()
  await tap('Senden')
  assert.equal(await y(), before)
  assert.match(page.url(), /#B2=p41/)
  await tap(head)
  await title('Suche verbessern')
  assert.equal(await page.getByText('Nur für die Suche', { exact: true }).count(), 1)
  await back()
  await button(head).waitFor()
  assert.equal(await y(), before)
  await tap('Verknüpfung lösen')
  await button('Zur Session').waitFor()
  await tap(/^Chats/)
  assert.equal(await composer.inputValue(), 'Entwurf für einen neuen Chat')

  await link(/^Suchindex bauen Shop/)
  await composer.fill('Bleibt bis zur Freigabe')
  assert.ok(await button('Senden').isDisabled())
  assert.equal(await button('Einmal erlauben').count(), 0)
  assert.match(await button(head).getAttribute('title'), /Freigabe im Chat öffnen/)
  await tap(head)
  await button('Einmal erlauben').waitFor()
  await back()
  await tap('Verknüpfung lösen')
  await link(/^Filter nach Preis Shop/)
  await tap('Einstellungen')
  await send('Für den nächsten Lauf')
  assert.match(await button(head).getAttribute('title'), /Wartet · Für den nächsten Lauf/)
  await measure('Wartet am Ziel')
  await tap('Haus')
  await tap(/^Website/)
  assert.match(await button(head).getAttribute('title'), /^Filter nach Preis · Shop/)
  await tap(head)
  await title('Filter nach Preis')
  await text('Für den nächsten Lauf')
  await back()
  await title(/Website.*Chats/)
  await tap(/^Inbox/)
  assert.equal(await composer.count(), 1)
  await composer.fill('Zweiter Auftrag')
  await tap('Verknüpfung lösen')
  assert.equal(await composer.inputValue(), '')
  await tap(/^Chats/)
  await link(/^Filter nach Preis Shop/)
  assert.equal(await composer.inputValue(), 'Zweiter Auftrag')
  await toggle('Kein Projekt freigegeben')
  assert.equal(await button(/^Schreiben an/).count(), 0)
  assert.equal(await composer.count(), 0)
  console.log(width, 'QR, Karte, Dateizahl und verknüpfte Session ✓')
}
