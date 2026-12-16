# Vom Werkstück zum Keks

[Zur Projektübersicht](../README.md) · [Installation](installation.md)

Die Leitfrage lautet „Ist auf diesem Foto ein Keks zu sehen?“ Vor dem Training muss das Team festlegen, was als Keks zählt. Ein Cracker ist hier ein bewusst ähnliches Gegenbeispiel. Lebkuchen zählt in dieser Demo auch mit Mandeln oder Zuckerguss zur Klasse „Kein Keks“. Für Training, Test und Zweitmeinung muss dieselbe Definition gelten.

Alle drei Modelle für die [Zweitmeinung](../n8n/review.json) erhalten denselben Auftrag. Der erste Satz beschreibt das sichtbare Motiv. Der zweite erklärt die passende Prüfregel. Bei unklaren Bildern soll das Modell sagen, welches Merkmal es nicht erkennen kann.

> Das Bild zeigt einen Lebkuchen mit Mandeln und Zuckerguss. Nach unseren Prüfregeln zählt Lebkuchen nicht als Keks.

## Geplanter Ablauf im Vergleich

| Schritt | Beispiel aus einer Fertigung | KeksOrNoKeks |
| --- | --- | --- |
| Auslösen | Eine Lichtschranke meldet ein Teil | Eine Person zieht ein Foto ins Prüffeld |
| Bild aufnehmen | Kamera mit festgelegter Beleuchtung | Vorab aufgenommene Galeriebilder |
| Bild aufbereiten | Prüfbereich auswählen und skalieren | Bild ausrichten, mittig zuschneiden und normalisieren |
| Auswerten | Sichtbaren Fehler erkennen | Keks oder Kein Keks bestimmen |
| Entscheiden | Eine Regel legt die nächste Aktion fest | n8n vergleicht die Konfidenz mit dem Schwellwert |
| Reagieren | Teil freigeben oder zur Nachprüfung leiten | Ergebnis anzeigen, bei Unsicherheit zuvor eine Zweitmeinung einholen |
| Dokumentieren | Prüfdaten zum Teil ablegen | Bild-ID, Modellversion, Ergebnis, Konfidenz, Weg und Begründung speichern |

Der VPS verarbeitet bereits aufgenommene Bilder im Sekundentakt als Zielgröße. Kamerasteuerung, reproduzierbare Beleuchtung und feste Echtzeitfristen liegen außerhalb der Demo. Die Verzweigung ist regelbasiert. Das LLM übernimmt die zusätzliche visuelle Beurteilung.

## Wie sich die Entscheidung testen lässt

Angenommen, der Schwellwert beträgt 0,85. Die folgenden Werte sind Rechenbeispiele und keine gemessenen Ergebnisse.

| Foto | Modellvorschlag | Konfidenz | Erwarteter Weg |
| --- | --- | ---: | --- |
| Schokokeks | Keks | 0,97 | Direkt |
| Muffin | Kein Keks | 0,85 | Direkt, da der Grenzwert erreicht ist |
| Cracker | Keks | 0,58 | Zweitmeinung mit Begründung |

Für die Auswahl des Schwellwerts eigene Validierungsbilder verwenden. Anschließend auf getrennten Testbildern die Zahl falscher Direktentscheidungen und den Anteil externer Anfragen messen. Auch ein selbstsicheres Modell kann falsch liegen. Ein Ausfall des Prüfservers oder der Zweitmeinung muss als Fehler sichtbar bleiben.
