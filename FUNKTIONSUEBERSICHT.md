# Funktionsübersicht CronoScroll

Diese Bestandsaufnahme dient dazu, den Funktionsumfang zu prüfen und überflüssige Funktionen zu markieren. CronoScroll erzeugt aus den Maßen einer Schreibplatte einen 14-monatigen Rollkalender: Dezember des Vorjahres, das Zieljahr und Januar des Folgejahres. Er kann für einen selbst gebauten Rahmen gestaltet, in der Vorschau betrachtet und exportiert werden.

## Leseschlüssel

- **Noch benötigt?**: `[ ]` ist bewusst offen; zum Markieren in `[x]` ändern. Die Markierung ist eine Entscheidungshilfe und keine Bewertung durch die Anwendung.
- **README** und **Webseite** sind zwei getrennte Vergleichsspalten: **Ja** = ausdrücklich oder inhaltlich beschrieben bzw. angeboten, **Teilw.** = nur ein Teil oder mit wesentlicher Einschränkung, **Nein** = nicht beschrieben bzw. nicht vorhanden. „Webseite“ umfasst neben [index.html](./index.html) auch die von ihr eingebundenen JavaScript-Dateien.
- **Ja / Nein** bedeutet nur in der README beschrieben, **Nein / Ja** nur auf der Webseite angeboten. Die Spalten sind kein Gütesiegel: Wichtige Abweichungen stehen in der letzten Spalte.
- Stand: Abgleich von [README.md](./README.md), [index.html](./index.html) und der aktuellen Implementierung in [js/](./js/); [OLD](./OLD/) wurde nicht ausgewertet. Das ist eine statische Bestandsaufnahme, keine vollständige Browser- und Druckprüfung.

## 1. Anwendung und Vorschau bedienen

Diese Funktionen steuern den Arbeitsbereich und die Ansicht, nicht die tatsächlichen Papiermaße.

| Noch benötigt? | Funktion | README | Webseite | Details / Einschränkungen |
|---|---|---|---|---|
| [ ] | Anwendung im Browser öffnen | Ja | Ja | Lokal über `index.html` oder über GitHub Pages; für das Laden externer Bibliotheken und Styles können Netzwerkzugriff und deren Verfügbarkeit erforderlich sein. |
| [ ] | Seitenleiste ein- und ausklappen | Nein | Ja | Schafft mehr Platz für die Vorschau. |
| [ ] | Zwischen den Einstellungstabs wechseln | Nein | Ja | Maße, Struktur, Erscheinung, Termine und Vorlagen & Teilen; Tab-Tasten und Pfeiltasten unterstützen die Tastaturbedienung. |
| [ ] | Drei-Monats-Schreibplatte anzeigen | Ja | Ja | Zeigt drei aufeinanderfolgende Monats­spalten mit Datumsbereich. |
| [ ] | Drei-Monats-Fenster monatlich zurück- und vorwärtsbewegen | Ja | Ja | Über Schaltflächen oder Pfeiltasten; die Startposition ist auf die möglichen Drei-Monats-Ausschnitte innerhalb der 14 Monate begrenzt. |
| [ ] | Ganze 14-monatige Druckrolle anzeigen | Ja | Ja | Einschließlich Vor- und Nachlauf; das aktuelle Drei-Monats-Fenster ist rot markiert. |
| [ ] | Drei-Monats-Fenster in der Rollenansicht ziehen | Nein | Ja | Das rote Fenster lässt sich mit der Maus monatsweise verschieben. |
| [ ] | Per Klick auf einen Monat zur Drei-Monats-Ansicht navigieren | Ja | Nein | Die README verspricht Klick-zu-Monat-Navigation. Ein Klick auf eine gültige Tageszelle öffnet stattdessen den Dialog für einen neuen Termin. |
| [ ] | Vorschau vergrößern und verkleinern | Teilw. | Teilw. | Über `+`/`−` sowie Strg-/Cmd-Mausrad. README: stufenlos 20–300 %; Code: Schritte von 20 bzw. 10 Prozentpunkten und Grenzen 15–350 %. Fit All kann bis 12 % gehen. |
| [ ] | Zoom auf 100 % zurücksetzen | Ja | Ja | Beim Wechsel zur Schreibplattenansicht wird ebenfalls auf 100 % zurückgesetzt. |
| [ ] | Ganze Rolle einpassen („Fit All“) | Ja | Teilw. | Nur in der Rollenansicht; die Berechnung ist auf 12–100 % begrenzt, daher passt eine sehr lange Rolle nicht zwingend vollständig in den verfügbaren Bereich. |
| [ ] | Vorschaubereich scrollen | Nein | Ja | Bei größeren Ansichten über den scrollbaren Arbeitsbereich. |

