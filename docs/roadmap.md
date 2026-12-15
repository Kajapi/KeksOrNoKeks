# Roadmap

Wie wird aus der Frage „Keks oder kein Keks?“ eine nachvollziehbare Qualitätsprüfung? Hier zeigen wir, welche Schritte wir dafür planen.

## Verfügbar

### Die Bildprüfung simulieren

Zieh eines von sechs KI-generierten Bildern ins Prüffeld. n8n prüft die Bild-ID und gibt ein festes Beispielergebnis zurück.

Der Cracker zeigt, wie eine Zweitmeinung das Ersturteil ändern kann. Beim Donut bestätigt sie es. Die Bilder dienen der Veranschaulichung. Es laufen noch keine Bilderkennung und kein externer KI-Aufruf.

## Als Nächstes

### Ein Modell mit echten Fotos trainieren

Wir trainieren einen Klassifikator mit eigenen Aufnahmen von Keksen und ähnlichen Lebensmitteln.

Anschließend soll das Modell auf dem Server jedes Foto auswerten. Nur bei niedriger Konfidenz soll ein zweites Modell eine Beurteilung abgeben.

## Geplant

### Qualität messen

Wie oft verbessert die zweite Meinung das Ergebnis? Dafür vergleichen wir beide Urteile mit einer vorab festgelegten Lösung.

Für jedes Testfoto halten wir fest, was als richtig gilt. Diese Information bleibt den Modellen verborgen. Das Prüfprotokoll soll zeigen, wann die zweite Meinung einen Fehler korrigiert oder einen neuen verursacht. Dazu erfassen wir Modellversion, Schwellwert, Laufzeit und geschätzte Kosten.

### Den Schwellwert ausprobieren

Mit einem Regler sollst du selbst bestimmen können, wann die KI eine zweite Meinung einholt.

Angenommen, das Modell gibt für einen Cracker „Keks“ mit 78 % Konfidenz aus. Bei einem Schwellwert von 75 % übernimmt die Demo das Urteil direkt. Bei 85 % fragt sie nach. Am selben Bild kannst du so beide Wege vergleichen. Die Zahlen sind Beispiele.

### Im Zweifel selbst entscheiden

Was passiert, wenn sich beide Modelle widersprechen? Dann sollst du die Rolle der Qualitätsprüfung übernehmen.

Bei einem strittigen Bild siehst du beide Urteile und die Begründung der zweiten KI. Du kannst selbst entscheiden oder die Prüfung offenlassen. Wir halten deine Entscheidung getrennt von den Modellurteilen und der Referenzlösung fest.

### Einen Prüfauftrag an die KI geben

Ein KI-Assistent soll bei Grenzfällen selbst auswählen können, welchen Prüfschritt er als Nächstes braucht.

Zählt Lebkuchen als Keks? Der Assistent könnte die vereinbarte Prüfrichtlinie nachschlagen, einen Bildausschnitt genauer prüfen oder einen Menschen hinzuziehen. Die Demo soll jeden gewählten Schritt sichtbar machen und die Zahl der Aufrufe begrenzen.
