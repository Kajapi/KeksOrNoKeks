# Modell v0.1 · Erster Bildtest

Am 16. Dezember 2026 wurden sechs zurückgehaltene, KI-generierte Bilder aus dem Bilderset v0.1 in Teachable Machine geprüft. Das Trainingsset umfasst zehn Bilder je Klasse. Die Werte stammen aus der manuellen Ablesung der Vorschau. Die höhere Konfidenz bestimmt das Ersturteil. Nach der Projektdefinition zählt Lebkuchen zur Klasse „Kein Keks“.

| Bild | Motiv | Soll | K1 · Keks | K2 · Kein Keks | Ersturteil | Weg bei 85 % |
| --- | --- | --- | ---: | ---: | --- | --- |
| Test-01.jpg | Cracker | Kein Keks | 49 % | 51 % | Kein Keks | Zweitmeinung |
| Test-02.jpg | Schokokeks | Keks | 92 % | 8 % | Keks | Direkt |
| Test-03.jpg | Apfel | Kein Keks | 2 % | 98 % | Kein Keks | Direkt |
| Test-04.jpg | Lebkuchen | Kein Keks | 82 % | 18 % | Keks | Zweitmeinung |
| Test-05.jpg | Butterkeks | Keks | 99 % | 1 % | Keks | Direkt |
| Test-06.jpg | Donut | Kein Keks | 10 % | 90 % | Kein Keks | Direkt |

## Auswertung

Das Modell lag bei 5 von 6 Bildern richtig (83,3 %). Beide Kekse und 3 von 4 Gegenbeispielen wurden richtig erkannt. Der einzige Fehler war der Lebkuchen.

Mit dem vorab vorgeschlagenen Schwellwert von 85 % wären 4 von 6 Entscheidungen direkt übernommen worden, alle vier richtig. Der Cracker (richtig, 51 %) und der Lebkuchen (falsch, 82 %) wären zur Zweitmeinung gegangen. Bei 80 % wäre der Fehler direkt übernommen worden.

Dies ist eine nachträgliche Auswertung der Regel. Eine Zweitmeinung wurde nicht eingeholt. Über die Gesamtgenauigkeit des Workflows oder die Leistung auf echten Fotos lässt sich daraus noch keine belastbare Aussage ableiten.

## Vergleich mit TensorFlow Lite auf dem VPS

Am 16. Dezember 2026 hat der interne CPU-Prüfserver die sechs identischen JPEGs aus dem n8n-Container ausgewertet. Die Prüfsumme des Modells und die verglichenen SHA-256-Präfixe aller Bilder stimmten mit den lokalen Dateien überein.

| Bild | Ersturteil auf dem VPS | Konfidenz Vorschau | Konfidenz VPS | Interne Anfrage |
| --- | --- | ---: | ---: | ---: |
| Cracker | Kein Keks | 51 % | 51,093 % | 47,9 ms |
| Schokokeks | Keks | 92 % | 92,710 % | 7,6 ms |
| Apfel | Kein Keks | 98 % | 98,293 % | 9,8 ms |
| Lebkuchen | Keks | 82 % | 82,452 % | 6,7 ms |
| Butterkeks | Keks | 99 % | 99,372 % | 7,0 ms |
| Donut | Kein Keks | 90 % | 89,423 % | 7,0 ms |

Alle sechs Ersturteile und die Wege bei 85 % stimmen überein. Die größte Abweichung von der ganzzahlig abgelesenen Vorschau beträgt 0,71 Prozentpunkte. Der Lebkuchen bleibt die einzige Fehlklassifikation. Die Zeiten umfassen jeweils eine interne HTTP-Anfrage einschließlich Vorverarbeitung und Antwort. Sie messen weder einen vollständigen Workflow noch die Leistung unter Last.

Der Container meldete „Healthy“. Eine ungültige Bilddatei beantwortete er mit HTTP 400. Der anschließende [Workflow-Test](../scripts/test-workflow.mjs) bestätigte alle sechs Urteile und Entscheidungswege. Im Browser dauerte der Lebkuchen 149 ms und der Butterkeks 171 ms, jeweils inklusive Netzwerk und n8n. Dies sind Einzelmessungen.

Zum Wiederholen im Projektverzeichnis auf dem VPS mit laufenden Containern und den sechs Bildern unter `gallery/Bilderset-v01/Test/` den [Test](../scripts/test-v01.mjs) starten.

```sh
sh stack n8n exec -T n8n node --input-type=module < scripts/test-v01.mjs
```

## Lokaler Export

Das unveränderte ZIP liegt unter `model/archive/v0.1/converted_tflite.zip`. Für den Prüfserver wurde `model_unquant.tflite` bytegleich als `model/export/model.tflite` abgelegt. In `model/export/labels.txt` entsprechen die Originalnamen „Class 1“ und „Class 2“ gemäß der beim Test angegebenen Reihenfolge den Klassen „0 Keks“ und „1 Kein Keks“.

Die geprüften Float32-Formate sind ein RGB-Bild mit 224 × 224 Pixeln als Eingabe und zwei Werte als Ausgabe.

SHA-256 der Modelldatei: `cbab674946f0cbec29520f60ea5c3ff88f301c5cec1a4c4cb9f46a56f9ce6e15`
