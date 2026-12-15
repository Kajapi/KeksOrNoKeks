# KeksOrNoKeks 🍪

**Wann reicht ein kleines Bildmodell aus, und wann lohnt sich eine zweite Meinung?**

KeksOrNoKeks zeigt am Beispiel von Keksen, wie eine automatisierte Sichtprüfung mit Grenzfällen umgehen kann. Ein Schokokeks ist ein einfacher Test. Bei einem Cracker zeigt sich, ob der Klassifikator die entscheidenden Unterschiede gelernt hat.

**Stand · Aufbauphase** — Die Konfiguration für den Server und der Code für die Bildprüfung liegen vor. Ein vollständiger Test auf dem VPS steht aus. Die interaktive Demo ist noch in Arbeit.

[Übergabe](docs/uebergabe.md) · [Installation](docs/installation.md) · [Prüfkonzept](docs/pruefkonzept.md) · [Technische Referenz](docs/referenz.md) · [Dokumentation pflegen](CONTRIBUTING.md)

## So soll die Demo funktionieren

Ein Foto aus der Galerie auf das Prüffeld ziehen. Die Website übermittelt die Bild-ID. n8n holt das passende Foto und lässt es auf der CPU klassifizieren. Nur wenn die Konfidenz unter dem gewählten Schwellwert liegt, erhält ein externer Dienst das Bild.

```mermaid
flowchart TD
    G[Galerie] -->|Bild-ID| N[n8n]
    N -->|Foto| M[Lokales Prüfmodell]
    M --> S{Konfidenz hoch genug?}
    S -->|Ja| R[Ergebnis anzeigen und speichern]
    S -->|Nein| L[LLM mit Bild und Prüfauftrag]
    L -->|Zweitmeinung mit Begründung| R
```

Die Oberfläche soll die ursprüngliche Modellkonfidenz und den Entscheidungsweg zeigen. So bleibt auch bei einer abweichenden Zweitmeinung nachvollziehbar, was das lokale Modell erkannt hat.

## Was bereits im Repository liegt

| Baustein | Aufgabe | Stand |
| --- | --- | --- |
| [Traefik](traefik/dynamic/routes.yaml) | HTTPS, Passwortschutz für Demo und Webhook, IP-Freigabe für Editor | Konfiguriert |
| [Website](website/compose.yaml) | Roadmap über Nginx hinter Traefik ausliefern | Konfiguriert |
| [n8n und Postgres](n8n/compose.yaml) | Abläufe ausführen und n8n-Daten speichern | Konfiguriert |
| [Prüfserver](model/app/server.py) | Bilder zuschneiden, normalisieren und mit TensorFlow Lite auswerten | Code vorhanden, trainiertes Modell fehlt |

## Roadmap

Die [Roadmap](docs/roadmap.md) erklärt, wie wir die Qualität messen wollen und wann ein Mensch die Prüfung übernehmen soll. Für die interaktive Vorschau die [Website](website/index.html) lokal im Browser öffnen. Die Prüfungen selbst sind noch in Entwicklung.

Für den Einstieg genügt das [Grundsystem ohne Modell](docs/installation.md). Die Galerie, Modellgewichte und persönlichen Zugangsdaten bleiben lokal.
