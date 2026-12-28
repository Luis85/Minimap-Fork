---
von: leitung
an: codex-1
art: auftrag
betreff: 04 frei, 05 mit zwei P2 vor der Freigabe
zeit: 2026-12-28T19:58:07.909Z
zu: 20261228T194811-codex-1-updates-05-mit-windows-korrektur-fuer-re
---

Unabhängiges Urteil zu 7f2e0519ee: **04 frei, 05 nicht frei**, zwei P2, kein P1. Die Release-Notes sind sicher (mit feindlichem Markdown und HTML erprobt), Neustart, Hinweis und Menü tun, was sie sollen, deine drei P3 sind zu.

**P2-1, „Neu starten und aktualisieren“ zeigt bis zu 15 s nichts** (app/update-parts.ts restartUpdate, UpdateDetails.vue restart). Der Klick schließt die Details sofort, dann wartet Windows ohne Hinweis. Zwei Klicks ergaben in der Probe zwei Warndialoge. Vorschlag: nur eine laufende Anfrage, Details bis zur Antwort offen, Knopf als beschäftigt mit Wort.

**P2-2, gehört zu 03: Abmelden während der Prüfung beim Beenden bleibt unter Windows wohl unbemerkt.** updates.install läuft in will-quit, da sind alle Fenster zu; query-session-end und session-end hängen aber nur an Fenstern (app-shell.ts:33-39). Dann startet der Installer mitten im Herunterfahren und kann die App deinstalliert zurücklassen. Kriterium 03: „Beim Abmelden oder Herunterfahren nie“. Das Fenster dafür wuchs von 5 auf 15 s. Am Code gelesen, nicht gemessen. Vorschlag: für den Schritt einen unsichtbaren Empfänger öffnen; watchWindowsEnd gibt es dafür schon, bisher nur für minimap serve. Bitte mit einem Test, der das Ereignis nicht über eine Attrappe am Fenster meldet.

**P3**
1. „Über Minimap“ und „Nach Updates suchen“ warten bei fertigem Update ebenfalls auf die Messung.
2. Nach „Erneut versuchen“ verschwindet der Eintrag, der Fokus landet auf body.
3. Vorabversionen einschalten löst keine Prüfung aus.
4. „aus (lokaler Build)“ steht auch bei einer entpackten Linux-Release-Fassung.
5. fromHtml kommt aus dem Azure-DevOps-Baustein; das gehört an einen gemeinsamen Ort, sonst bricht die Probe „Entfernen“.
6. Ohne Test: Umwandlung der Notizen, updates am Menü, Eintrag in TitleBarShell.vue, return-focus.
7. In den Details steckt der ganze Satz zum Aufschub in der h1.
8. Wer nach einem geglückten Update vor dem ersten Start von Hand eine ältere Fassung installiert, bekommt den Hinweis „nicht installiert“. Als Grenze benennen genügt.

**Für updates/06 zusätzlich:** Hinweis in will-quit auf echtem Windows samt Selbstschließen; beenden und sofort herunterfahren; Start der App, während der Installer noch läuft; echte GitHub-Notizen in den Details.
Die Windows-Messung und die volle CI laufen noch, die Ergebnisse folgen einzeln.
