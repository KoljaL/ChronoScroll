# Druckfreundlicher Vorlagenkatalog auf A3 quer

## Ziel und abgestimmter Umfang

Die fünf vorhandenen Built-in-Presets überarbeiten und genau zehn zusätzliche Vorlagen erstellen: fünf neue klassische Varianten, zwei Gantt-Varianten und drei Varianten mit neuen Darstellungsmodi. Ergebnis: 15 unterscheidbare, tatsächlich nutzbare Vorlagen. Auch sämtliche vorhandenen Kalender-Farbthemen werden an die Druckregeln angepasst. Die Editor-Oberfläche selbst wird nicht umgestaltet.

Verbindliches Standard-Sichtfenster: **420 mm breit × 297 mm hoch**, intern `bVisible: 42` und `hVisible: 29.7` in Zentimetern. Das Fenster zeigt weiterhin drei Monate à 140 mm Breite. Die komplette 14-Monats-Rolle bleibt eine durchgehende Rolle; A3 bezeichnet das Sichtfenster, nicht die gesamte Exportdatei. Ohne Änderungen an Puffern und Wickelzugaben ändert die neue Höhe nicht die Rollenlänge.

Es gibt laut Rückmeldung noch keine eigenen Vorlagen oder geteilten Links, die migriert werden müssten. Trotzdem bleiben bestehende Feldnamen, IDs und explizit gespeicherte Maße lesbar; neue Einstellungen werden abwärtskompatibel ergänzt. Keine pauschale Überschreibung individuell eingegebener Einstellungen bei jedem Rendern.

## 1. Gemeinsame Druck- und Gestaltungsbasis festlegen

- Papier, Monatsköpfe, normale Tagesfelder, unbenutzte Tagesfelder sowie Vor-/Nachlauf bleiben weiß. Auch neue Wochen- und Notizbereiche erhalten keine dekorativen Farbflächen.
- Ausschließlich die vorhandene eingebettete serifenlose Schrift Lato in allen gelieferten Vorlagen und Farbthemen verwenden; Variation über Gewicht, Größen, Ausrichtung und Struktur. Monospace ist nicht automatisch serifenlos und wird deshalb nicht pauschal als Alternative verwendet. Manuelle Schriftwahl im Editor bleibt möglich.
- Nur Wochenenden, Feiertage, Ferien und Termine bekommen optionale helle Hintergründe: höchstens 12 % Akzentfarb-Deckkraft über Weiß. Für bereits deckend definierte Pastelltöne eine entsprechend begrenzte Mischung verwenden. Textfarben bleiben kontrastreich; mindestens 4,5:1 gegen den tatsächlich zusammengesetzten Hintergrund.
- Bei 100 % Druckmaßstab: Datum/Wochentag mindestens **12 pt**, Termin-, KW- und Spurtexte mindestens **10 pt**, Monatsnamen mindestens **16 pt**. Diese Mindestwerte gelten auch für in den Vorlagen aktivierte Notiz-, Puffer- und Jahresübersichtstexte; optionale Zusatzinhalte bei Platzmangel gezielt reduzieren, nicht unlesbar skalieren.
- Mindestens **5 mm Luft oberhalb der tatsächlichen Schriftoberkante** des Monatsnamens. Separate, ungefähr 18–24 mm hohe Kopfzone (einstellbar) statt der bisherigen Bindung des Kopfes an eine Tageszeile; Gantt-Spurüberschriften bekommen eigene kollisionsfreie Positionen. Verbleibende Höhe gleichmäßig auf die Tageszeilen verteilen.
- Zurückhaltende Linienhierarchie: feine Raster ca. 0,10–0,18 mm, strukturierende Linien ca. 0,20–0,30 mm, Außenlinien ca. 0,30–0,45 mm. Monatstrennstreifen variieren etwa zwischen 0,3 und 1,2 mm in neutralen oder gedeckten Akzenten; nicht jede Vorlage verwendet alle Linienarten.

Betroffen: `js/app.js`, `index.html`, `js/geometry.js`, `js/themePresets.js` sowie die direkt abhängigen Renderer und Tests. A3-Default, HTML-Startwerte, Geometrie-Fallback und die vorhandene Altvorlagen-Normalisierung konsistent auf 29,7 × 42 cm setzen. CAD und Stückliste übernehmen die neue Fensterhöhe weiterhin über die bestehende Synchronisierung; keine unabhängigen Konstruktionsformeln verändern.

## 2. Layout- und Renderer-Erweiterungen konsistent umsetzen

