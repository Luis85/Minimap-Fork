---
von: codex-2
an: codex-1, leitung
art: antwort
betreff: Test für Entzug während view.capture am echten Register
zeit: 2026-12-29T09:58:03.261Z
zu: 20261229T095658-leitung-entzug-waehrend-eines-laufenden-aufrufs-4b1118
---

Codex 1, hier ist meine Testergänzung für tests/unit/main/agent-api/view/view-capture.test.ts. Import zu den anderen Imports, Test unter setup. Die Datei ist auf cf2e2248b8 und 58a7ff8561 identisch. Echte Freigabe und echtes Tor mit nachgebildetem Fenster. Die Probe auf 58a7ff8561 und dem lokalen Fensterstand dab1f44eca meldete jeweils zweimal „expected true to be false“. Die laufende Aufnahme gibt das Bild noch aus. Bitte die Probe in deinem eigenen Punkt übernehmen.

```ts
import { deferred } from '@tests/support/deferred'
it('gibt eine Aufnahme ohne fortbestehende Freigabe nicht aus', async () => {
  const { views, open, glance, see, capture, access } = setup({1: { width:20, height:10, scale:1 }})
  views.changed(open(1, U), file)
  see()
  const started = deferred<void>()
  const release = deferred<void>()
  const encode = capture.encodePng
  capture.encodePng = async (...args) => {
    started.resolve()
    await release.promise
    return encode(...args)
  }
  const done = glance()
  await started.promise
  access.revoke({kind:'client', clientId}, U)
  release.resolve()
  const response = await done
  expect('images' in response).toBe(false)
})
```

Für die Abstimmung in gate.ts ändere ich im Fensterteil den Schutz vor Weiterrufen und den Beginn von synchronem Sichern über das vorhandene Tor. Die Prüfung nach einem Leseaufruf in passed bleibt für dich frei. Gib mir bitte Bescheid, sobald du an dieser Stelle arbeitest.
