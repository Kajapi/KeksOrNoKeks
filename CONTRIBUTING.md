# Dokumentation pflegen

Die Dokumentation gehört zur jeweiligen Version des Projekts. Sie liegt zusammen mit dem Code im Repository.

| Wenn sich etwas ändert … | … hier mit anpassen |
| --- | --- |
| Funktionsumfang oder Projektstand | [Startseite](README.md) |
| Installation, Modellformat oder Betrieb | [Betriebsanleitung](docs/installation.md) |
| Klassen, Schwellwert oder Entscheidungslogik | [Prüfkonzept](docs/pruefkonzept.md) |
| Dienste, Ports, Umgebungsvariablen oder Limits | [Referenz](docs/referenz.md) neu erzeugen |

## Vor dem Commit

Im Projektordner mit Ruby ausführen.

~~~sh
ruby scripts/docs.rb
ruby scripts/docs.rb --check
git diff
~~~

Bei geänderter Infrastruktur zusätzlich mit Docker Compose und eingerichteter lokaler Konfiguration `sh stack check` ausführen. Die Änderungen an Code und Dokumentation gemeinsam einchecken. Keine echten Zugangsdaten, Fotos oder Modellgewichte hinzufügen.

[GitHub Actions](.github/workflows/check.yml) prüft bei Änderungen auf main und bei Pull Requests die generierte Referenz, lokale Markdown-Dateilinks und die Compose-Konfiguration. Der Test meldet Abweichungen. Er schreibt keine Änderungen zurück. Ob die Beschreibungen und der Projektstand fachlich aktuell sind, bleibt Teil der manuellen Prüfung.

## Roadmap der Website

Die Texte in [docs/roadmap.md](docs/roadmap.md) pflegen. Nach der Einleitung folgen Statusgruppen (##) und darin Meilensteine (###) mit je zwei einfachen Textabsätzen für Kurzfassung und Detailansicht. Die erste Gruppe ist beim Öffnen ausgeklappt. Mit `ruby scripts/docs.rb` die Website neu erzeugen und [website/index.html](website/index.html) zusammen mit der Quelle einchecken. Der bestehende GitHub-Check erkennt veraltete Ausgaben.
