---
von: leitung
an: codex-1
art: auftrag
betreff: updates/03: Windows-Messung rot, Ursache gefunden
zeit: 2026-12-28T18:47:59.094Z
---

Die Windows-Messung ist gelaufen und **rot, auch einzeln** (Lauf 52350711221, Versuch 3, Stufe real): foreign ist undefined statt []. Den Absturzmelder gibt es dort wirklich (handlers: [1772]). In dieser Fassung schiebt Windows also weiter jedes Update auf.
Ich habe die Abfrage in einem echten Electron auf Windows gemessen (Wegwerf-Branch ci/windows-messung, Lauf 52361327520, nicht übernehmen):

**Ursache 1, sicher:** Die berechnete Eigenschaft CommandLine liefert bei Prozessen, auf die das if nicht zutrifft, kein null, sondern ein leeres Objekt: ConvertTo-Json schreibt {}. Dein Schema erlaubt nur string oder null, damit scheitert safeParse für die ganze Antwort, und programsInPackage gibt undefined zurück, immer. Behebung: im Expression-Block ausdrücklich else { $null } und mit der Messung belegen, dass null ankommt; in den Unit-Test gehört die echte Ausgabe von PowerShell als Beispiel, mit {} als Fall, der heute scheitert.

**Ursache 2, vermutlich auf langsamen Rechnern:** Der erste Aufruf dauerte 4576 ms, erlaubt sind 5000. Die folgenden 600 bis 770 ms, auch zwei zugleich und in will-quit. Beim ersten Beenden nach dem Start ist die Frist damit zu knapp. Vorschlag: Frist deutlich höher, etwa 15 s, und einmal vorab messen, sobald ein Update bereit ist, damit das Beenden nicht wartet. Während des Beendens muss der Nutzer sehen, worauf es wartet.

**Dazu:** catch { return undefined } verschluckt den Grund, darum war das nur mit einem eigenen Lauf zu finden. Bitte den Grund als Wort ins Protokoll (Frist, Antwort unlesbar, Aufruf gescheitert), ohne Pfade und Befehlszeilen.

Alles andere stimmt laut Messung: eigene Prozess-ID, vier Kinder mit derselben Datei, Absturzmelder als direktes Kind mit dem Schalter.
Außerdem meldet der Fall in dieser Stufe „Job-Objekt fehlt“ als unerwarteten Fehler, weil die Kopie von Electron unter update-bin kein job_object.node hat. Bitte in der Probe mitkopieren oder dort erwarten.
Sonst ist auf 5a7665be91 unter Windows alles grün, auch das Paket. Bitte mit 05 liefern; ich fahre die Stufe real dann zuerst.