## 2. Jahr, Maße und Rollengeometrie

Die Maße bestimmen die Kalendergeometrie und die Basis der Zuschnittliste. Die angegebenen Standardwerte entsprechen der Anwendung.

| Noch benötigt? | Funktion | README | Webseite | Details / Einschränkungen |
|---|---|---|---|---|
| [ ] | Zieljahr wählen | Ja | Ja | Eingabefeld mit HTML-Grenzen 1900–2100; der Jahreswechsel berechnet Feiertage und Ferien neu und ersetzt die bisherige Terminliste. |
| [ ] | Sichtbare Höhe der Schreibplatte einstellen | Ja | Ja | Standard 29,7 cm bei 42 cm Breite: A3-Sichtfenster, nicht Rollenformat. Neue Defaults und Built-ins haben eine separate 22–24-mm-Kopfzone; Resthöhe für 31 bzw. 16 Tageszeilen. Vollständige Altvorlagen behalten ohne Kopfzonenfeld die bisherige Aufteilung und gespeicherte Maße. |
| [ ] | Breite des Drei-Monats-Sichtfensters einstellen | Ja | Ja | Standard 42 cm; eine Monatsspalte ist ein Drittel davon breit. |
| [ ] | Vorlauf und Nachlauf getrennt einstellen | Teilw. | Ja | Standard jeweils 15 cm; die README beschreibt einen gemeinsamen Puffer. **Achtung:** Der Geometriecode ersetzt den Wert `0` durch 15 cm. |
| [ ] | Wickelzugabe links und rechts einstellen | Nein | Ja | (`input-winding-allowance-left/right`, 0–200 mm, Standard 0 mm) Verlängern den effektiven Vorlauf (`leadInMm`) bzw. Nachlauf (`leadOutMm`) und damit die Gesamtlänge `lTotalMm`; gedacht für Papier, das auf den Walzen aufgewickelt bleibt. |
| [ ] | Papiergrammatur einstellen | Nein | Ja | (`input-paper-grammage`, 60–250 g/m², Standard 80 g/m²) Rein deklarativer Parameter; wird als Näherung für die Papierdicke an das CAD-Modul weitergegeben und beeinflusst dort den berechneten Rollendurchmesser. |
| [ ] | Automatisch berechnete Monatsbreite, Tagesfeldhöhe und Rollenlänge ablesen | Ja | Ja | Bei Standardmaßen 14 cm, ca. 0,887 / 1,719 cm Tageshöhe (22-mm-Kopfzone) und 226 cm Rollenlänge. Die A3-Höhe ändert die Länge nicht. |
| [ ] | Inhalt des linken Vorlaufs auswählen | Ja | Teilw. | Mit separater Kopfzone übernehmen alle Ausgaben Titel, Jahresübersicht und Notizen in physischen Schriftgrößen. Alte Layouts behalten ihre bisherigen Exportpfade. |
| [ ] | Eigenen Titel für den Vorlauf eingeben | Nein | Teilw. | In Vorschau und PDF bei Auswahl „Großer Kalendertitel“; nicht im SVG. |
| [ ] | Inhalt des rechten Nachlaufs auswählen | Nein | Teilw. | Vorschau: Montagebereich oder Jahresrückblick mit Notizlinien; PDF und SVG zeigen stattdessen Montagebeschriftung. |

