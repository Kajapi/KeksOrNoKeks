# KeksOrNoKeks 🍪

**Wann reicht ein kleines Bildmodell aus, und wann lohnt sich eine zweite Meinung?**

KeksOrNoKeks zeigt am Beispiel von Keksen, wie eine automatisierte Sichtprüfung mit Grenzfällen umgehen kann. Ein Schokokeks ist ein einfacher Test. Bei einem Cracker zeigt sich, ob der Klassifikator die entscheidenden Unterschiede gelernt hat.

**Stand · Live-Bildprüfung v0.1** — Die [geschützte Demo](https://keks.deins.digital/) wertet jedes der sechs Testbilder auf dem VPS aus. Probier Butterkeks und Lebkuchen. Ab 85 % übernimmt n8n das Modellurteil. Darunter holt n8n über OpenRouter eine unabhängige Zweitmeinung ein. Bei Widerspruch, unklarer Antwort oder Ausfall empfiehlt die Demo eine manuelle Prüfung.

[Übergabe](docs/uebergabe.md) · [Installation](docs/installation.md) · [Prüfkonzept](docs/pruefkonzept.md) · [Modelltest v0.1](docs/modell-v0.1.md) · [Technische Referenz](docs/referenz.md) · [Dokumentation pflegen](CONTRIBUTING.md)

## So läuft eine Prüfung ab

Die geschützte Website sendet nur die Bild-ID. Nach der ersten Antwort zeigt sie sofort das lokale Urteil. Unter 85 % stößt sie einen zweiten Ablauf an. Dieser prüft das Foto nochmals lokal, damit die Freigabe für OpenRouter vom Server abhängt.

```mermaid
flowchart TD
    B[Browser] -->|HTTPS und Anmeldung| T[Traefik]
    T -->|GET| W[Website und Galerie]
    T -->|POST /webhook/keks-v01| N[n8n mit internem CPU-Modell]
    N --> S{Konfidenz mindestens 85 %?}
    S -->|Ja| R[Direkte Entscheidung]
    S -->|Nein| A[Browser zeigt Ersturteil und fordert Zweitmeinung an]
    A -->|POST /webhook/keks über Traefik| V[n8n prüft Bild und Schwelle erneut]
    V -->|Unter 85 %| G[OpenRouter · Gemma]
    G -->|Temporärer Fehler| F[Nemotron]
    F -->|Temporärer Fehler| Q{Versuch reserviert?}
    Q -->|Ja| P[Gemini Flash Lite]
    Q -->|Nein| H[Manuelle Prüfung empfohlen]
    G -->|Antwort| C{Urteile stimmen überein?}
    F -->|Antwort| C
    P -->|Antwort| C
    P -->|Ausfall| H
    C -->|Ja| D[Bestätigt]
    C -->|Nein oder unklar| H
```

Die Oberfläche zeigt die ursprüngliche Modellkonfidenz, den Entscheidungsweg und die Prüfzeit. So bleibt auch bei einer abweichenden Zweitmeinung nachvollziehbar, was das lokale Modell erkannt hat.

## Was bereits im Repository liegt

| Baustein | Aufgabe | Stand |
| --- | --- | --- |
| [Traefik](traefik/dynamic/routes.yaml) | HTTPS, Passwortschutz für Demo und Webhook, IP-Freigabe für Editor | Auf dem VPS aktiv |
| [Website](website/compose.yaml) | Bildergalerie, Prüfung und Roadmap ausliefern | Auf dem VPS aktiv |
| [n8n und Postgres](n8n/compose.yaml) | Abläufe ausführen und n8n-Daten speichern | Auf dem VPS aktiv |
| [Erstprüfung](n8n/inference.json) und [Zweitmeinung](n8n/review.json) | Bild-ID prüfen, JPEG auswerten lassen und Entscheidung treffen | Auf dem VPS aktiv |
| [Prüfserver](model/app/server.py) | Bilder zuschneiden, normalisieren und mit TensorFlow Lite auswerten | v0.1 läuft intern, sechs Testbilder auf dem VPS geprüft |

## Roadmap

Die [Roadmap](docs/roadmap.md) erklärt, wie wir die Qualität messen wollen und wann ein Mensch die Prüfung übernehmen soll. Die [Website](website/index.html) benötigt für die Bildprüfung beide n8n-Webhooks auf derselben Domain.

Für den Einstieg genügt das [Grundsystem ohne Modell](docs/installation.md). Trainingsfotos, Modellgewichte und Zugangsdaten bleiben außerhalb des Git-Repositorys.
