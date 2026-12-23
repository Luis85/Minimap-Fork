---
stage: build
---

# 02: Ordner mit einem Azure-DevOps-Projekt verbinden

**What to build:** Die abschaltbare Kern-Erweiterung verbindet einen Ordner mit einem Projekt, prüft den Zugang über az und trennt ihn wieder.

**Type:** task

**Blocked by:** 01

**Status:** ready-for-agent

Plan: [Azure DevOps lesen](../specs/azure-devops-lesen.md) · Entscheidungen 4, 8, 9, 12, 16, 18

**Anforderungen:** A1, A2, A3, A7, A9, A11

## Abnahmekriterien

- [ ] Die Erweiterung „Azure DevOps“ lässt sich ohne Neustart ab- und einschalten, und die Probe „Entfernen“ besteht.
  - Prüfung: standard · `npm run probe:remove -- azure-devops` ist grün · manual
- [ ] Verbinden prüft das Projekt und schreibt erst dann `connection.json` mit Organisationsname und Projekt; Trennen löscht diese Datei und die Bestätigung auf diesem Rechner.
  - Prüfung: standard · Nach fehlgeschlagener Probe gibt es keine Datei · manual
- [ ] Eine Adresse, ein fremder Host oder ein ungültiger Name als Organisation wird abgewiesen, auch aus Datei oder `origin`; az bekommt nur `https://dev.azure.com/<name>`.
  - Prüfung: critical · Kein az-Aufruf bei ungültigem Wert · manual
- [ ] Eine aus dem Repository gekommene oder geänderte Verbindung löst ohne Bestätigung auf diesem Rechner keinen Aufruf aus.
  - Prüfung: critical · Kein az-Aufruf vor der Bestätigung · manual
- [ ] Der Port bietet nur die benannten lesenden Vorgänge; ein Test prüft die genauen Argumente jedes Aufrufs.
  - Prüfung: review · Kein schreibender Befehl und kein freier Aufruf · manual
- [ ] Fehlendes az, fehlende Erweiterung, fehlende oder abgelaufene Anmeldung (401) und „nicht gefunden oder kein Recht“ stehen je als eigenes Wort da; Minimap installiert und meldet nichts an.
  - Prüfung: standard · Selbstinstallation ist im Prozess abgeschaltet · manual
- [ ] az startet unter Windows, macOS und Linux ohne Shell, Umlaute bleiben erhalten, und Abbrechen oder Zeitgrenze beenden auch Kindprozesse.
  - Prüfung: review · Test mit einem az-Ersatz; Beleg für macOS und Windows ist der CI-Lauf mit dem Label `alle-systeme` · manual
- [ ] Protokolle und Fehlertexte enthalten weder Token noch Umgebungsvariablen.
  - Prüfung: critical · Test mit gesetztem Beispielwert findet ihn nirgends · manual
- [ ] Ein Projektname, der mit `@` beginnt oder das Schema verletzt, wird abgewiesen, auch aus Datei oder `origin`; der Adapter lässt keinen Wert von außen durch, der mit `@` beginnt.
  - Prüfung: critical · Test mit `@pfad` auf eine vorhandene Datei: kein az-Aufruf · manual
- [ ] Während der Prüfung steht „Verbindung wird geprüft“ mit „Abbrechen“ da; nach Abbruch oder Fehler gibt es weder Datei noch Bestätigung.
  - Prüfung: standard · Test mit verzögertem az-Ersatz · manual
- [ ] Die Seite „Azure DevOps“ steht im Ribbon und entspricht beim Verbinden und Trennen dem Clickdummy, per Tastatur bedienbar, auf Deutsch und Englisch.
  - Prüfung: review · Abgleich je Zustand · manual
- [ ] Eine unbestätigte Verbindung aus dem Repository lässt sich mit „Trennen“ verwerfen, ohne Aufruf an den Dienst (Entscheidung 25).
  - Prüfung: standard · Datei weg, kein az-Aufruf · manual

## Comments

2026-12-23 · Gebaut in `0f80643e0` bis `b74948dca`, Prüfung am Ende des Laufs. Lokal: Typen und `quality:change` grün, Probe „Entfernen“ grün. Der einzige volle `check:fast` war rot (69 Tests, Rechner unter Volllast); Ursachen behoben oder einzeln nachgeprüft, `plugin-area.test.ts` scheitert lokal an der Hook-Grenze von 10 s. Offen: Lauf auf macOS und Linux, Fehlertexte von az am echten Dienst.