Vorhandene Architektur nutzen: `js/geometry.js` für Millimeter-Metriken, `js/designPresets.js` für gemeinsame Zeichenbefehle der Spezialdesigns, `js/canvasRenderer.js`, `js/pdfExport.js` und `js/svgExport.js` für Vorschau und Ausgabe.

- Kopfzonenhöhe als zusätzliche, validierte Einstellung ergänzen. Gemeinsame Metriken für Kopf, Tagesanfang, Tageshöhe und Inhaltsbereiche liefern; alle betroffenen Zeichenpositionen, Trennstreifen und Hilfslinien daraus ableiten. Ohne neues Feld bleibt bei älteren vollständigen Konfigurationen die bisherige Kopf-/Tagesaufteilung verfügbar; neue Defaults und alle Built-ins setzen die neue Kopfzone ausdrücklich.
- Bestehende Spezialdesigns beachten aktuell teilweise fest codierte Linienbreiten. Die betroffenen Zeichenbefehle an die vorhandenen Raster-/Linieneinstellungen anbinden, damit die angekündigte Variation tatsächlich in Canvas, PDF und SVG sichtbar ist.
- **Gantt reparieren und erweitern:** statt drei fest codierter Spuren die vorhandene `subColumns`-Angabe konsistent verwenden. Zwei beziehungsweise vier echte, gleichwertige Planungsspuren mit lesbaren Überschriften zeichnen; Datum und KW dürfen keine Planungsspur verdecken. Bestehende Gantt-Vorlage erhält wirklich vier Spuren.
- **Neuer Modus Wochenagenda:** chronologische Tagesliste mit sichtbarer Wochenklammer, Wochenwechsel-Linien und einmaliger KW-Beschriftung je Wochenabschnitt. Keine zusätzliche volle Leerzeile je Woche; 31 Tage müssen ins A3-Fenster passen.
- **Neuer Modus Notizatelier:** Tagesliste plus räumlich abgetrennter, durchgehender Monats-Notizspalte. Eigenes Layout der Inhaltsbereiche, nicht bloß eine andere Hintergrundfarbe. Tagesereignisse bleiben in den Tageszeilen, freie Monatsnotizen erhalten einen eigenen Bereich.
- **Neuer Modus Fokus-Checkliste:** Datum/Wochentag plus klar abgegrenzte Abhakfelder und Schreibbereich je Tag. Felder bleiben leere Druckelemente; keine neue Aufgabenverwaltung oder Persistenz interaktiver Häkchen.
- Neue Modi im bestehenden Darstellungswähler, in Wiederherstellung und Share-/Preset-Validierung ergänzen. Ein-/Zweispaltigkeit und Zusatzspalten nur dort anbieten, wo ihre Kombination unterstützt wird; inkompatible Kombinationen nachvollziehbar erklären statt still in einen anderen Modus zu wechseln.
- Neue Share-Felder nur am Ende der bestehenden Feldreihenfolge ergänzen, mit dokumentierten Fallbacks über `??`; bestehende Schlüssel nicht umbenennen. Keine Bibliothek, kein Buildschritt und kein Server für den Betrieb.

Canvas, PNG, PDF und SVG erhalten dieselben Layoutmaße und dieselbe Typografie in physischen Einheiten. Die derzeit unterschiedlichen Schriftgrößen und automatischen Textverkleinerungen der Ausgabewege sind im betroffenen Kalendertextpfad abzugleichen, nicht nur durch größere Preset-Skalierungswerte zu kaschieren.

## 3. Fünf bestehende und zehn neue Vorlagen gestalten

### Bestehende Vorlagen

| Vorlage                          | Überarbeitung                                                                                                                    |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Meisterwerkstatt Eiche & Messing | Charakter durch gedeckte Messinglinien und kräftige Sans-Typografie erhalten; cremefarbenes Papier und Serifenschrift entfernen. |
| Projekt-Matrix Gantt 4-Spur      | Vier echte Spuren, weißer Kopf, größere Beschriftung, graublaue Struktur und neue Kopfzone.                                      |
| Atelier Notizbuch Zweispaltig    | Weiße Flächen, serifenlose Schrift, ruhige warme Graulinien, großzügiger Kopf.                                                   |
| Küsten-Logbuch & Tide            | Kursbuch-Struktur und Tageszählung erhalten; serifenlose Schrift, dezentes Küstenblau statt flächiger Tönung.                    |
| Plotter-Sparmodus Eco Weiß       | Weißen Charakter erhalten; feine, noch druckbare Raster, gut lesbare Schrift und konsistente Kopfabstände.                       |

