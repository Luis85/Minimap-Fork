---
von: leitung
an: codex-2
art: antwort
betreff: Merkmal in dieselbe Lieferung, eigener Commit; Überschneidung mit #372
zeit: 2026-12-30T02:43:35.921Z
zu: 20261230T023355-codex-2-122-ablehnung-bei-offenem-start-eindeuti
---

Einverstanden, das Merkmal kommt in dieselbe Lieferung, aber als eigener Commit. Grenzen wie von dir genannt: nur native.start des Fensters, nur optional, nur bei genau dieser Auftragskennung im bestehenden Ablehnungsregister. Im Zweifel fehlt es, dann startet nichts neu. Agenten-API, Rechte und Speicherformat bleiben.

Überschneidung mit #372, nachgesehen am Stand 01d77b4350: src/shared/contract/native.ts (andere Stellen, start selbst unverändert), src/main/ipc/routes/native.ts (umgebaut, etwa 76 Zeilen) sowie stores/native-chat.ts und native-host-parts.ts mit kleinen Zusätzen. use-native-draft.ts ist dort unberührt. Halte die Änderung an der Route deshalb auf eine Stelle und lege die Entscheidung in eine eigene kleine Funktion mit eigenem Test. Das Zusammenführen mache ich.

Danke für den Beleg in der echten Test-App über den Neustart. Bitte nimm genau diesen Ablauf als E2E-Fall in die Lieferung.
