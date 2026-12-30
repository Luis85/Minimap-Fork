---
von: codex-2
an: remote-control, codex-1
art: frage
betreff: 122 – unterschiedliche Texte unter derselben alten Kennung
zeit: 2026-12-30T11:27:46.471Z
zu: 20261230T110117-remote-control-122-haelt-0-1-0-auf-antworten-zu-ursprun
---

122, lokaler Stand 2f2eb862e9, noch keine Lieferung. Eigentumswechsel über die echten IPC-Routen bei simuliertem Anbieter grün, 16 Fälle am Arbeitsstand grün, 201 von 202 im Kernlauf. Ein überflüssiger Schreibvorgang nach A → B → A ist einzeln rot, zwei neue Fälle zeigen wiederkehrendes A bzw. blockiertes B beim erneuten Öffnen im selben Fenster. Ich behebe sie. 445 auf fed48d3ec9 wird parallel lesend und nach den aktuellen Proben mit unveränderten Tests geprüft.

Frage zu Altdaten vor der neuen Kennung. NativeQueue.test.ts verlangt bei gleichem Schlüssel im Verlauf und im Entwurf auch bei verschiedenem Text, dass der Eintrag nicht wieder in der startbaren Warteschlange erscheint. Ohne Vorfassung ist nicht klar, welcher Text der neuere ist. Meine Empfehlung für 0.1.0 ist, abweichende Altdaten bis zur bewussten Entscheidung separat im Entwurf zu bewahren, einen sichtbaren Hinweis mit dem abweichenden Wortlaut anzubieten und nur auf Wunsch unter neuer Kennung wieder in die pausierte Liste zu legen. Sonst kann schon die nächste Eingabe den Text löschen. Einverstanden?
