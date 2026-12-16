# Roadmap

Wie wird aus der Frage „Keks oder kein Keks?“ eine nachvollziehbare Qualitätsprüfung? Hier zeigen wir, welche Schritte wir dafür planen.

## Verfügbar

### Sechs Bilder live prüfen

Das Modell v0.1 läuft auf der CPU unseres Servers. Es wurde mit 20 KI-generierten Bildern trainiert. Die sechs Bilder der Galerie waren beim Training nicht dabei.

Das Modell erkennt fünf der sechs Motive richtig. Beim Lebkuchen tippt es auf Keks. Wir zählen ihn zu „Kein Keks“. Weil die Konfidenz unter 85 % liegt, holen wir eine zweite Meinung ein. Die angezeigte Prüfzeit umfasst den Weg vom Browser über n8n zum Modell und zurück.

### Den Prüfablauf verfolgen

Nach der Bildauswahl siehst du das lokale Urteil und ob es die Schwelle von 85 % erreicht. Blau zeigt den laufenden Schritt, Grün einen abgeschlossenen und ein grauer Strich eine übersprungene Zweitmeinung.

Probiere zuerst den Butterkeks und dann den Lebkuchen. Orange markiert Unsicherheit oder eine offene Entscheidung. Das Urteil „Kein Keks“ steht in Rot. Ein rotes Ausrufezeichen zeigt einen Widerspruch oder einen Fehler. Der Text erklärt jeweils den Grund.

### Zwei Urteile vergleichen

Beim Cracker und beim Lebkuchen prüft Gemma 4 das Bild unabhängig. Bei einem Anfragelimit oder einer Störung fragen wir einmal Nemotron. Fallen beide kostenlosen Dienste aus, kann Gemini 2.5 Flash Lite übernehmen, solange das Kontingent reicht. Die angezeigte Konfidenz gehört immer zum lokalen Modell.

Sind sich beide Modelle einig? Bei Widerspruch, unklarer Antwort oder Ausfall empfehlen wir eine manuelle Prüfung. Die angezeigte Prüfzeit umfasst auch die Wartezeit auf die externe Antwort.

## Als Nächstes

### Mit echten Fotos testen

Wie gut funktioniert das Modell unter anderen Lichtverhältnissen und mit neuen Motiven?

Wir testen mit eigenen Aufnahmen und halten Trainingsbilder und Testbilder getrennt. Sechs synthetische Beispiele reichen für eine erste Demo, aber nicht für eine belastbare Aussage zur Trefferquote im Alltag.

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
