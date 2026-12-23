# 02: Ordner mit einem Azure-DevOps-Projekt verbinden

**What to build:** Die abschaltbare Kern-Erweiterung verbindet einen Ordner mit einem Projekt, prüft den Zugang über az und trennt ihn wieder.

**Type:** task

**Blocked by:** 01

**Status:** needs-triage

Plan: [Azure DevOps lesen](../specs/azure-devops-lesen.md) · Entscheidungen 4, 8, 9, 12

**Anforderungen:** A1, A2, A3, A7, A9, A11

## Abnahmekriterien

- [ ] Die Erweiterung „Azure DevOps“ lässt sich ohne Neustart ab- und einschalten, und die Probe „Entfernen“ besteht.
  - Prüfung: standard · `npm run probe:remove -- azure-devops` ist grün · manual
- [ ] Verbinden prüft das Projekt und schreibt erst dann `connection.json` mit Organisationsname und Projekt; Trennen löscht nur diese Datei.
  - Prüfung: standard · Nach fehlgeschlagener Probe gibt es keine Datei · manual
- [ ] Eine Adresse, ein fremder Host oder ein ungültiger Name als Organisation wird abgewiesen, auch aus Datei oder `origin`; az bekommt nur `https://dev.azure.com/<name>`.
  - Prüfung: critical · Kein az-Aufruf bei ungültigem Wert · manual
- [ ] Eine aus dem Repository gekommene oder geänderte Verbindung löst ohne Bestätigung auf diesem Rechner keinen Aufruf aus.
  - Prüfung: critical · Kein az-Aufruf vor der Bestätigung · manual
- [ ] Der Port bietet nur die benannten lesenden Vorgänge; ein Test prüft die genauen Argumente jedes Aufrufs.
  - Prüfung: review · Kein schreibender Befehl und kein freier Aufruf · manual
- [ ] Fehlendes az, fehlende Erweiterung, fehlende Anmeldung und „nicht gefunden oder kein Recht“ stehen je als eigenes Wort da; Minimap installiert und meldet nichts an.
  - Prüfung: standard · Selbstinstallation ist im Prozess abgeschaltet · manual
- [ ] az startet unter Windows, macOS und Linux ohne Shell, Umlaute bleiben erhalten, und Abbrechen oder Zeitgrenze beenden auch Kindprozesse.
  - Prüfung: review · Geprüft mit einem az-Ersatz auf jedem System · manual
- [ ] Protokolle und Fehlertexte enthalten weder Token noch Umgebungsvariablen.
  - Prüfung: critical · Test mit gesetztem Beispielwert findet ihn nirgends · manual

## Comments
