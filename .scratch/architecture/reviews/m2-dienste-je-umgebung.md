# agenten-zugriff/54: Ein Auflöser zu den Diensten einer Umgebung

Geprüft: `355411a041371fe2ee7ff227e340e2ad42d62921`, gemergt als `7a4134c9ca` in `stand-m3`; gefahren auf `824affba388d833b31b3ccc0c190fa40cd3b8ce0`. Der Merge kam vor dem Urteil.

**Urteil: frei.** Kein Befund. Code, Rezept und Tests selbst gelesen, ohne zweiten Prüfer.

| Kriterium | Ergebnis |
| --- | --- |
| Ein Auflöser je Art von Aufrufer, Umgebung als Wert | belegt; `plugin` bekommt nur offene Umgebungen, bei denen die Erweiterung an ist, ohne Umgebung gibt es nur Profilweites |
| Dienst entsteht ohne Fenster und endet mit der Umgebung | belegt im ganzen Zusammenbau, gezählt je angelegtem und beendetem Dienst |
| Rezept für einen Eintrag des Fenstervertrags | da, mit Schritten, Strom statt Ereignis und Tests |
| Geteilte Dateien im Rezept | da, als Tabelle |
| Text oder `null` bleibt an der CLI Text | belegt, eine Regel in `cli-flags.ts` für jede Operation |

**Läufe auf `stand-m3`:** Typen, Regeltests, `quality:static`, `quality:change` und Build grün. Unit-Tests der betroffenen Ordner 4692 grün, 3 rot, alle bekannt. E2E 146 von 146: alle Eigenschaften, Jobs 01, 05, 07 und 16. Damit sind auch die Merges zu M2-61, M2-81, M2-82 und UHR-1 geprüft; jeder ergibt nachgerechnet denselben Stand. `quality:health` ist hier nur mit einem Teil der Coverage gefahren und sagt nichts über den Gesamtwert. Nicht gefahren: CI, macOS, Windows.

**Hinweis:** Erweiterungen rufen den Auflöser erst mit agenten-zugriff/48; bis dahin gilt keine als an (`extensionOn: () => false`).