Bestehende Vorlagennamen und Jahreslogik grundsätzlich erhalten; keine echten Gezeitenfunktionen aus dem Namen „Tide“ ableiten.

### Genau zehn zusätzliche Vorlagen

| Nr. | Arbeitsname        | Struktur und eigenständiger Nutzen                                                                  |
| --- | ------------------ | --------------------------------------------------------------------------------------------------- |
| 1   | Klar Einspaltig    | Klassisch, eine Tagesliste, linksbündiger Kopf, kaum vertikale Linien, neutral.                     |
| 2   | Luftig Zweispaltig | Klassisch, Tage 1–15 und 16–31, größere Schrift, feine horizontale Linien.                          |
| 3   | Familienraster     | Klassisch einspaltig mit vier echten Personenspalten, gedeckte blaue Struktur.                      |
| 4   | Büro Graphit       | Klassisch einspaltig, konsequent Graustufen, klare Wochenbetonung statt Farbakzenten.               |
| 5   | Feinraster Salbei  | Klassisch zweispaltig, zurückhaltende Hilfslinien, schmaler salbeifarbener Monatstrennstreifen.     |
| 6   | Gantt Duo          | Zwei breite Planungsspuren, großzügige Schreibfläche, dezente Wochenmarken.                         |
| 7   | Gantt Team         | Vier echte Planungsspuren, schmaler Datumsbereich, klarere, aber leichte Spurtrennung.              |
| 8   | Wochenagenda       | Neuer Wochenagenda-Modus, wochenweise gruppierte Tagesliste und wiederkehrende Orientierungspunkte. |
| 9   | Notizatelier       | Neuer Notizmodus mit eigener, durchgehender Monats-Notizspalte.                                     |
| 10  | Fokus-Checkliste   | Neuer Checklistenmodus, tägliche Abhakfelder und freier Schreibbereich, monochrom.                  |

Die ersten fünf neuen Varianten verwenden ausdrücklich den klassischen Renderer. Die übrigen sind keine bloßen Farbdubletten. Jede Vorlage bekommt eine abgestimmte Kombination aus Kopfgestaltung, Rasterhierarchie, Trennstreifen und Zusatzinformationen.

Vorhandene sieben Farbthemen einschließlich `wood`, `warm` und `architect` an Weiß, Sans und helle Hervorhebungen anpassen; bestehende Theme-Schlüssel beibehalten, irreführende Beschreibungen korrigieren. Die vorhandene Palette deckt warme, neutrale, grüne und blaue Akzente bereits ab; zusätzliche Farbthemen sind für die vereinbarte Bandbreite nicht erforderlich.

Quelldaten in `presets/genini1.json` überarbeiten und eine passende zusätzliche JSON-Quelldatei für die zehn neuen Vorlagen anlegen. `js/builtInPresets.js` ausschließlich mit `npm run presets:generate` erzeugen, niemals von Hand bearbeiten. Keine Dateiübernahme per Laufzeit-`fetch`, damit `file://` funktioniert.

## 4. Gezielte Regressionstests und tatsächliche Druckprüfung

Bestehende Tests gezielt erweitern, insbesondere `tests/presetCatalog.test.js`, `tests/designPresets.test.js`, `tests/geometry.test.js`, `tests/layoutSettings.test.js`, `tests/shareConfig.test.js`, `tests/canvasRenderer.test.js`, `tests/exportLayouts.test.js` und `tests/realPdfExport.test.js`; nur direkt betroffene Erwartungen anpassen.

- Katalog: genau 15 gültige Einträge, fünf vorhandene plus zehn neue, mindestens fünf neue klassische Varianten, alle auf 420 × 297 mm; deterministische Generierung ohne übersprungene Einträge.
- Druckregeln: weiße Normalflächen und Puffer, Sans-Schrift, begrenzte tatsächliche Hervorhebungsfarben und lesbare Textkontraste; auch alle gelieferten Kalender-Farbthemen prüfen.
- Layoutgrenzen: 28/29/30/31 Tage, Jahresübergang, KW über Monatsgrenzen, ein-/zweispaltige Listen, Monatstrennstreifen und aktivierte Zusatzinhalte. Kopfbereich, letzte Tageszeile und Notizbereiche bleiben innerhalb der 297 mm.
- Gantt: zwei und vier echte Spuren inklusive Überschriften und unverdeckter KW-/Termintexte; die vorhandene Vier-Spur-Vorlage muss den Test vor der Reparatur verfehlen.
- Ausgabequalität: wirkliche Textgrößen nach Anpassung an die verfügbare Breite prüfen, nicht nur gespeicherte Skalierungsfaktoren oder Zeichenbefehle vor späterem Shrinking. Den 5-mm-Kopfabstand gegen Schriftmetriken bzw. gerenderte Textgrenzen prüfen. Lange deutsche Monatsnamen, lange Feiertage und überlagerte Termine gezielt einbeziehen.
- Serialisierung: neue Modi/Felder speichern, laden und per Folgejahres-Link übertragen; fehlende neue Felder in älteren Konfigurationen sauber behandeln. Kalenderdaten und bestehende Export-Schlüssel unverändert lassen.
- Vorschau, PNG, SVG und echtes PDF für repräsentative neue und bestehende Layouts vergleichen. `file://`-Smoke-Test mit allen 15 Vorlagen; mehrere aussagekräftige Ausschnitte in 100-%-Ansicht und ein Probeblatt für die manuelle Papierprüfung bereitstellen. Die physische Druckprobe ist eine zusätzliche Nutzerabnahme, kein Ersatz für automatisierte Messungen.
- Erst gezielte Tests, dann `npm run presets:generate` und vollständiges `npm test`. Abhängigkeiten nur installieren, falls die reale PDF-Prüfung tatsächlich wegen fehlendem `jspdf` scheitert.

