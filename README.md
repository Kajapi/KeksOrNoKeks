# KeksOrNoKeks 🍪

**Wann reicht ein kleines Bildmodell aus, und wann lohnt sich eine zweite Meinung?**

KeksOrNoKeks zeigt am Beispiel von Keksen, wie eine automatisierte Sichtprüfung mit Grenzfällen umgehen kann. Ein Schokokeks ist ein einfacher Test. Bei einem Cracker zeigt sich, ob der Klassifikator die entscheidenden Unterschiede gelernt hat.

**Stand · Live-Bildprüfung v0.1** — Die [geschützte Demo](https://keks.deins.digital/) wertet jedes der sechs Testbilder auf dem VPS aus. Probier Butterkeks und Lebkuchen. Ab 85 % übernimmt n8n das Modellurteil. Darunter holt n8n über OpenRouter eine unabhängige Zweitmeinung ein. Bei Widerspruch, unklarer Antwort oder Ausfall empfiehlt die Demo eine manuelle Prüfung.

[Übergabe](docs/uebergabe.md) · [Installation](docs/installation.md) · [Prüfkonzept](docs/pruefkonzept.md) · [Modelltest v0.1](docs/modell-v0.1.md) · [Technische Referenz](docs/referenz.md) · [Dokumentation pflegen](CONTRIBUTING.md)

## Zielbild für die echte Bildprüfung

Ein Foto aus der Galerie auf das Prüffeld ziehen. Die Website übermittelt die Bild-ID. n8n holt das passende Foto und lässt es auf der CPU klassifizieren. Nur wenn die Konfidenz unter dem gewählten Schwellwert liegt, erhält ein externer Dienst das Bild.

```mermaid
flowchart TD
    G[Galerie] -->|Bild-ID| N[n8n]
    N -->|Foto| M[Lokales Prüfmodell]
    M --> S{Konfidenz hoch genug?}
    S -->|Ja| R[Ergebnis anzeigen]
    S -->|Nein| L[LLM mit Bild und Prüfauftrag]
    L -->|Zweitmeinung mit Begründung| R
```

Die Oberfläche zeigt die ursprüngliche Modellkonfidenz, den Entscheidungsweg und die Prüfzeit. So bleibt auch bei einer abweichenden Zweitmeinung nachvollziehbar, was das lokale Modell erkannt hat.

## Was bereits im Repository liegt

| Baustein | Aufgabe | Stand |
| --- | --- | --- |
| [Traefik](traefik/dynamic/routes.yaml) | HTTPS, Passwortschutz für Demo und Webhook, IP-Freigabe für Editor | Auf dem VPS aktiv |
| [Website](website/compose.yaml) | Bildergalerie, Prüfung und Roadmap ausliefern | Auf dem VPS aktiv |
| [n8n und Postgres](n8n/compose.yaml) | Abläufe ausführen und n8n-Daten speichern | Auf dem VPS aktiv |
| [Workflow](n8n/review.json) | Bild-ID prüfen, JPEG auswerten lassen und Entscheidung treffen | Auf dem VPS aktiv |
| [Prüfserver](model/app/server.py) | Bilder zuschneiden, normalisieren und mit TensorFlow Lite auswerten | v0.1 läuft intern, sechs Testbilder auf dem VPS geprüft |

## Roadmap

Die [Roadmap](docs/roadmap.md) erklärt, wie wir die Qualität messen wollen und wann ein Mensch die Prüfung übernehmen soll. Die [Website](website/index.html) benötigt für die Bildprüfung den n8n-Webhook auf derselben Domain.

Für den Einstieg genügt das [Grundsystem ohne Modell](docs/installation.md). Trainingsfotos, Modellgewichte und Zugangsdaten bleiben außerhalb des Git-Repositorys.
