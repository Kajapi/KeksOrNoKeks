# KeksOrNoKeks 🍪

**Wann reicht ein kleines Bildmodell aus, und wann lohnt sich eine zweite Meinung?**

KeksOrNoKeks zeigt am Beispiel von Keksen, wie eine automatisierte Sichtprüfung mit Grenzfällen umgehen kann. Ein Schokokeks ist ein einfacher Test. Bei einem Cracker zeigt sich, ob der Klassifikator die entscheidenden Unterschiede gelernt hat.

**Stand · Aufbauphase** — Die Konfiguration für den Server und der Code für die Bildprüfung liegen vor. Ein vollständiger Test auf dem VPS steht aus. Die interaktive Demo ist noch in Arbeit.

[Installation](docs/installation.md) · [Prüfkonzept](docs/pruefkonzept.md) · [Technische Referenz](docs/referenz.md) · [Dokumentation pflegen](CONTRIBUTING.md)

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
| [Traefik](traefik/dynamic/routes.yaml) | HTTPS, Zugang zum Editor, Begrenzung der Anfragen | Konfiguriert |
| [n8n und Postgres](n8n/compose.yaml) | Abläufe ausführen und n8n-Daten speichern | Konfiguriert |
| [Prüfserver](model/app/server.py) | Bilder zuschneiden, normalisieren und mit TensorFlow Lite auswerten | Code vorhanden, trainiertes Modell fehlt |

## Nächste Meilensteine

- [ ] Grundsystem auf dem Ubuntu-VPS starten und HTTPS prüfen.
- [ ] Modell trainieren, mit unabhängigen Bildern testen und Schwellwert festlegen.
- [ ] n8n-Workflow mit beiden Entscheidungswegen und Prüfprotokoll bauen.
- [ ] Galerie mit Drag-and-drop und Ergebnisansicht umsetzen.

Für den Einstieg genügt das [Grundsystem ohne Modell](docs/installation.md). Die Galerie, Modellgewichte und persönlichen Zugangsdaten bleiben lokal.
