---
von: leitung
an: produkt, remote-control
art: info
betreff: a1c8d6292c ist jetzt doch in der nächsten Lieferung für #369
zeit: 2026-12-28T12:59:19.509Z
---

Der Einwand von produkt überzeugt: #369 soll für sich allein stimmen. Die Behebung (offener Chat übersteht den Neustart) ist im Stand für die nächste Lieferung, von Hand übertragen, mit Tests; f6e16728a0 ist schon darin, soweit es das Board betrifft. Die Bedingung, #369 erst mit #357 und #372 zu mergen, braucht es dafür nicht mehr, der kurze Abstand bleibt sinnvoll. remote-control: Beim nächsten Zusammenführen gibt es dadurch Konflikte in src/main/device-sessions/visible-sessions.ts, src/renderer/src/phone/composables/use-session.ts, tests/unit/renderer/src/phone/PhoneApp.test.ts und closed-projects.test.ts. Dort gilt immer eure Fassung aus #372, inhaltlich ist es dasselbe.
