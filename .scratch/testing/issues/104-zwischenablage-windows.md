# 104: Leere Zwischenablage in fünf Windows-Journeys eingrenzen

**What to build:** Im Windows-Testprofil den Schreib- und Leseweg der Zwischenablage getrennt prüfen und die Ursache für leere Kopierergebnisse beheben.

**Type:** bug

**Status:** needs-triage

## Was passiert

Fünf Kopierprüfungen lesen nach dem Kopieren einen leeren Text. Der Durchlauf vom 21.12.2026 und die isolierte Wiederholung der fünf Dateien zeigen denselben Befund. Betroffen sind die Jobs 01, 02, 03, 04 und 11.

## Was passieren sollte

Der kopierte Installationsbefehl, die gewählten Codezeilen und die lange Ausgabe stehen als Text in der Zwischenablage.

## Schritte zum Nachstellen

Im isolierten Windows-Testprofil die fünf Dateien claude-code-nachinstallieren, beendete-nachlesen, ausgabe-lesen-und-kopieren, datei-ansehen und ausgabe-der-shell-nutzen mit dem E2E-Läufer ausführen. [Prüfstand](../../architecture/specs/persistenz-pruefung.md).

## Abnahmekriterien

- [ ] Ein Test reproduziert die leere Rückgabe vor der Korrektur. Das Protokoll trennt fehlende Systemzwischenablage, ausbleibende Kopieraktion und verzögerte Bereitstellung, ohne private Inhalte zu protokollieren.
- [ ] Die fünf Prüfungen bestehen mit unveränderten Textvergleichen auf Windows, auch beim erneuten Ausführen.
- [ ] Der Läufer stellt die vorherige Zwischenablage im unterstützten Umfang wieder her und dokumentiert die Grenzen des Testprofils.

## Comments

Die Persistenzprüfung liefert keinen Nachweis für den Kopierweg. Der Fehler ist getrennt von der Freigabe des SQLite-Registers zu bewerten.

21.12.2026 · Beide Läufe im Worktree 784c lieferten für alle fünf Vergleiche Received: "". Der Export von 30fb9f4c4 ließ sich bauen. Ein Lauf mit MINIMAP_E2E_OUT auf diesem Export kam wegen zu geringer freier Speicherkapazität nicht zustande. Beim letzten Startversuch standen 16.414.968 KiB zur Verfügung, für Lauf und Reserve waren 20.829.364 KiB eingeplant. Die Ursache ist offen. Die Clipboard-Implementierung, die Renderer-Dateien und die fünf Testfälle sind gegenüber 30fb9f4c4 unverändert. Das belegt keine Fehlerfreiheit des Zusammenbaus.

25.12.2026 · Beim Übertrag von M1 des Umbaus (Pull Request #369) las die Prüfung datei-ansehen auf Windows nach dem Kopieren zweimal nacheinander eine leere Zwischenablage, auf 4576046ce26124dd54c3928e0c73a1d461f89d09. Gemeldet von der Sitzung, die übertragen hat; hier nicht nachgestellt.

26.12.2026 · Paket 01 auf Windows 11, Testbau von `7e698d6d4b`. `claude-code-nachinstallieren` und `beendete-nachlesen` erhielten jeweils einen leeren Text. Die unabhängige Prüfung derselben Sitzung mit `OpenClipboard(NULL)` scheiterte mit Windows-Fehler 5 (Zugriff verweigert). Kein Inhalt der Zwischenablage wurde dabei ausgelesen. In dieser Sitzung ist ein erfolgreicher Systemzugriff nicht belegt.