## 3. Kalenderstruktur

Diese Einstellungen beeinflussen die Darstellung der Tageszeilen und Monatsköpfe. Nicht alle Exportformate übernehmen sie gleichermaßen.

| Noch benötigt? | Funktion | README | Webseite | Details / Einschränkungen |
|---|---|---|---|---|
| [ ] | Tageslisten pro Monat ein- oder zweispaltig anordnen | Ja | Ja | Zweispaltig: Tage 1–15 links, 16–31 rechts; der Monatskopf spannt beide Listen. Sichtfenster, Monatsbreite und Bannerlänge bleiben unverändert. |
| [ ] | Monate optisch trennen | Ja | Ja | Für beide Tageslistenlayouts unabhängig: optional 0,1–20 mm breiter farbiger Streifen oder Streifen in Papierfarbe, auf Wunsch einschließlich Kopfzeile. Tagesfelder werden schmaler; Vorschau und PDF-, SVG- und PNG-Export übernehmen die Trennung. |
| [ ] | Tageszeilen in Personen-Spalten aufteilen | Nein | Ja | Eine bis vier Spalten; in Vorschau, PDF und SVG vorhanden, mit unterschiedlichen Linienstilen. |
| [ ] | Gantt-Planungsspuren anzeigen | Ja | Ja | Gleich breite, beschriftete Spuren nach Vorlageneinstellung; Datum, KW und Termintext stehen links davon. |
| [ ] | Wochenagenda, Notizatelier und Fokus-Checkliste wählen | Ja | Ja | Wochenklammer mit einmaliger KW je Abschnitt; eigenständige Monats-Notizspalte; leere tägliche Abhakfelder mit Schreibbereich. Einspaltig ohne Zusatzspalten; nicht unterstützte Kombinationen werden erklärt und deaktiviert. |
| [ ] | Separate Kopfzone einstellen | Ja | Ja | 18–40 mm, Standard 22 mm, Gantt-Vorlagen 24 mm; mindestens 5 mm Luft über den tatsächlichen Monatsnamen-Glyphen. Leer erhält die Altaufteilung. |
| [ ] | Schreiblinien pro Tag einstellen | Nein | Ja | Keine bis drei Hilfslinien; auch in PDF und SVG. |
| [ ] | Stil der Schreiblinien wählen | Nein | Teilw. | Gestrichelt, gepunktet oder durchgezogen in der Vorschau; PDF zeichnet durchgezogene, SVG gestrichelte Linien unabhängig von der Auswahl. |
| [ ] | Kalenderwochen ein- und ausblenden | Nein | Ja | ISO-8601-Kalenderwochen an Montagen, links oder rechts wählbar; Wochenagenda mit unveränderter Wochenklammer. Auch in PDF und SVG. |
| [ ] | Mondphasen ein- und ausblenden | Nein | Teilw. | Piktogramme in Vorschau und Export, soweit im Layout Platz vorhanden ist; im klassischen Design rücken Termintexte bei ausgeschalteten Mondphasen nach links. |
| [ ] | Tagesinhalt vertikal ausrichten | Nein | Ja | Im klassischen Design oben, mittig oder unten mit einstellbarem Innenabstand; gemeinsam für alle Einträge und beide Tageslistenlayouts. |
| [ ] | Schnitt- und Passermarken ein- und ausblenden | Nein | Teilw. | In Vorschau und PDF gezeichnet; SVG enthält keine entsprechenden Marken. Am Seitenrand gezeichnete Teile können abgeschnitten werden. |
| [ ] | Textstil der Monatsköpfe wählen | Nein | Teilw. | Großbuchstaben, gemischt oder nummeriert in Vorschau und PDF; SVG verwendet immer Großbuchstaben. |
| [ ] | Monatsköpfe ausrichten | Nein | Ja | Zentriert oder linksbündig; auch in PDF und SVG. |

