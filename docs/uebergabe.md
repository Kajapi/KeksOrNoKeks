# Projektübergabe · KeksOrNoKeks

## 1. Ziel

Die Demo zeigt an vorgegebenen Fotos, wie eine Sichtprüfung zwischen einer direkten Entscheidung und einer zweiten Beurteilung unterscheidet. Die Leitfrage lautet „Keks oder kein Keks?“.

## 2. Bezug zur industriellen Sichtprüfung

Das [Prüfkonzept](pruefkonzept.md) ordnet die Schritte von der Bildaufnahme bis zur Dokumentation ein. Die Demo nutzt vorhandene Fotos und arbeitet ohne Echtzeitvorgabe.

## 3. Ablauf der Demo

Ein Besucher zieht ein Foto ins Prüffeld. Die Website sendet die Bild-ID an n8n. n8n lädt das zugehörige Foto, ruft das lokale Modell auf und holt bei niedriger Konfidenz eine externe KI-Zweitmeinung ein. Die Website soll Ergebnis, Modellkonfidenz, Entscheidungsweg und gegebenenfalls die Begründung anzeigen.

## 4. Technische Entscheidungen

Als Zielsystem ist ein Hostinger KVM 2 mit zwei vCPU, 8 GB RAM und Ubuntu 26.04 LTS in der Variante „plain“ vorgesehen. Wir gehen von einer frischen Installation ohne vorinstallierten Proxy aus. Die Portbelegung prüfen wir vor dem Start.

### Ein gemeinsamer Proxy

[Traefik](../traefik/compose.yaml) läuft als eigenes Compose-Projekt und veröffentlicht als einziger Dienst die TCP-Ports 80 und 443. Dieselbe Kombination aus Host-IP, Port und Protokoll kann ein zweiter Proxy bei dieser Konfiguration nicht gleichzeitig belegen. Traefik verwaltet die TLS-Zertifikate.

| Ziel | Routing im Repository |
| --- | --- |
| Editor-Domain | n8n auf Port 5678, auf die konfigurierte Admin-IP beschränkt |
| Website-Domain, POST auf `/webhook/keks` | Passwortgeschützter Zugriff auf n8n mit Größen- und Ratenlimit |
| Website-Domain, GET und HEAD | Passwortgeschützter Website-Container |
| Prüfmodell und Datenbank | Keine öffentliche Route |

### Passwortschutz

Die Demo ist für eingeladene Personen vorgesehen. Traefik prüft die Anmeldung vor der Auslieferung von Seiten, Galerie und Webhook. Die Website hat keine eigenen veröffentlichten Ports. Die Passwortdatei wird ausschließlich auf dem Server eingerichtet. Die [Installationsanleitung](installation.md) beschreibt den Zugriffstest vor der Freigabe.

### n8n und Hostinger-Vorlagen

[n8n und PostgreSQL](../n8n/compose.yaml) laufen in einem eigenen Compose-Projekt ohne zusätzlichen Proxy und ohne veröffentlichte Ports. Vor einem Wechsel auf eine Hostinger-Vorlage oder einen Katalogeintrag prüfen wir deren Portfreigaben, Proxy-Konfiguration und Netzwerkzuordnung. Ein belegter Port kann den Start verhindern. Ein HTTP-Fehler 502 kann auftreten, wenn der laufende Proxy den Zieldienst nicht erreicht.

### Routing und Netzwerke

Der ergänzte Entwurf sieht Docker-Labels für die Domain-Zuordnung und ein gemeinsames Traefik-Netz für alle Dienste vor. Die vorhandenen Compose-Dateien weichen in zwei Punkten davon ab.

- Traefik liest die [Routing-Datei](../traefik/dynamic/routes.yaml). Damit benötigt der Proxy keinen Zugriff auf den Docker-Socket.
- Im Netz `keks-proxy` kommunizieren Traefik, n8n und der Website-Container. PostgreSQL und das [Prüfmodell](../model/compose.yaml) bleiben jeweils in einem eigenen internen Netz mit n8n. Traefik braucht zu beiden keine direkte Verbindung.

Für den aktuellen Aufbau gilt die [Installationsanleitung](installation.md). Die Umstellung auf Docker-Labels und ein gemeinsames Netz für alle Dienste ist bislang nur im Entwurf beschrieben.

### Modell und Daten

Das Training findet außerhalb des VPS statt. Für die CPU-Inferenz ist ein TensorFlow-Lite-Export vorgesehen. Die Galerie liefert ausschließlich vorgegebene Bilder. Die passwortgeschützte Schnittstelle nimmt eine Bild-ID entgegen. Die externe Zweitmeinung erfordert einen eigenen API-Zugang.

## 5. Projektstand

Traefik, Nginx, n8n und PostgreSQL laufen auf dem VPS. Der Betreiber hat die Aktivierung des n8n-Lizenzschlüssels bestätigt. Der Schlüssel selbst bleibt außerhalb der Dokumentation.

Die [Simulation](../n8n/simulation.json) ist aktiv. Alle sechs Bild-IDs lieferten die vorgesehenen Antworten, eine unbekannte ID wurde mit HTTP 400 abgewiesen. Im Browser wurden Drag-and-drop, direkter Weg, Zweitmeinung und Zurücksetzen geprüft. Das [Modell v0.1](modell-v0.1.md) wurde in Teachable Machine getestet. Der interne CPU-Container läuft auf dem VPS und hat bei allen sechs Testbildern die Ersturteile aus Teachable Machine reproduziert. Die Anbindung an den aktiven n8n-Workflow steht aus.

Die [Projektübersicht](../README.md) und die [Roadmap](roadmap.md) dokumentieren den Umsetzungsstand und die nächsten Schritte.
