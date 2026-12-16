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

Vor dem Start die sechs JPEGs aus dem separaten Datensatz v0.1 unter `gallery/Bilderset-v01/Test/Test-01.jpg` bis `Test-06.jpg` bereitstellen. Dieses Verzeichnis enthält ausschließlich die sechs Galeriebilder. Nginx und n8n lesen dieselben Dateien. Modell und Testbilder sind nicht im Repository enthalten.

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
curl -i -X POST "$site/webhook/keks-v01"
curl -i -X POST "$site/webhook/keks"
curl -I -u demo "$site/"
~~~

Diese Prüfung gilt für die über Traefik bereitgestellte Website. Eine lokale Dateivorschau oder ein separater Webserver umgeht Traefik und darf nicht öffentlich erreichbar sein.

## 4. CPU-Modell ergänzen

Der Zähler für bezahlte Zweitmeinungen liegt außerhalb von Git in `secrets/review-quota/attempts`. Nur bei der Ersteinrichtung und nach ausdrücklicher Freigabe für 100 Versuche anlegen. Beim Umzug die bestehende Datei mitnehmen. Ohne Datei bleiben bezahlte Aufrufe gesperrt.

~~~sh
if [ ! -e secrets/review-quota ]; then
  sudo install -d -m 700 -o 10001 -g 10001 secrets/review-quota
  sudo install -m 600 -o 10001 -g 10001 /dev/null secrets/review-quota/attempts
fi
~~~

In Teachable Machine ein Standard-Bildprojekt mit den Klassen **Keks** und **Kein Keks** als TensorFlow Lite Floating Point exportieren. Die Dateien unter diesen Namen ablegen, bei Bedarf umbenennen. Die Reihenfolge der Klassen im Export beibehalten.

- `model/export/model.tflite`
- `model/export/labels.txt`
- `gallery/Bilderset-v01/Test/Test-01.jpg` als erstes Testfoto

Dateien müssen für die Containerbenutzer lesbar sein. Der Server erwartet RGB 224 × 224, Float32, Normalisierung auf −1 bis +1 und zwei Wahrscheinlichkeiten. Bei abweichendem Export die Vorverarbeitung prüfen. Der Start führt eine Probeinferenz durch.

~~~sh
sh stack model up -d --build --wait
sh stack model logs --tail 40
sh stack n8n exec -T n8n node -e '
const body = require("fs").readFileSync("/gallery/Bilderset-v01/Test/Test-01.jpg")
fetch("http://classifier:8000/predict", {
  method: "POST", body, headers: {"Content-Type": "image/jpeg"}
}).then(async r => {
  console.log(r.status, await r.text())
  if (!r.ok) process.exitCode = 1
})'
~~~

Erwartet wird HTTP 200 mit beispielsweise `{"label":"Keks","confidence":0.93}`. Nach einem Modellwechsel `sh stack model restart` ausführen.

## 5. Live-Workflow starten

Nach der Einrichtung des Besitzerkontos den [Workflow](../n8n/inference.json) einmalig in eine frische n8n-Instanz importieren. Ein erneuter Import derselben ID kann lokale Änderungen überschreiben. Die frühere Simulation bleibt deaktiviert.

~~~sh
sh stack n8n cp n8n/inference.json n8n:/tmp/keks-live.json
sh stack n8n exec -T n8n n8n import:workflow --input=/tmp/keks-live.json
sh stack n8n exec -T n8n n8n publish:workflow --id=KeksLiveModel001
sh stack n8n restart n8n
~~~

Sobald n8n wieder bereit ist, den [Integrationstest](../scripts/test-workflow.mjs) starten. Er vergleicht alle sechs Antworten mit Version 0.1 und prüft zwei ungültige IDs.

~~~sh
sh stack n8n exec -T n8n node --input-type=module < scripts/test-workflow.mjs
~~~

### Unabhängige Zweitmeinung aktivieren

Der erste Workflow muss aktiv bleiben. Die Website ruft ihn über `POST /webhook/keks-v01` auf und zeigt sein Ergebnis sofort an. Nur unter 85 % fordert sie die Zweitmeinung an. Der zweite Workflow wertet dasselbe Bild erneut lokal aus und prüft den Schwellwert selbst. Der öffentliche POST auf `/webhook/keks` geht nach Anmeldung intern an `/webhook/keks-review`. Dazu einen Bearer-Auth-Zugang in n8n mit dem OpenRouter-Schlüssel speichern. Dem [Startskript](../scripts/start-review.sh) nur die n8n-ID des Zugangs übergeben. Es ersetzt den Platzhalter in der Importkopie, veröffentlicht den [Workflow](../n8n/review.json) und startet n8n kurz neu. Vor einem erneuten Import Änderungen aus dem Editor sichern.

~~~sh
sh scripts/start-review.sh CREDENTIAL_ID
~~~

Bei mindestens 85 % entscheidet das CPU-Modell direkt. Bei geringerer Konfidenz sendet n8n das Galerie-JPEG und die Prüfregeln ohne Ersturteil oder Dateinamen an OpenRouter. Der Workflow probiert zuerst `google/gemma-4-31b-it:free`, dann bei HTTP 408, 429, 500, 502, 503, 504 oder fehlendem HTTP-Status einmal `nvidia/nemotron-3.5-super-vl:free`. Nur bei einem weiteren solchen Fehler und erfolgreicher Reservierung folgt einmal `google/gemini-2.5-flash-lite`. Zeitlimit je Modell 12 Sekunden, maximal 200 Ausgabetoken. Inhaltliche Uneinigkeit und unklare Antworten führen zu keiner kostenpflichtigen Eskalation.

Der [Zähler](../model/app/quota.py) reserviert vor jedem bezahlten Versuch ein Byte unter exklusiver Dateisperre. Die Dateigröße entspricht den verbrauchten Versuchen, einschließlich Fehlern und Funktionstests. Maximal 100 insgesamt auf dieser Instanz, ohne automatische Erneuerung. Die Begrenzung gilt für den Workflow, nicht für andere Anwendungen desselben OpenRouter-Kontos. Die Datei bei Wiederherstellungen nie auf einen früheren Stand zurücksetzen.

Traefik begrenzt beide Anfragen auf jeweils 1024 Byte und die Zweitmeinung pro Quell-IP auf im Mittel zehn Anfragen pro Minute mit bis zu drei unmittelbar hintereinander. Bei Nichtverfügbarkeit bleibt das lokale Urteil sichtbar und eine manuelle Prüfung wird empfohlen.

## Betrieb

`.env`, Datenbank, n8n-Datenvolume, Zertifikate, Galerie und Modellexport geschützt sichern. Ohne den ursprünglichen Verschlüsselungsschlüssel können gespeicherte n8n-Zugangsdaten unlesbar werden. Das Postgres-Passwort initialisiert die leere Datenbank nur einmal. Die Image-Tags sind beweglich. Vor dauerhaftem Betrieb die getesteten Versionen per Digest festhalten und Updates mit Backup planen.

Weitere Referenzen zur [Proxy-Konfiguration von n8n](https://docs.n8n.io/hosting/configuration/configuration-examples/webhook-url/) und zum [Traefik-Dateianbieter](https://doc.traefik.io/traefik/reference/dynamic-configuration/file/).
