# Technische Referenz

[Projektübersicht](../README.md) · [Installation](installation.md)

Automatisch erstellt mit `ruby scripts/docs.rb`. Änderungen bitte in den Quelldateien vornehmen.

## Dienste

| Dienst | Image oder lokaler Build | Veröffentlichte Ports (Host → Container) |
| --- | --- | --- |
| [classifier](../model/compose.yaml) | `Build aus ./app` | intern |
| [postgres](../n8n/compose.yaml) | `postgres:17-alpine` | intern |
| [n8n](../n8n/compose.yaml) | `docker.n8n.io/n8nio/n8n:latest` | intern |
| [traefik](../traefik/compose.yaml) | `traefik:v3` | 80:80, 443:443 |
| [website](../website/compose.yaml) | `nginx:stable-alpine` | intern |

## Einstellungen

Die Compose-Projekte verwenden folgende Variablen aus der lokalen `.env`.

- `ACME_EMAIL`
- `ADMIN_CIDR`
- `EDITOR_HOST`
- `N8N_ENCRYPTION_KEY`
- `POSTGRES_PASSWORD`
- `SITE_HOST`

## Passwortgeschützte Webhooks

Für die Website und `POST /webhook/keks-v01` gilt pro IP ein Mittel von 60 Anfragen pro 1m mit einer Spitze von 20 Anfragen.

Die [Traefik-Regeln](../traefik/dynamic/routes.yaml) erlauben für `POST /webhook/keks` pro IP durchschnittlich 10 Anfragen pro 1m mit einer kurzfristigen Spitze von 3 Anfragen. Der Anfrageinhalt darf höchstens 1024 Byte umfassen.
