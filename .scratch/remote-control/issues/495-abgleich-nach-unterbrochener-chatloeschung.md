# 495: Beim Neustart eine unterbrochene Chatlöschung vor dem Abgleich berücksichtigen

**What to build:** Nach einer unterbrochenen Löschung kann der erste Abgleich eines anderen Chats einen älteren Stand verwenden, obwohl die letzte Runde noch auf der Platte liegt.

**Type:** bug

**Status:** needs-triage

## Was passiert

Nach einer unterbrochenen Löschung kann der erste Abgleich eines anderen Chats einen älteren Stand verwenden, obwohl die letzte Runde noch auf der Platte liegt.

Statischer Befund zu [490](490-chat-loeschung-im-alten-bestand-absichern.md), noch nicht nachgestellt. Auf `730d49f9a5` liest [chat-history.ts](../../../src/main/adapters/app-data/chat-history.ts) in `load()` zunächst über `placed()` und `present()` den Bestand. Erst danach stößt `clear()` die ausstehende Bereinigung an. Zwischen dem Ersetzen der Gesamtdatei und dem Ersetzen des Endes passen deren Fassungen nicht zusammen. [old-history.ts](../../../src/main/adapters/app-data/old-history.ts) verwendet dann die Gesamtdatei allein. Die Wiederholung in [old-chats.ts](../../../src/main/adapters/app-data/old-chats.ts) kommt für diesen ersten Abgleich zu spät.

Fehlt der Gesamtdatei die letzte Runde von B, kann der Abgleich einen Konflikt `two-versions` melden und die Rechte einschränken. Der kürzere Verlauf ersetzt den längeren nicht. Stimmen die Runden dagegen überein und ist B seit dem Umzug unverändert, kann der Abgleich einen älteren Titel oder Entwurf aus der Gesamtdatei übernehmen.

## Was passieren sollte

Eine unterbrochene Löschung von A darf weder einen Versionskonflikt für B auslösen noch dessen Titel, Entwurf oder Rechte verändern. A bleibt gelöscht.

## Schritte zum Nachstellen

1. Einen Altbestand mit A und B umziehen. Nur das Ende enthält die letzte Runde von B. Titel, Entwurf und Rechte von B vor dem Versuch festhalten.
2. A löschen und nach dem Ersetzen der Gesamtdatei anhalten, während das bisherige Ende noch neben der Wiederanlaufmarke liegt.
3. Über eine neue Instanz von `chat-history` laden. Den ersten sichtbaren Stand von B und die Hinweise vor und nach der Bereinigung vergleichen. Auf Konflikt und eingeschränkte Rechte achten.
4. Den Versuch mit identischen Runden in Gesamtdatei und Ende wiederholen. Nur das Ende enthält den aktuellen Titel und Entwurf von B. B nach dem Umzug unverändert lassen und beim ersten Laden Titel und Entwurf vergleichen.

## Abnahmekriterien

- [ ] Ein Test über `chat-history.load()` stellt den Neustart im Zwischenzustand nach. Nach der Korrektur stimmt B schon beim ersten Laden, sowohl bei seit dem Umzug unverändertem als auch weitergeführtem Chat.
- [ ] Ein Test bricht nach dem Schreiben der Marke und vor dem Ersetzen der Gesamtdatei ab. Beim Neustart bleibt das passende Ende lesbar und die Löschung wird abgeschlossen.
- [ ] Ein Test löscht einen weiteren Chat C, während die Marke für A noch liegt. Beide Löschungen werden abgeschlossen, B bleibt unverändert und weder A noch C kehren zurück.

## Comments

- 30.12.2026, Gegenprüfung von `a60edd48fe`. Die drei Fälle sind offene Testaufträge. Die direkte Wiederholung von `dropOldChats` in 490 prüft den ersten Abgleich beim Neustart nicht.