## 4. Erscheinungsbild und Typografie

Farben und Schrift bestimmen das Erscheinungsbild. Farbwelten ändern mehrere Stilwerte zugleich; einzelne Werte lassen sich anschließend separat einstellen. Sie sind unabhängig von der Kalenderdarstellung. Mit separater Kopfzone verwenden Vorschau, PNG, PDF und SVG gemeinsame Millimeter-Zeichenbefehle und TTF-Messwerte: Datum/Wochentag mindestens 12 pt, Termin/KW/Spur mindestens 10 pt, Monatsnamen mindestens 16 pt. Lange Zusatztexte werden gekürzt, nicht verkleinert.

| Noch benötigt? | Funktion | README | Webseite | Details / Einschränkungen |
|---|---|---|---|---|
| [ ] | Kalenderdarstellung wählen | Ja | Ja | Klassisch, fünf bisherige Spezialdarstellungen und drei neue Modi; Auswahlkarten zeigen Beschreibung, Zustand und gegebenenfalls Kombinationshinweise. |
| [ ] | Farbwelt auswählen | Ja | Ja | Sieben Farbwelten mit weißem Papier und Monatskopf, Lato und Wochenendakzenten bis 12 % Deckkraft. Die einzelnen Einstellungen bleiben bearbeitbar. |
| [ ] | Mitgelieferte Schrift auswählen | Ja | Teilw. | Lato, PT Serif und Cousine sowie eine weitere Lato-Auswahl; Vorschau und PDF verwenden eingebettete Schriften, SVG eine fest vorgegebene Systemschrift. |
| [ ] | Eigene TTF-Schrift lokal laden | Ja | Teilw. | Für Vorschau und PDF; eine Datei für normale, fette und kursive Stellen. Nach Neuladen erneut auswählen; SVG übernimmt sie nicht. Erkennbare übergroße Kerning-Untertabellen lösen eine Warnung aus. |
| [ ] | Schriftgröße der Monatsköpfe skalieren | Ja | Teilw. | In Vorschau und PDF; SVG verwendet eine feste Größe. |
| [ ] | Schriftgröße der Tageszeilen skalieren | Ja | Teilw. | In Vorschau und PDF; SVG verwendet eine feste Größe. |
| [ ] | Papierfarbe wählen | Ja | Ja | Alle 15 Built-ins liefern weiße Normal-, Kopf-, Leer- und Pufferflächen sowie Lato. Nur optionale Wochenend-/Ereignisakzente sind getönt (bis 12 %), Texte kontrastreich. Eigene Farbwerte bleiben bearbeitbar. |
| [ ] | Stärke der Rasterlinien einstellen | Ja | Ja | Eingabe in Millimetern; Vorschau skaliert auf Bildschirmdarstellung. |
| [ ] | Stärke des Außenrahmens einstellen | Ja | Ja | Eingabe in Millimetern; Vorschau skaliert auf Bildschirmdarstellung. |
| [ ] | Rasterfarbe wählen | Ja | Ja | Für Kalenderlinien. |
| [ ] | Standard-Textfarbe für Werktage wählen | Ja | Ja | Die Monatskopf- und Terminfarben können davon abweichen. |
| [ ] | Samstags-Hintergrund und -Schrift getrennt wählen | Teilw. | Teilw. | Vorschau und PDF verwenden beide Werte; SVG verwendet für die Samstagsschrift die Sonntagsschriftfarbe. |
| [ ] | Sonntags-Hintergrund und -Schrift getrennt wählen | Teilw. | Ja | Die README nennt Wochenendfarben allgemein. |
| [ ] | Farben für Feiertage, Ferien und eigene Termine festlegen | Nein | Ja | Eine Kategorie-Farbänderung aktualisiert alle bestehenden Einträge dieser Kategorie. Einzelne Farben bleiben im Tab „Termine“ änderbar; ein späterer Kategorienwechsel überschreibt diese Einzelfarbe erneut. |

