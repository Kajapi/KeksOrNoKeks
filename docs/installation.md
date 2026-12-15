# KeksOrNoKeks auf Ubuntu 26.04 LTS

Vier Compose-Projekte für einen einzelnen VPS. Traefik nimmt HTTP und HTTPS entgegen und leitet HTTP auf HTTPS um. Seine Routen stehen in `traefik/dynamic/routes.yaml`. Er braucht keinen Zugriff auf den Docker-Socket. Nur n8n hängt an allen drei Netzen.

    Internet → Traefik → n8n → PostgreSQL 17 (privates Netz)
                          └─→ classifier:8000 (internes Netz keks-inference)

## 1. Server vorbereiten

Vor dem Start mit `sudo ss -ltnp '( sport = :80 or sport = :443 )'` prüfen, ob bereits ein Dienst auf den vorgesehenen Ports lauscht. Bei einem Treffer zuerst die [Proxy-Konfiguration der Vorlage](uebergabe.md) klären.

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
| SITE_HOST | keks.example.org | Geschützte Website und Webhook |
| EDITOR_HOST | flow.example.org | n8n-Verwaltung, anderer Hostname |
| ADMIN_CIDR | 203.0.113.42/32 | Eigene öffentliche Client-IP, bei IPv6 /128 |
| ACME_EMAIL | admin@example.org | Let's Encrypt |

Hostnamen ohne Protokoll und Pfad eintragen. Bei einem IP-Wechsel ADMIN_CIDR per SSH aktualisieren und `sh stack traefik up -d` ausführen. Die Freigabe gilt für den gesamten Editor-Host. Die Beispiel-IP ist für Dokumentation reserviert.

### Zugang zur Demo einrichten

Auf dem VPS im Projektordner als derselbe Benutzer ausführen, der die Compose-Projekte startet. Einen eigenen Benutzernamen wählen oder `demo` verwenden. Ein langes, zufällig erzeugtes Passwort im Passwortmanager speichern und erst bei der verdeckten Eingabe eingeben.

~~~sh
sudo apt install apache2-utils
install -d -m 700 secrets
(umask 077; touch secrets/demo.htpasswd)
chmod 600 secrets/demo.htpasswd
htpasswd -B -C 10 secrets/demo.htpasswd demo
~~~

Die Datei enthält bcrypt-Hashes und bleibt außerhalb von Git. Für weitere Personen den letzten Befehl mit anderem Namen ausführen. Für einen Passwortwechsel denselben Namen verwenden. Nach jeder Änderung am laufenden System mit `sh stack traefik up -d --force-recreate` die Datei erneut einbinden. Bei einem bereits bestehenden Setup den Proxy vor der Umstellung stoppen und nach der Konfiguration neu erstellen.

Traefik fordert über HTTPS eine [HTTP-Basic-Anmeldung](https://doc.traefik.io/traefik/reference/routing-configuration/http/middlewares/basicauth/) für die gesamte Website und den Demo-Webhook. Die Zugangsdaten werden vor der Weiterleitung entfernt. Browser können die Anmeldung behalten. Auf gemeinsam genutzten Geräten ein privates Fenster verwenden und danach alle privaten Fenster schließen. Der n8n-Editor behält seine eigene IP-Beschränkung und Anmeldung.

## 3. Grundsystem ohne Modell starten

~~~sh
sh stack check
sh stack up
sh stack n8n ps
sh stack traefik logs --tail 60
~~~

`check` prüft die vier Compose-Dateien. `up` legt die gemeinsamen Netze an und startet Postgres, n8n, die Website und Traefik. Im Browser den Editor-Host über HTTPS aufrufen und das Besitzerkonto anlegen. Bei 403 die öffentliche Client-IP und die verwendete IP-Version prüfen. Auf dem Website-Host erscheint die Passwortabfrage des Browsers. Nach erfolgreicher Anmeldung erscheinen die Galerie und die Roadmap. Die Prüfung benötigt den folgenden Workflow.

### Zugriff nach dem Start prüfen

Den Beispielhost ersetzen. Die ersten drei Aufrufe müssen jeweils HTTP 401 liefern. Beim letzten Aufruf fragt curl nach dem Passwort und sollte anschließend HTTP 200 melden.

~~~sh
site=https://keks.example.org
curl -I "$site/"
curl -I "$site/style.css"
curl -i -X POST "$site/webhook/keks"
curl -I -u demo "$site/"
~~~

Diese Prüfung gilt für die über Traefik bereitgestellte Website. Eine lokale Dateivorschau oder ein separater Webserver umgeht Traefik und darf nicht öffentlich erreichbar sein.

### Simulation ohne Modell starten

Nach der Einrichtung des n8n-Besitzerkontos den [Workflow](../n8n/simulation.json) einmalig in eine frische Instanz importieren. Bei einer bestehenden Installation vorher auf belegte Workflow-ID und Webhook-Pfade prüfen. Ein erneuter Import mit derselben ID kann lokale Änderungen überschreiben.

~~~sh
sh stack n8n cp n8n/simulation.json n8n:/tmp/keks-sim.json
sh stack n8n exec -T n8n n8n import:workflow --input=/tmp/keks-sim.json
sh stack n8n exec -T n8n n8n publish:workflow --id=KeksDemoSim20261
sh stack n8n restart n8n
~~~

Die Galerie verwendet ein KI-generiertes Bild mit sechs Motiven. Beim Klick oder Ablegen erhält n8n nur eine ID. Der Muffin führt zur Direktentscheidung, beim Cracker wechselt das Beispielurteil nach der Zweitmeinung von Keks zu Kein Keks. Beide Wege verwenden feste Daten. Unbekannte IDs liefern HTTP 400. Beim Wechsel auf das echte Modell den vorhandenen Ablauf ersetzen oder deaktivieren, damit der Pfad frei ist.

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

Traefik lässt auf dem Website-Host nach Anmeldung den genannten POST mit maximal 1024 Byte zu. Pro Quell-IP gelten im Mittel zehn Anfragen pro Minute mit bis zu drei unmittelbar hintereinander. Das begrenzt die Kosten nicht zuverlässig. Vor Aktivierung der externen API ein globales Aufruflimit im Workflow ergänzen.

## Betrieb

`.env`, Datenbank, n8n-Datenvolume, Zertifikate, Galerie und Modellexport geschützt sichern. Ohne den ursprünglichen Verschlüsselungsschlüssel können gespeicherte n8n-Zugangsdaten unlesbar werden. Das Postgres-Passwort initialisiert die leere Datenbank nur einmal. Die Image-Tags sind beweglich. Vor dauerhaftem Betrieb die getesteten Versionen per Digest festhalten und Updates mit Backup planen.

Weitere Referenzen zur [Proxy-Konfiguration von n8n](https://docs.n8n.io/hosting/configuration/configuration-examples/webhook-url/) und zum [Traefik-Dateianbieter](https://doc.traefik.io/traefik/reference/dynamic-configuration/file/).