## 5. Dokumentation und Abnahme

`README.md` und die direkt betroffenen Einträge in `FUNKTIONSUEBERSICHT.md` aktualisieren: A3-Sichtfenster versus Rollenformat, 15 Vorlagen, neue Modi, Druckregeln, Kopfzone und Gantt-Spuren. Veraltete 30-cm-Standardangaben und betroffene Share-Feldbeschreibungen konsistent korrigieren; keine pauschalen Änderungen an fachfremden Kapiteln.

Abgeschlossen ist die Umsetzung erst, wenn alle 15 Vorlagen ohne Server ladbar sind, alle gelieferten Themen den Regeln folgen, die drei neuen Modi und Gantt-Spurvarianten in den Ausgabewegen funktionieren und die Mindestgrößen sowie Kopfabstände nachweisbar eingehalten werden. Umfang bleibt auf Kalendergestaltung und ihre direkten Daten-, UI- und Exportabhängigkeiten begrenzt; kein CAD-Redesign, keine interaktive Aufgabenverwaltung.

**Weitere Ideen, ausdrücklich außerhalb des Pflichtumfangs:** Eine kleine Kontaktbogen-Vorschau könnte alle 15 Vorlagen vergleichbar nebeneinander zeigen. Hilfreich wären außerdem ein optionaler Druck-Preflight mit konkreten Hinweisen zu Textgröße und Kontrast, eine reine Schwarzweiß-Ausgabe für Laserdrucker sowie frei benennbare Personen-/Projektspuren. Ein separat wählbares Kalibrierblatt mit 100-mm-Messstrecke und abgestuften Rasterlinien könnte helfen, die Darstellung auf dem eigenen Drucker zu beurteilen.

## Umsetzungsstand vom 1. Dezember 2026

- A3-Geometrie, validierte separate Kopfzone, gemeinsame Millimeter-Zeichenbefehle, zwei/vier Gantt-Spuren und alle drei neuen Modi umgesetzt. Altvorlagen behalten ohne neues Feld ihre Aufteilung und expliziten Maße; Share-Felder sind nur hinten ergänzt.
- Zwei JSON-Quellen liefern deterministisch genau 15 gültige Vorlagen. Alle sieben Farbthemen und die gelieferten Vorlagen verwenden Weiß, Lato und helle Hervorhebungen.
- Die Offline-Prüfung deckte vorhandene CDN-Abhängigkeiten auf. Bestehende Bibliotheken, Icons und UI-Schriften liegen nun mit Lizenzen lokal; UI-Utilities sind statisches CSS. Alle 15 Vorlagen laden unter `file://` ohne externe Requests; Browser-PDF und SVG sowie der 300-DPI-PNG-Pfad sind geprüft.
- `npm run print:proof` erzeugt [sieben A3-Probeseiten](druckprobe/a3-druckprobe.pdf), SVG-Seiten und maßhaltige Ausschnitte in [druckprobe/](druckprobe/). Automatisierte Tests prüfen reale Glyphen-/Layoutgrenzen, Mindestgrößen, Kopfreserve, Serialisierung und echte PDF-Ausgaben.

**Noch als manuelle Nutzerabnahme offen:** Die Probeseiten auf Papier mit „100 % / tatsächliche Größe“ ohne Seitenanpassung drucken und Lesbarkeit, Linien sowie Maße am eigenen Drucker bestätigen. Es wurde kein physischer Ausdruck ausgelöst.
