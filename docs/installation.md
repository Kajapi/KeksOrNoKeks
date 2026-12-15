# KeksOrNoKeks auf Ubuntu 26.04 LTS

Drei Compose-Projekte für einen einzelnen VPS. Traefik nimmt HTTP und HTTPS entgegen und leitet HTTP auf HTTPS um. Seine Routen stehen in `traefik/dynamic/routes.yaml`. Er braucht keinen Zugriff auf den Docker-Socket. Nur n8n hängt an allen drei Netzen.

    Internet → Traefik → n8n → PostgreSQL 17 (privates Netz)
                          └─→ classifier:8000 (internes Netz keks-inference)

## 1. Server vorbereiten

Auf dem frischen Ubuntu die [offizielle Docker-APT-Anleitung](https://docs.docker.com/engine/install/ubuntu/#install-using-the-repository) einschließlich Repository-Einrichtung verwenden. Danach mit einem Konto mit Docker-Rechten im Projektverzeichnis arbeiten.

~~~sh
sudo apt install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
docker compose version
sudo docker run --rm hello-world
~~~

SSH-Zugang per Schlüssel testen und bei der Firewall-Konfiguration erhalten. Für die Anwendung TCP 80 und 443 von außen erreichbar machen. Zwei DNS-Namen direkt auf den VPS zeigen lassen. AAAA nur bei funktionierendem IPv6 setzen. Die Konfiguration geht von genau einem Proxy aus, ohne vorgeschaltetes CDN.

## 2. Einmalig konfigurieren

Den Projektordner inklusive versteckter Dateien auf den VPS kopieren. Dort ausführen.

~~~sh
sh init.sh
nano .env
~~~

Das Skript erzeugt zwei zufällige Geheimnisse und überschreibt keine vorhandene Datei. Die vier leeren Felder ausfüllen. Beispielwerte ersetzen.

| Feld | Beispiel | Verwendung |
|---|---|---|
| SITE_HOST | keks.example.org | Spätere Website und öffentlicher Webhook |
| EDITOR_HOST | flow.example.org | n8n-Verwaltung, anderer Hostname |
| ADMIN_CIDR | 203.0.113.42/32 | Eigene öffentliche Client-IP, bei IPv6 /128 |
| ACME_EMAIL | admin@example.org | Let's Encrypt |

Hostnamen ohne Protokoll und Pfad eintragen. Bei einem IP-Wechsel ADMIN_CIDR per SSH aktualisieren und `sh stack traefik up -d` ausführen. Die Freigabe gilt für den gesamten Editor-Host. Die Beispiel-IP ist für Dokumentation reserviert.

## 3. Grundsystem ohne Modell starten

~~~sh
sh stack check
sh stack up
sh stack n8n ps
sh stack traefik logs --tail 60
~~~

`check` prüft die drei Compose-Dateien. `up` legt die gemeinsamen Netze an und startet Postgres, n8n und Traefik. Im Browser den Editor-Host über HTTPS aufrufen und das Besitzerkonto anlegen. Bei 403 die öffentliche Client-IP und die verwendete IP-Version prüfen. Auf dem Website-Host ist bis zur Einrichtung der Website bei GET / ein 404 zu erwarten.

## 4. CPU-Modell ergänzen

In Teachable Machine ein Standard-Bildprojekt mit den Klassen **Keks** und **Kein Keks** als TensorFlow Lite Floating Point exportieren. Die Dateien unter diesen Namen ablegen, bei Bedarf umbenennen. Die Reihenfolge der Klassen im Export beibehalten.

- `model/export/model.tflite`
- `model/export/labels.txt`
- `gallery/probe.jpg` als eigenes Testfoto

Dateien müssen für die Containerbenutzer lesbar sein. Der Server erwartet RGB 224 × 224, Float32, Normalisierung auf −1 bis +1 und zwei Wahrscheinlichkeiten. Bei abweichendem Export die Vorverarbeitung prüfen. Der Start führt eine Probeinferenz durch.

~~~sh
sh stack model up -d --build --wait
sh stack model logs --tail 40
sh stack n8n exec -T n8n node -e '
const body = require("fs").readFileSync("/gallery/probe.jpg")
fetch("http://classifier:8000/predict", {
  method: "POST", body, headers: {"Content-Type": "image/jpeg"}
}).then(async r => {
  console.log(r.status, await r.text())
  if (!r.ok) process.exitCode = 1
})'
~~~

Erwartet wird HTTP 200 mit beispielsweise `{"label":"Keks","confidence":0.93}`. Nach einem Modellwechsel `sh stack model restart` ausführen.

## 5. Schnittstelle für den späteren Workflow

1. Webhook POST mit Pfad `keks` anlegen und veröffentlichen. Die Website sendet etwa `{"id":"probe"}` an `/webhook/keks` auf derselben Domain. So entfällt eine separate CORS-Konfiguration. Der Testpfad ist dort gesperrt.
2. In n8n ausschließlich bekannte IDs über eine feste Zuordnung auflösen, etwa `probe` auf `/gallery/probe.jpg`. Unbekannte IDs mit HTTP 400 ablehnen. Keine Dateipfade aus Benutzereingaben zusammensetzen.
3. Datei mit Read/Write Files from Disk lesen. HTTP Request an `http://classifier:8000/predict` als POST mit Body-Typ **n8n Binary File** und Eingabefeld `data`. JPEG oder PNG als rohe Bytes mit Content-Length senden, maximal 5 MiB und 12 Megapixel.
4. Im If-Knoten die Konfidenz vergleichen. Nur bei Unsicherheit das Originalbild an den externen Dienst geben. Den Schwellwert anhand von Testfotos bestimmen. Modellfehler separat behandeln.
5. Über Respond to Webhook antworten. Für den Prüfverlauf später eine eigene Tabelle vorsehen. n8n-Ausführungsdaten werden zeitlich begrenzt aufbewahrt.

Traefik lässt öffentlich auf dem Website-Host nur den genannten POST mit maximal 1024 Byte zu. Pro Quell-IP gelten im Mittel zehn Anfragen pro Minute mit bis zu drei unmittelbar hintereinander. Das begrenzt die Kosten nicht zuverlässig. Vor Aktivierung der externen API ein globales Aufruflimit im Workflow ergänzen. Für die spätere Website einen eigenen Router mit niedrigerer Priorität als 1000 einrichten.

## Betrieb

`.env`, Datenbank, n8n-Datenvolume, Zertifikate, Galerie und Modellexport geschützt sichern. Ohne den ursprünglichen Verschlüsselungsschlüssel können gespeicherte n8n-Zugangsdaten unlesbar werden. Das Postgres-Passwort initialisiert die leere Datenbank nur einmal. Die Image-Tags sind beweglich. Vor dauerhaftem Betrieb die getesteten Versionen per Digest festhalten und Updates mit Backup planen.

Weitere Referenzen zur [Proxy-Konfiguration von n8n](https://docs.n8n.io/hosting/configuration/configuration-examples/webhook-url/) und zum [Traefik-Dateianbieter](https://doc.traefik.io/traefik/reference/dynamic-configuration/file/).