## 5. Feiertage, Ferien und eigene Termine

Termine erscheinen in der Liste und auf passenden Kalendertagen. Die Werte sollten vor dem Drucken geprüft werden; die Anwendung ist keine amtliche Feiertags- oder Ferienquelle.

| Noch benötigt? | Funktion | README | Webseite | Details / Einschränkungen |
|---|---|---|---|---|
| [ ] | Land für Feiertage und Ferien auswählen | Teilw. | Ja | Deutschland, Österreich oder Schweiz; die README beschreibt nur Deutschland. Ein Wechsel ersetzt die bestehende Terminliste. |
| [ ] | Bundesland bzw. Region auswählen | Teilw. | Ja | 16 deutsche und 9 österreichische Länder, aber nur 9 auswählbare Schweizer Kantone; ein Wechsel ersetzt die bestehende Terminliste. Standard: Nordrhein-Westfalen. |
| [ ] | Feiertage automatisch für den 14-Monats-Zeitraum berechnen | Ja | Teilw. | Bewegliche Feiertage werden über Ostern berechnet, Übergangsmonate berücksichtigt. Die hinterlegten Regeln sind vereinfacht; die README-Zusage „alle gesetzlichen Feiertage“ ist damit nicht garantiert. |
| [ ] | Schulferien laden | Ja | Teilw. | Oster-, Sommer-, Herbst- und Weihnachtsferien, für BW/BY zusätzlich Pfingstferien. Es sind modellierte Zeiträume, keine verifizierten amtlichen Ferientermine. |
| [ ] | Feiertage und Ferien neu berechnen | Ja | Ja | Schaltfläche ersetzt die gesamte Terminliste, einschließlich eigener und importierter Termine. Auch Jahr-, Länder- und Regionswechsel tun dies. |
| [ ] | Terminliste nach Kategorien filtern | Nein | Ja | Alle, Feiertage, Ferien oder eigene Termine; importierte `.ics`-Einträge zählen zu eigenen Terminen. |
| [ ] | Termine suchen | Nein | Ja | Suche nach Titel oder Beginn-Datum in der Terminliste. |
| [ ] | Eigenen Termin oder Zeitraum über „Neu“ anlegen | Ja | Ja | Bezeichnung, Beginn, inklusive Ende und Farbe; Vorgabe ist der 1. Juni des Zieljahres. |
| [ ] | Per Klick auf einen Kalendertag einen Termin anlegen | Nein | Ja | In beiden Ansichten für gültige Tageszellen; der angeklickte Tag wird als Beginn und Ende vorbelegt. |
| [ ] | Termine in der Liste bearbeiten | Ja | Ja | Titel, Beginn, Ende und Farbe auch bei automatisch erzeugten oder importierten Einträgen. |
| [ ] | Termine einzeln löschen | Nein | Ja | Gilt auch für Feiertage und Ferien; eine Neuberechnung stellt generierte Einträge wieder her. |
| [ ] | Mehrere Termine am selben Tag anzeigen | Nein | Teilw. | In der Vorschau wird ein bevorzugter Eintrag beschriftet und ein zusätzlicher Farbindikator angezeigt; gesetzliche Feiertage haben Vorrang. Nicht alle Einträge werden einzeln im Kalender ausgeschrieben. |
| [ ] | Termine aus einer `.ics`-Datei importieren | Nein | Teilw. | Fügt erkannte Ereignisse hinzu; verarbeitet im Wesentlichen Titel und Datum, keine Wiederholungsregeln oder Uhrzeiten. Das exklusive iCal-Enddatum wird beim Import nicht in ein inklusives umgerechnet. |
| [ ] | Terminliste als `.ics` exportieren | Nein | Teilw. | Exportiert alle aktuellen Einträge als Ganztagstermine, unabhängig vom Listenfilter; keine Uhrzeiten oder Wiederholungsregeln. |

## 6. Vorlagen und Teilen

Vorlagen liegen im lokalen Browserspeicher und sind an den jeweiligen Browser bzw. dessen Daten gebunden.

