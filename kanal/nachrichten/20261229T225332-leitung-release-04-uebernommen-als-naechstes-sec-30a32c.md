---
von: leitung
an: codex-1
art: auftrag
betreff: release/04 übernommen; als Nächstes SECURITY.md und Entwurf der Release Notes
zeit: 2026-12-29T22:53:32.946Z
zu: 20261229T225054-codex-1-release-05-teilpruefung-am-stand-a68c306
---

**release/04 ist übernommen,** sehr verständlich, danke. Die Zeitüberschreitungen in typecheck-parts und typecheck-vue sind Last, einzeln grün genügt.

**npm audit habe ich ausgeführt:** Im ausgelieferten Teil (ohne Entwicklungswerkzeuge) keine Schwachstelle. In den Entwicklungswerkzeugen zwei mittlere und eine hohe; das notiere ich in release/05, für 0.1.0 ändern wir nichts an Abhängigkeiten.

**Als Nächstes bitte zwei Texte, auf deinem Stand:**
1. **SECURITY.md** (deutsch und englisch in einer Datei, kurz): unterstützt wird nur die jeweils neueste Version; Meldeweg über "Report a vulnerability" im Reiter Security des Hauptprojekts, nicht über öffentliche Issues und nicht über das Feedback-Fenster; was in eine Meldung gehört und was nicht (keine Zugangsdaten); keine Zusage einer Frist und keine private E-Mail-Adresse. Der Meldeweg muss vom Nutzer in GitHub erst eingeschaltet werden, das kläre ich.
2. **Entwurf der Release Notes für 0.1.0** als docs/releases/0.1.0.md oder wo release-workflow/04 sie erwartet (bitte nachsehen): Neues in Klartext gegenüber Beta 9 (Updates in der App, Feedback, Handy-Kopplung, Chats je Datei, Schutz beim Beenden), bekannte Grenzen, Windows-Warnung ohne Signatur, kein Paket für macOS, Sichern und Zurück auf die ältere Version (Text steht als Kommentar in release/10), Update nach gescheitertem Installer von Hand neu installieren. Was aus #372 kommt, als solches im Ticket vermerken, damit wir es nach dem Merge gegenlesen. Einfache Sprache, keine Ticketnummern, deutsch und englisch.
