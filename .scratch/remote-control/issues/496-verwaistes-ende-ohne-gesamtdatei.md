# 496: Ein verwaistes Ende beim Löschen eines Chats berücksichtigen

**What to build:** Fehlt die alte Gesamtdatei, können Daten eines gelöschten Chats in der noch vorhandenen Datei mit den letzten Runden zurückbleiben.

**Type:** bug

**Status:** needs-triage

## Was passiert

Fehlt die alte Gesamtdatei, können Daten eines gelöschten Chats in der noch vorhandenen Datei mit den letzten Runden zurückbleiben.

Statischer Befund auf `730d49f9a5`, noch nicht nachgestellt. [chat-files.ts](../../../src/main/adapters/app-data/chat-files.ts) liefert ohne `native-sessions.json` einen leeren Stempel, selbst wenn `native-sessions-tail.json` existiert. In [chat-history.ts](../../../src/main/adapters/app-data/chat-history.ts) beendet `droppedThere()` dann die Arbeit vor `files.old.drop()`. Die Prüfung in [old-chats.ts](../../../src/main/adapters/app-data/old-chats.ts) würde den fehlenden Bestand bei vorhandenem Ende als Fehlschlag melden, wird auf diesem Weg aber nicht erreicht.

## Was passieren sollte

Die Bereinigung nach [ADR 0067](../../../docs/adr/0067-was-zu-einem-chat-gehoert.md) meldet erst Erfolg, wenn die Einträge des gelöschten Chats auch aus dem verwaisten Ende entfernt sind. Andere Chats bleiben erhalten. Unlesbare und neuere Fassungen bleiben unangetastet und die Bereinigung bleibt offen.

## Schritte zum Nachstellen

1. Ein Testprofil mit eigenen Chatdateien für A und B sowie einem Altbestand mit beiden Chats im Ende anlegen.
2. Nur im Testprofil die alte Gesamtdatei weglassen. A über den normalen Löschweg entfernen und die Bereinigung abwarten.
3. Das alte Ende und den Löschvermerk vor und nach einem Neustart kontrollieren.

## Abnahmekriterien

- [ ] Ein Test über die Chatverwaltung stellt den Fall nach und zeigt nach der Korrektur, dass A nicht zurückbleibt, B unverändert ist und keine Gesamtdatei erfunden wird.
- [ ] Bei unbekannter Fassung oder einem Schreibfehler bleibt die Bereinigung offen. Nach einem behebbaren Fehler kann sie ohne Verlust anderer Einträge wiederholt werden.

## Comments

- 30.12.2026, Einordnung für 0.1.0. **Kein regulärer Entstehungsweg in einer öffentlich ausgelieferten Fassung gefunden.** Im Hauptprojekt war nur `v0.1.0-beta.9` veröffentlicht (16.12.2026, `b5c6915838`). Dort liest und schreibt `src/main/sessions/native-store.ts` ausschließlich die Gesamtdatei. Eine separate Enddatei kennt diese Fassung nicht.
- Erst `3bac7810b0` vom 28.12.2026 führte das Ende ein. Der damalige Schreiber in `native-history.ts` speicherte zuerst die Gesamtdatei erfolgreich und setzte erst danach die Basis des Endes. Das gilt auch direkt vor dem Wechsel zu einzelnen Chatdateien in `20b2572a74`. Ein gewöhnlicher Abbruch zwischen den beiden Ersetzungen aus 490 lässt die Gesamtdatei bestehen.
- Denkbar sind ein unvollständig kopiertes Profil, ein nachträglicher Verlust der Gesamtdatei oder ein Zwischenbuild, der eine bereits beschädigte Gesamtdatei beiseitelegt und vor dem Ersatz abbricht. Private Builds und manuell veränderte Profile sind durch die Prüfung der öffentlichen Releases, Tags und Quellen nicht ausgeschlossen.
- Außerhalb der veröffentlichten Beta gibt es einen konkreten möglichen Weg. Beim [Rückfall des App-Dienstes](../../../scripts/lib/app-dienst-chats.mjs#L95) nimmt `restore` zuerst die Gesamtdatei und danach das Ende vor. Fehlten beide in der Sicherung, sind im fehlgeschlagenen Stand aber beide vorhanden, entfernt `replace` zuerst die Gesamtdatei. Ein Abbruch oder Dateifehler vor dem nächsten Schritt kann das Ende allein zurücklassen. Statisch geprüft, kein betroffener Nutzerstand bekannt.