| Noch benötigt? | Funktion | README | Webseite | Details / Einschränkungen |
|---|---|---|---|---|
| [ ] | Aktuellen Stand unter einem Namen speichern | Ja | Ja | Speichert den Anwendungszustand einschließlich Terminliste; ein bestehender Name wird überschrieben. |
| [ ] | Gespeicherte Vorlage laden | Ja | Ja | Stellt gespeicherte Einstellungen einschließlich Ereignisfarben und Termine wieder her. Eigene TTF-Dateien selbst werden nicht mitgespeichert und müssen nach Neuladen erneut gewählt werden. |
| [ ] | Gespeicherte Vorlage löschen | Ja | Ja | Entfernt die betreffende Vorlage aus dem lokalen Browserspeicher. |
| [ ] | Integrierten Katalog laden | Ja | Ja | Genau 15 Vorlagen aus zwei JSON-Quellen; deterministisch über `npm run presets:generate` erzeugt und ohne Laufzeit-Fetch auch unter `file://` verfügbar. |
| [ ] | Neue Modi und Kopfzone teilen | Ja | Ja | Bestehende Share-Feldreihenfolge bleibt erhalten; `headerHeightMm` ist zuletzt angehängt. Fehlend/null erhält Altverhalten, neue Modi verwenden dann 22 mm. Ungültige Kombinationen werden ohne Teiländerung gemeldet. |

## 7. Druckdaten und Bauunterlagen

Die Exporte werden aus dem aktuellen Stand erzeugt. Für neue Defaults und alle 15 Built-ins sind Kalendertext und Pufferinhalte über gemeinsame Zeichenbefehle vereinheitlicht. Die oben beschriebenen alten Renderer-Einschränkungen gelten nur noch für vollständige Altlayouts ohne separate Kopfzone.

| Noch benötigt? | Funktion | README | Webseite | Details / Einschränkungen |
|---|---|---|---|---|
| [ ] | Rollen-PDF für Plotter herunterladen | Ja | Ja | Vektor-PDF `Rollkalender-[Jahr].pdf` mit deutschem Kalendarium und eingebetteter Schrift; benötigt jsPDF. |
| [ ] | A3-Druckprobe erzeugen | Ja | Ja | `npm run print:proof` erzeugt sieben A3-Querformat-PDF-Seiten und SVG-Seiten/-Ausschnitte. Ohne Seitenanpassung bei 100 % drucken; die physische Papierprüfung ist eine zusätzliche Nutzerabnahme. |
| [ ] | Schnittmarken-Stil wählen | Nein | Ja | (`select-crop-mark-style`: `none` / `corners` / `lines`) Ersetzt den binären Schalter `showCropMarks`. `corners` zeichnet L-förmige Ecken, `lines` gestrichelte Vollbreitenlinien an Vorlauf- und Nachlaufkante; gilt für Canvas-Vorschau, PDF und SVG. |
| [ ] | Geschätzten Schwarz- und Farbauftrag der ganzen Rolle anzeigen und Farbdeckung reduzieren | Nein | Ja | Statusleiste: K und summiertes C+M+Y aus einer verkleinerten RGB-Renderung; im Tab „Erscheinung“ lassen sich Änderungsvorschläge vergleichen und einzeln anwenden. Ohne Druckerprofil keine verbindliche Verbrauchs- oder Preisangabe. |
| [ ] | Rollen-SVG herunterladen | Nein | Ja | `Rollkalender-[Jahr].svg`; verwendet einen eigenen Renderer und übernimmt nicht alle Vorschau-Einstellungen. |
| [ ] | Rollen-PNG herunterladen | Ja | Ja | 300 DPI aus der Rollenansicht, ohne rotes Sichtfenster und unabhängig vom Geräte-Pixelverhältnis. Layout und Typografie entsprechen der Vorschau. |
| [ ] | Dynamische Material- und Zuschnittliste anzeigen | Teilw. | Ja | Zeigt Maße für zwei Tragleisten, zwei Rundstäbe, eine Schreibplatte, die Papierbahn und Tageszeilenhöhe. Die README gibt Bauempfehlungen, beschreibt aber keinen interaktiven Dialog. |
| [ ] | Zuschnittliste in die Zwischenablage kopieren | Nein | Ja | Text mit Maßen und Materialvorschlägen; setzt verfügbare Zwischenablageberechtigung voraus. |

## 8. Physischer Rollkalender

Diese Handlungen gehören zum in der README beschriebenen Gesamtkonzept, sind aber keine Bedienfunktionen der Webseite.

| Noch benötigt? | Funktion | README | Webseite | Details / Einschränkungen |
|---|---|---|---|---|
| [ ] | Rahmen und Schreibplatte selbst bauen | Ja | Nein | README mit Konstruktionsskizzen und Materialempfehlungen; die Webseite unterstützt lediglich mit einer Zuschnittliste. |
| [ ] | Papierbanner drucken und in den Rahmen einsetzen | Ja | Nein | Physischer Druck und Montage erfolgen außerhalb der Webanwendung. |
| [ ] | Papierrolle auf- und abwickeln | Ja | Nein | Physische Walzen bewegen das Banner über die Schreibplatte; die Webseite simuliert das Drei-Monats-Fenster. |
| [ ] | Termine handschriftlich auf dem Kalender notieren | Ja | Nein | Geschieht auf dem gedruckten Banner; die digitalen Termine der Webseite sind davon unabhängig. |

## 9. CAD-Toleranzparameter

Diese Einstellungen steuern die Passungsberechnung im CAD-Modul und haben keinen Einfluss auf den Kalender-Export.

| Noch benötigt? | Funktion | README | Webseite | Details / Einschränkungen |
|---|---|---|---|---|
| [ ] | Sackloch-Bohrspiel einstellen | Nein | Ja | (`blindHoleClearanceMm`, CAD-Gruppe 4) Zusätzliche Bohrtoleranz für die Stabaufnahme; bei Wert > 0 wird der empfohlene Bohrdurchmesser in der BOM ausgegeben. |
| [ ] | Stab-Axialspiel einstellen | Nein | Ja | (`rodAxialPlayMm`, CAD-Gruppe 4) Spielraum des Rundstabs in Längsrichtung; beeinflusst die Mindestlänge der Stababschnitte. |
| [ ] | Mindest-Restspalt-Warnschwelle einstellen | Nein | Ja | (`minSideGapMm`, CAD-Gruppe 3) Auslöser für eine Kollisionswarnung, wenn der seitliche Abstand zwischen Papierbahn und Stab die angegebene Schwelle unterschreitet. |

## 10. Rendering-Optimierungen (intern)

Diese Maßnahmen sind für den Endnutzer nicht direkt sichtbar, verbessern jedoch die Reaktionsgeschwindigkeit der Anwendung.

| Maßnahme | Beschreibung |
|---|---|
| `requestAnimationFrame`-Guard für Kalender-Vorschau | `scheduleRenderPreview()` unterdrückt überflüssige Neuzeichnungen zwischen zwei Bildschirm-Refreshes; insbesondere bei schnell aufeinanderfolgenden Slider-Ereignissen. |
| Debounce für Farbdeckungsanalyse (400 ms) | `scheduleCoverageStatus()` verzögert die aufwändige Offscreen-Pixelanalyse, die mit `updateCoverageStatus()` den gesamten 14-Monats-Canvas auswertet. |
| Debounce für Folgejahres-URL (250 ms) | `scheduleNextYearLink()` serialisiert die Einstellungen erst nach einer Pause, um unnötige URL-Berechnungen beim Tippen zu vermeiden. |
| `requestAnimationFrame`-Guard für CAD-Zeichnung | `scheduleUpdate()` im CAD-Modul bündelt parallele Parameteränderungen zu einem einzigen Neuzeichenlauf. |
