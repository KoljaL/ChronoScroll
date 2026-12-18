# CronoScroll — Scroll Calendar 📜

> **Ein interaktiver Generator für endlose Rollkalender mit 3-Monats-Schreibplatte für Großformat-Plotter.**

---

## 💡 Das Konzept

Klassische Kalender blättert man monatsweise um. **CronoScroll** basiert auf dem Prinzip antiker Schriftrollen (*Volumina*):
Der Kalender wird als **ein einziges, zusammenhängendes Banner** (über 2 Meter lang) auf Endlospapier gedruckt und in einen Wand- oder Tischrahmen aus Holz eingespannt.

### Der physische Rahmenaufbau:
* **Zwei horizontale Holzleisten (oben & unten):** Bilden das tragende Gerüst. Sie halten links und rechts die Lagerungen der Rundstäbe und fixieren mittig die Rückwand.
* **Zwei vertikale Rundstäbe (Walzen):** Sind drehbar in der oberen und unteren Holzleiste gelagert und dienen zum Auf- und Abwickeln des Papierbanners.
* **Feste Rückwand / Schreibplatte:** Ist stabil an den beiden horizontalen Holzleisten montiert und bietet eine plane Unterlage zum handschriftlichen Eintragen von Notizen.
* **3-Monats-Sichtfenster:** Die Schreibplatte ist so dimensioniert, dass immer exakt **drei Monate gleichzeitig** im Blickfeld liegen (z. B. Vormonat, aktueller Monat und Folgemonat).
* **14-Monate-Zyklus:** Das Banner umfasst 14 Monate (Dezember des Vorjahres $\to$ alle 12 Monate des Zieljahres $\to$ Januar des Folgejahres). Dadurch rollt man nahtlos über den Jahreswechsel.

---

## 📐 Grafische Darstellung des fertigen Kalenders

### Konstruktions- & Rahmenplan

```text
 ╔══════════════════════════════════════════════════════════════════════════════════════════════════════╗
 ║                         OBERE HORIZONTALE HOLZLEISTE (Tragrahmen)                                    ║
 ║     [ Lager links ] ═══════════════[ Verschraubung Rückwand ]═══════════════ [ Lager rechts ]       ║
 ╚══════════╦══════════════════════════════════════════════════════════════════════════╦════════════════╝
            ║                                                                           ║
      ┌─────╨─────┐                     ┌──────────────────────────────────┐      ┌─────╨─────┐
      │  Linker   │ ◄── Wickel-Puffer ─►│   RÜCKWAND / SCHREIBPLATTE       │◄────►│  Rechter  │
      │  Rundstab │     (z.B. 15 cm)    │   (fest an Querleisten montiert) │      │  Rundstab │
      │           │                     │                                  │      │           │
      │    (O)    │═════════════════════│  ┌────────────────────────────┐  │══════│    (O)    │
      │     ║     │  Papierbahn gleitet │  │  MONAT 1  │ MONAT 2│ MONAT 3│ │  │      │     ║     │
      │     ║     │  über die Platte ─► │  ├───────────┼────────┼────────┤ │  │      │     ║     │
      │     ║     │                     │  │ 01 Sa     │ 01 Di  │ 01 Fr  │ │  │      │     ║     │
      │     ║     │                     │  │ 02 So [WE]│ 02 Mi  │ 02 Sa  │ │  │      │     ║     │
      │     ║     │                     │  │ ...       │ ...    │ ...    │ │  │      │     ║     │
      │     ║     │                     │  │ 31 Mo     │ [Leer] │ 31 So  │ │  │      │     ║     │
      │     ║     │                     │  └────────────────────────────┘  │      │     ║     │
      │    (O)    │                     │                                  │      │    (O)    │
      │           │                     │◄─────── Breite: B_visible ──────►│      │           │
      │(Abwickeln)│                     │          (z.B. 42,0 cm)          │      │(Aufwickeln│
      └─────╥─────┘                     └──────────────────────────────────┘      └─────╥─────┘
            ║                                            ▲                              ║
            ║                                            │ Höhe: H_visible              ║
            ║                                            │ (z.B. 32,0 cm)               ║
            ║                                            ▼                              ║
 ╔══════════╩══════════════════════════════════════════════════════════════════════════╩════════════════╗
 ║     [ Lager links ] ═══════════════[ Verschraubung Rückwand ]═══════════════ [ Lager rechts ]       ║
 ║                         UNTERE HORIZONTALE HOLZLEISTE (Tragrahmen)                                   ║
 ╚══════════════════════════════════════════════════════════════════════════════════════════════════════╝
```

### Explosions- / Baugruppenansicht (Seitenprofil)

```text
       Rückseite (Wand)
             │
             ▼
      ┌─────────────┐  ◄── Obere Querleiste
      │  [Lager] ───┼──────────────┐
      │     │       │              │
      │     ▼       │              │
      │  (Rundstab) │         [Rückwand / Schreibplatte]
      │     │       │              │
      │     ▼       │              │  ◄── Papierbahn läuft auf der Vorderseite
      │  [Lager] ───┼──────────────┘
      └─────────────┘  ◄── Untere Querleiste
             ▲
             │
       Vorderseite
```

### Papierfluss & Funktionsdiagramm

```mermaid
flowchart LR
    subgraph Gestell ["Holz-Traggestell (Obere & Untere Leiste)"]
        direction LR
        A["Linker Rundstab<br>(Vorratsrolle / Abwickeln)"]
        B["Rückwand & Schreibplatte<br>(3-Monats-Sichtfenster)"]
        C["Rechter Rundstab<br>(Archivrolle / Aufwickeln)"]
    end

    A -->|"Wickel-Puffer (15 cm)"| B
    B -->|"Wickel-Puffer (15 cm)"| C
```

---

## 🧮 Das Mathematische Modell

Alle Abmessungen leiten sich dynamisch von der montierten Schreibplatte ab:

| Parameter                       | Symbol               | Formel / Erklärung                                                                                                                  | Standardwert                            |
| :------------------------------ | :------------------- | :---------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------- |
| **Plattenbreite (Sichtbreite)** | $B_{\text{visible}}$ | Lichte Weite der 3 sichtbaren Monate                                                                                                | $42{,}0\text{ cm}$                      |
| **Monatsspalten-Breite**        | $B_{\text{month}}$   | $B_{\text{month}} = \frac{B_{\text{visible}}}{3}$                                                                                   | $14{,}00\text{ cm}$                     |
| **Sichtfensterhöhe**            | $H_{\text{visible}}$ | A3-Querformat-Sichtfenster: 420 × 297 mm                                                                                             | $29{,}7\text{ cm}$                      |
| **Kopfzone**                    | —                    | Separate, einstellbare Kopfzone (10–40 mm); der Monatsname steht vertikal mittig mit gleichem Abstand nach oben und unten und passt vollständig hinein | $22\text{ mm}$                         |
| **Tagesfeld-Höhe**              | $H_{\text{day}}$     | Verbleibende Höhe nach der Kopfzone, geteilt durch 31 bzw. 16 Tageszeilen                                                            | ca. $0{,}887\text{ cm}$ / $1{,}719\text{ cm}$ |
| **Wickel-Puffer**               | $\text{Puffer}$      | Freiraum für Befestigung an den Rundstäben                                                                                          | je $15{,}0\text{ cm}$                   |
| **Wickelzugabe links / rechts** | —                    | Optionaler Zusatz zum Puffer für aufgewickelt bleibendes Papier; verlängert `leadInMm` / `leadOutMm`                                | je $0\text{ mm}$                        |
| **Papiergrammatur**             | —                    | Deklarativer Wert (60–250 g/m²); dient dem CAD-Modul als Näherung für die Papierdicke und beeinflusst den Rollendurchmesser         | $80\text{ g/m}^2$                       |
| **Gesamte Bannerlänge**         | $L_{\text{total}}$   | $L_{\text{total}} = (14 \times B_{\text{month}}) + 2 \times (\text{Puffer} + \text{Wickelzugabe})$                                 | $226{,}00\text{ cm}$                    |

> [!TIP]
> **Zwei Monatslayouts:** Im klassischen Layout steht jeder Tag in einer Zeile. Alternativ verteilen sich die Tage **1–15 links** und **16–31 rechts**. Beide verwenden dieselbe Monatsbreite von 14 cm und dasselbe A3-Sichtfenster. **A3 bezeichnet nicht das Rollenformat:** Die vollständige 14-Monats-Rolle misst weiterhin standardmäßig **2260 × 297 mm**. Vollständige Altvorlagen ohne `headerHeightMm` behalten die frühere Aufteilung (Höhe / 32 bzw. / 17); explizit gespeicherte Maße werden nicht überschrieben.

---

## 🚀 Features der Webanwendung (`index.html`)

* **Light und Dark Mode:** Die Oberfläche folgt zunächst der Systemeinstellung. Der Sonne/Mond-Schalter speichert eine manuelle Auswahl im Browser; Kalenderfarben, Vorschau und CAD-Zeichnung bleiben davon unabhängig.
* **Zwei interaktive Ansichts-Modi:**
  * 🖼️ **3-Monats-Schreibplatte (Fokus-Ansicht):** Zeigt exakt die 3 Monate, wie sie auf der echten Holzplatte liegen. Mit den Buttons `[Zurück]` / `[Vor]` oder den **Pfeiltasten (`←` / `→`)** rollt man nahtlos Monat für Monat durch das Jahr.
  * 📜 **Ganze Druckrolle (14 Monate):** Zeigt das gesamte $2{,}26\text{ m}$ Banner für die Druckkontrolle mit Klick-zu-Monat-Navigation und echtem „Fit All“-Zoom.
* **Kalender- und CAD-Arbeitsmodus:** Der Modus-Umschalter wechselt zwischen Kalender-Editor und 2D-CAD-Konstruktion. Sichtfenster und Papierbahnlänge werden zentral vom Kalender in Millimeter übergeben; Presets können diese Synchronisierung nach Bestätigung vorübergehend überschreiben. Im CAD vergrößern einstellbare Zuschläge die Rückwand gegenüber dem Sichtfenster (Standard: 4 mm breiter und 2 mm höher); das Papiermaß bleibt unverändert. Das CAD-Modul zeigt eine dynamische Stückliste und unterstützt A4-Querformat-SVG- sowie Vektor-PDF-Export. Direktlinks können den Startmodus (`?mode=cad` oder `?mode=calendar`) und im Kalender den Einstellungs-Tab (`?mode=calendar&tab=geometry`, `layout`, `style`, `holidays` oder `presets`) festlegen; sie lassen sich mit einem `?config=`-Link kombinieren. Beim Wechsel von Modus oder Tab wird der aktuelle Zustand mit `history.replaceState` in der URL aktualisiert, wobei andere Parameter und das Fragment erhalten bleiben; der Tab bleibt auch beim Wechsel zu CAD gespeichert.
* **Interaktive HTML5 Canvas Live-Vorschau:**
  * Reagiert in Echtzeit auf jede Parameteränderung.
  * Stufenloser Zoom von 20 % bis 300 % und 100%-Reset.
  * Wahlweise eine oder zwei Tageslisten pro Monat; im zweispaltigen Layout bleiben Sichtfenster und Baugröße unverändert.
  * Optionaler Trennstreifen zwischen Monaten, für beide Tageslistenlayouts getrennt einstellbar: 0,1–20 mm breit, mit frei wählbarer Farbe und Deckkraft, wahlweise bis in die Monatskopfzeile. Der Streifen verkleinert die Tagesfelder, nicht aber Sichtfenster oder Rollenlänge; er erscheint auch in PDF, SVG und PNG.
* **Erscheinungsbild:**
  * **Darstellung** und **Farben** sind getrennte, tastaturbedienbare Auswahlen: Die Darstellung legt Struktur und Zeichenformen fest; Farben setzen Palette und Schrift. Beide Auswahlen sind unabhängig kombinierbar.
  * Wochenend-, Feiertags-, Ferien- und eigene Terminfarben sind nach Aufgabe gruppiert. Eine Änderung der Kategorie-Farbe aktualisiert alle vorhandenen Einträge dieser Kategorie; einzelne Terminfarben lassen sich in der Terminverwaltung weiterhin bearbeiten.
  * Wählbare, in der PDF eingebettete Schriftarten (*Lato*, *PT Serif*, *Cousine*) und skalierbare Schriftgrößen für Kopf- und Tageszeilen.
  * Eigene TTF-Schriften können lokal geladen werden. Die gewählte Schrift erscheint in der Vorschau und wird in die Plotter-PDF eingebettet.
  * Einstellbare Linienstärken für Gitter und Umrandungen in Millimetern.
  * Farbwähler mit direkt bearbeitbarem Hexwert: deckende Farben verwenden `#RRGGBB`, transparente Farben `#RRGGBBAA`. Ein separater Transparenzregler wird nicht angezeigt; Transparenz bleibt über den achtstelligen Hexwert bearbeitbar und wird in Vorschau und Export berücksichtigt. Tages- und Ereignisfarben beginnen mit 11 % Deckkraft. Die PDF mischt transparente Farben für den Druck mit der Papierfarbe.
  * Neun Kalenderdarstellungen: **Klassisch**, **Mid-Century**, **Bauhaus**, **Gantt**, **Zen**, **Kursbuch**, **Wochenagenda**, **Notizatelier** und **Fokus-Checkliste**. Die Wochenagenda klammert Wochenabschnitte ohne zusätzliche Leerzeilen; das Notizatelier reserviert eine durchgehende Monats-Notizspalte; die Fokus-Checkliste bietet leere Abhakfelder und Schreiblinien, keine interaktive Aufgabenverwaltung.
  * Die drei neuen Modi benötigen eine einspaltige Liste ohne Zusatzspalten; Gantt mit separater Kopfzone verwendet ebenfalls eine Tagesliste. Nicht kombinierbare Auswahlen werden erklärt und deaktiviert, nicht still umgeschaltet. Klassisch unterstützt zusätzlich vier echte Personenspalten, Gantt unter anderem zwei oder vier gleichwertige Planungsspuren mit eigenen Überschriften.
  * Neue Defaults und alle gelieferten Vorlagen verwenden gemeinsame Millimeter-Zeichenbefehle in Canvas, PNG, PDF und SVG: Datum/Wochentag mindestens 12 pt, Termin-/KW-/Spurtexte mindestens 10 pt, Monatsnamen mindestens 16 pt. Lange Zusatztexte werden anhand eingebetteter TTF-Glyphenmaße gekürzt, nicht kleiner skaliert. Bei überlagerten Terminen zeigt ein Anzahlpräfix wie `[2]` weitere Einträge an. Individuelle Skalierungswerte bleiben innerhalb dieser Druckgrenzen bearbeitbar.
  * Darstellung und Farben sind unabhängig kombinierbar. Die Farbwelten setzen eine bearbeitbare Farbpalette und Schriftfamilie für alle Darstellungen und Exporte. Nur vollständige Altlayouts ohne separate Kopfzone behalten ohne gewählte Farbwelt ihre stilabhängigen Schrift-Defaults. Termine erscheinen als Text, Kalenderwochen und Mondphasen gemäß den zugehörigen Schaltern und dem verfügbaren Platz. Schnittmarken und Monatstrennstreifen bleiben optional.
  * Kalenderwochen lassen sich in der Tagesliste links oder rechts anzeigen; „Bisherige Darstellung“ erhält die jeweilige Standardposition. Die Wochenagenda behält ihre Wochenklammer. Im klassischen Design rücken Termintexte bei ausgeschalteten Mondphasen nach links; bei eingeschalteten Mondphasen bleibt der Platz unabhängig vom jeweiligen Tag reserviert. Bei wenig Platz werden Beschriftungen gekürzt.
  * Im klassischen Design lässt sich der Inhalt der Tageszellen gemeinsam oben, mittig oder unten ausrichten. Der einstellbare Innenabstand gilt horizontal und vertikal; bei wenig Platz wird er begrenzt. In einzeiligen Tageszellen stehen Termintexte bei ausgeschalteten Mondphasen mindestens 2 mm hinter dem vorangehenden Datum oder der KW. Bei mehreren Personen bleibt die bestehende Anordnung erhalten und wird als Block verschoben.
  * Zen nutzt den vorhandenen Monatskopf als Weißraum statt eines zusätzlichen 30-mm-Abstands. Gantt zeichnet die konfigurierten Planungsspuren (`subColumns`) gleich breit; Datum, KW und Termintext stehen links davon. Kursbuch zählt die Tage jedes Kalenderjahres einschließlich des 366. Tages im Schaltjahr; die Übergangsmonate verwenden ihr eigenes Jahr.
* **Deutsche Feiertage & Schulferien (nach Bundesland):**
  * Automatische Berechnung aller gesetzlichen Feiertage über die Gaußsche Osterformel für alle 16 Bundesländer (**Standard: Nordrhein-Westfalen / NRW**).
  * Berücksichtigt auch die Feiertage der Übergangsmonate (Dezember des Vorjahres und Januar des Folgejahres).
  * Vordefinierte Schulferien werden erst nach Aktivierung erzeugt. Eigene und importierte Termine bleiben beim Neuberechnen erhalten.
  * Individuelle Zeiträume (Urlaube, Geburtstage, Meilensteine) frei hinzufügbar und editierbar.
* **Vorlagen und Teilen:**
  * **15 integrierte Vorlagen:** fünf überarbeitete Bestandsvorlagen, fünf neue klassische Varianten, Gantt Duo und Team sowie Wochenagenda, Notizatelier und Fokus-Checkliste. Sie stehen getrennt von lokalen Vorlagen zur Verfügung und können nach dem Laden als eigene Variante gespeichert werden. Papier, Kopf, Leerfelder und Puffer sind weiß, die Schrift ist Lato; Hervorhebungen haben höchstens 12 % Akzentdeckkraft und kontrastreiche Texte.
  * **Vorlagenkatalog als PDF:** Die erste Inhaltsseite zeigt eine frontale Produktillustration mit Holzleisten, Papierrollen und dem App-Standarddesign. Sie und die Sichtfensterseite je integrierter Vorlage zeigen das gewählte Jahr und den gewählten Dreimonatsausschnitt ohne Termine, Feiertage oder Ferien. Das Inhaltsverzeichnis wird bei Bedarf auf weiteren Seiten fortgesetzt. Die Infobox überlagert die Vorschau und zeigt wichtige Vorlagenparameter; der Katalog ist kein druckfertiger Kalender. QR-Code und anklickbarer Link öffnen online dieselbe Vorlage und denselben Ausschnitt; dabei erzeugt die Anwendung regionale Feiertage und gegebenenfalls Ferien. Die QR-Codes entstehen lokal, aber die Links benötigen Internet und enthalten unverschlüsselte Einstellungen einschließlich Kalendername, keine persönlichen Termine.
  * Vorlagen werden unter dem Kalendernamen lokal im Browser (`localStorage`) gespeichert. Ältere Vorlagen erhalten nur für fehlende Maße 29,7 × 42 cm; vorhandene Maße, Feldnamen und eigene Termine bleiben erhalten. Ferien sind bei der Altvorlagen-Normalisierung deaktiviert.
  * Teilbare Links öffnen die Gestaltungseinstellungen für das aktuelle oder das folgende Jahr. Individuelle und importierte Termine werden nicht übertragen; Feiertage und, falls aktiviert, Ferien werden für das gewählte Jahr und die Region neu berechnet. Eigene Schriftdateien müssen erneut geladen werden.
  * Der optionale QR-Code erscheint in der Druckrollen-Vorschau und im Kalenderexport. Seine Größe einschließlich weißem Rand ist zwischen 30 und 100 mm einstellbar (Standard: 50 mm), der Abstand zum letzten Monat beträgt standardmäßig 40 mm. Rechts vom QR-Code bleibt der Nachlauf weiß. Bei Platzmangel oder zu kleinen QR-Modulen für den Druck wird ein Hinweis angezeigt; ein Probedruck und Scan sind empfehlenswert.

### Datenmodell für Darstellung, Farbwelten und Teilen

**Offline-Betrieb:** Alle bisher per CDN geladenen UI-/Exportressourcen liegen lokal bei (jsPDF 2.5.1, svg2pdf 2.9.0, Blossom 2.5.1, Font Awesome, UI-Schriften samt Lizenzen). Die vorhandenen UI-Utilities stehen als statisches CSS bereit; es gibt keinen Tailwind-Laufzeitcompiler, Buildschritt oder Serverbedarf. Neue UI-Klassen benötigen entsprechende lokale CSS-Regeln. Die Anwendung benötigt zur Benutzung kein `npm install`; `jspdf` bleibt ausschließlich eine Entwicklungsabhängigkeit für Tests und Druckproben.

**Druckabnahme:** `npm run print:proof` erzeugt in `druckprobe/` die Datei `a3-druckprobe.pdf` mit sieben A3-Querformat-Seiten (Bestandslayouts, Gantt Duo/Vier-Spur und alle neuen Modi), dieselben Seiten als SVG und 140 × 80-mm-Ausschnitte. Enthalten sind September–November 2028 mit langem, überlagertem Termintext. Mit **100 % / tatsächliche Größe**, ohne „An Seite anpassen“, drucken. Der 100-%-Browserzoom allein garantiert keinen physischen Bildschirmmaßstab. Automatisierte Tests prüfen Glyphengrenzen, mittige Monatsnamen mit gleichen Abständen zur Kopfzone, Mindestschriftgrößen und echte PDF-Seitenmaße; die Papierprüfung am Drucker bleibt eine zusätzliche manuelle Nutzerabnahme. Die erzeugten Dateien sind nicht Teil des Quellkatalogs und werden von Git ignoriert.

Die Anwendung hält die Kalenderoptionen in einem zentralen Zustandsobjekt. `designStyle` wählt die Zeichenstruktur (`classic`, `midcentury`, `bauhaus`, `gantt`, `zen`, `kursbuch`, `wochenagenda`, `notizatelier` oder `fokus`); `themeKey` wählt optional eine Farbwelt. Die sieben mitgelieferten Farbwelten setzen weißes Papier, weiße Monatsköpfe, die eingebettete Lato und Wochenendakzente mit höchstens 12 % Deckkraft. Palette und Schriftfamilie bleiben anschließend bearbeitbar. Darstellung und Farbwelt sind voneinander unabhängig. Nur Altlayouts ohne separate Kopfzone verwenden weiterhin ihre bisherigen stilabhängigen Schrift-Defaults.

**Integrierte Vorlagen:** JSON-Dateien in `presets/` enthalten jeweils ein Objekt mit Vorlagennamen als Schlüsseln und Zustandsobjekten als Werten, wie im folgenden Beispiel. Nach dem Hinzufügen oder Ändern von Dateien `npm run presets:generate` ausführen und den erzeugten Katalog `js/builtInPresets.js` mit veröffentlichen. Der Katalog funktioniert auch beim direkten Öffnen per `file://`; neue Dateien werden erst durch erneute Generierung aufgenommen. Die Prüfung verlangt `_calendarPresetVersion: 1` und gültige vollständige Kalender-Einstellungen einschließlich Land, Region und beider Monatstrennstreifen. Optionale Ansichtsfelder und Termine werden ebenfalls geprüft; `holidays` darf fehlen, damit Feiertage beim Laden neu berechnet werden. Ungültige Dateien und Einträge werden mit Dateiname, Vorlagenname und betroffenen Feldern gemeldet und übersprungen; gültige Einträge bleiben im Katalog. Bei doppelten Namen gewinnt der erste gültige Eintrag in alphabetischer Dateireihenfolge, der spätere wird gemeldet. Bei Fehlern liefert der Befehl Exit-Code 1, schreibt aber trotzdem den Katalog der gültigen Einträge.

**Lokale Vorlagen** sind davon getrennt: Unter `cronoscroll_v2_presets` liegt in `localStorage` ein JSON-Objekt, dessen Schlüssel die Vorlagennamen und dessen Werte gespeicherte Zustandsobjekte einschließlich der Version `_calendarPresetVersion: 1` sind. Beim Speichern wird der Vorlagenname auch als Kalendername übernommen. Die Einträge sind an den lokalen Browser und dessen Speicher gebunden; es gibt keine Importfunktion in der Oberfläche. Ein extern erstellter JSON-Eintrag muss daher manuell mit den vorhandenen Einträgen in `localStorage` zusammengeführt werden. Ältere Einträge ohne aktuelle Vorlagenversion erhalten A3-Ersatzmaße nur für fehlende Werte; Ferien werden deaktiviert und Ferien-Einträge entfernt, andere Termine bleiben erhalten. Fehlendes `headerHeightMm` bleibt über `?? null` beim Altverhalten; die drei neuen Modi verwenden ohne Feld eine 22-mm-Kopfzone. Eine eigene Schriftdatei muss nach dem Laden erneut ausgewählt werden.

Für eine neue lokale Vorlage sollte der Wert ein vollständiges Zustandsobjekt verwenden. Der folgende JSON-Schnappschuss enthält alle aktuell gespeicherten Zustandsfelder und die Standardwerte aus der Anwendung; `holidays: []` bedeutet hier absichtlich, dass keine Termine gespeichert sind:

```json
{
  "Frühlingsplan 2027": {
    "_calendarPresetVersion": 1,
    "year": 2027,
    "hVisible": 29.7,
    "bVisible": 42,
    "headerHeightMm": 22,
    "backpanelOffsetHeightMm": 2,
    "backpanelOffsetWidthMm": 4,
    "pufferLeft": 15,
    "pufferRight": 15,
    "pufferLeftContent": "blank",
    "pufferRightContent": "blank",
    "bannerCustomTitle": "Frühlingsplan 2027",
    "qrEnabled": true,
    "qrGapMm": 40,
    "qrSizeMm": 50,
    "showVacations": false,
    "monthLayout": "single",
    "designStyle": "classic",
    "themeKey": null,
    "monthSeparators": {
      "single": {
        "enabled": false,
        "widthMm": 0.5,
        "colorMode": "custom",
        "color": "#cbd5e1",
        "header": false
      },
      "double": {
        "enabled": false,
        "widthMm": 0.5,
        "colorMode": "custom",
        "color": "#cbd5e1",
        "header": false
      }
    },
    "subColumns": 1,
    "guideLinesCount": 0,
    "guideLinesStyle": "dashed",
    "showKW": true,
    "showMoon": true,
    "showCropMarks": false,
    "headerStyle": "uppercase",
    "headerAlign": "center",
    "monthHeaderTextColor": "#0f172a",
    "monthHeaderTextSize": 1,
    "calendarWeekTextColor": "#64748b",
    "calendarWeekTextSize": 1,
    "moonOpacity": 0.89,
    "fontFamily": "sans",
    "fontHeaderScale": 1,
    "fontDayScale": 1,
    "lineGrid": 0.2,
    "lineBorder": 0.6,
    "paperColor": "#ffffff",
    "colorHeaderBg": "#f1f5f9",
    "colorHeaderText": "#0f172a",
    "colorGrid": "#cbd5e1",
    "colorText": "#0f172a",
    "colorSaturdayBg": "#64748b1c",
    "colorSaturdayText": "#0f172a",
    "colorSundayBg": "#e11d481c",
    "colorSundayText": "#e11d48",
    "colorWeekendBg": "#f1f5f9",
    "colorWeekendText": "#e11d48",
    "categoryColors": {
      "public": "#d977061c",
      "vacation": "#0284c71c",
      "custom": "#16a34a1c"
    },
    "country": "DE",
    "bundesland": "NW",
    "holidays": [],
    "holidayFilter": "all",
    "holidaySearchQuery": "",
    "viewMode": "plate",
    "currentMonthIndex": 1,
    "zoom": 1,
    "isDraggingViewport": false,
    "dragStartX": 0,
    "isPanning": false,
    "panStartX": 0,
    "panStartY": 0,
    "scrollStartX": 0,
    "scrollStartY": 0
  }
}
```

Wichtige Regeln für diesen Snapshot:

* `year`, Titel, Maße, Gestaltung, Farben, Land und Region sollten zusammenpassen. Für Geometrie, Aufbau, Farben und Darstellungen gelten die oben dokumentierten Feldtypen und Wertebereiche; zusätzlich sind `holidayFilter` (`all`, `public`, `vacation` oder `custom`) und `viewMode` (`plate` oder `banner`) zulässige Werte.
* `monthSeparators` braucht beide Einträge (`single` und `double`) mit jeweils `enabled`, `widthMm`, `colorMode`, `color` und `header`. Fehlende Trennstreifenwerte werden beim Laden zwar mit Standardwerten ergänzt, ein vollständig erzeugter Snapshot sollte sie dennoch enthalten.
* Die Vorlagen-Ladefunktion validiert das Objekt nicht vollständig. Insbesondere gelten die strengen Share-Link-Validierungen nicht automatisch für lokale Vorlagen; Werte daher genau im dokumentierten Format halten. `_calendarPresetVersion: 1` muss gesetzt sein, sonst behandelt der Loader den Eintrag als ältere Vorlage und migriert ihn.
* `holidays` ist eine vollständige Terminliste des Schnappschusses. Ist es ein Array – auch ein leeres –, wird es beim Laden nicht automatisch durch Feiertage ersetzt; bei `showVacations: false` werden lediglich Ferien-Einträge herausgefiltert. Soll die Anwendung Feiertage und gegebenenfalls Ferien beim Laden passend zu Jahr und Region neu erzeugen, die Eigenschaft `holidays` ganz weglassen. Eigene Termine werden dann nicht mitgespeichert. Sollen eigene Termine zusammen mit Feiertagen oder Ferien enthalten sein, muss `holidays` stattdessen die vollständige gewünschte Liste enthalten; diese wird als Snapshot geladen und nicht neu berechnet.
* Ein Terminobjekt hat die Form `{"id":"termin_fruehling_1","title":"Frühlingsbeginn","start":"2027-03-20","end":"2027-03-20","color":"#16a34a","type":"custom"}`. `id` sollte innerhalb der Liste eindeutig sein; `start` und `end` sind gültige Kalenderdaten im Format `YYYY-MM-DD`, `end` darf nicht vor `start` liegen, und bei eintägigen Terminen sind beide gleich. `type` ist für eigene oder importierte Termine `custom`; automatisch berechnete Kategorien heißen `public` und `vacation`. Farben verwenden `#RRGGBB` oder `#RRGGBBAA`.
* Zum lokalen Anwenden den Vorlagenwert unter dem gewünschten Namen in das existierende JSON-Objekt `cronoscroll_v2_presets` einfügen und dieses Objekt wieder als JSON in `localStorage` speichern. Bestehende Einträge dabei zusammenführen, nicht überschreiben. Das Objekt ist nur für dieselbe Browser-Origin und denselben Browser verfügbar.

Wenn das erzeugte JSON-Objekt beispielsweise in `generatedPresets` liegt, kann es in der Browser-Konsole der geöffneten CronoScroll-Seite mit den vorhandenen Einträgen zusammengeführt werden:

```js
const savedPresets = JSON.parse(localStorage.getItem('cronoscroll_v2_presets') || '{}');
const mergedPresets = { ...savedPresets, ...generatedPresets };
localStorage.setItem('cronoscroll_v2_presets', JSON.stringify(mergedPresets));
```

Danach die Seite neu laden und die Vorlage im Tab „Vorlagen & Teilen“ laden. Ein Eintrag mit einem bereits vorhandenen Namen wird durch das Zusammenführen ersetzt.

**Teilbare Links** sind dagegen ein begrenzter Snapshot ausgewählter Einstellungen. Die URL enthält `?config=` mit einem UTF-8-JSON-Payload, der als Base64url (ohne `=`-Padding) kodiert ist. Die Nutzlast hat das Schema `[1, werte, land, region, monatstrennstreifen]`: `1` ist die Payload-Version; `werte` ist ein geordnetes Feld-Array in der unten aufgeführten Reihenfolge; `land` und `region` sind Länder- und Regionscode; `monatstrennstreifen` enthält die Einstellungen für Ein- und Zweimonatslayout. Diese Liste beschreibt zugleich die Reihenfolge im Array:

* **Kalender und Geometrie:** `year` (ganzzahlig 1900–2100), `hVisible` (10–150 cm), `bVisible` (15–200 cm), `pufferLeft` und `pufferRight` (je 0–100 cm).
* **Aufbau und Anzeigen:** `pufferLeftContent` (`blank`, `title`, `year_overview` oder `notes`), `pufferRightContent` (`blank` oder `notes`), `bannerCustomTitle` (Text bis 500 Zeichen), `monthLayout` (`single` oder `double`), `subColumns` (1–4), `guideLinesCount` (0–3), `guideLinesStyle` (`dashed`, `dotted` oder `solid`), `showKW`, `showMoon` und `showCropMarks` (jeweils boolesch).
* **Typografie und Linien:** `headerStyle` (`uppercase`, `titlecase` oder `numbered`), `headerAlign` (`center` oder `left`), `fontFamily` (`sans`, `serif`, `mono`, `architect` oder `custom`), `fontHeaderScale` und `fontDayScale` (je 0,5–3), `lineGrid` (0,05–2 mm) und `lineBorder` (0,1–5 mm).
* **Farben:** `paperColor`, `colorHeaderBg`, `colorHeaderText`, `colorGrid`, `colorText`, `colorSaturdayBg`, `colorSaturdayText`, `colorSundayBg`, `colorSundayText`, `colorWeekendBg` und `colorWeekendText`. Farbwerte müssen `#RRGGBB` oder `#RRGGBBAA` sein.
* **Darstellung und Farbwelt:** `designStyle` (`classic`, `midcentury`, `bauhaus`, `gantt`, `zen`, `kursbuch`, `wochenagenda`, `notizatelier` oder `fokus`), `themeKey` (gültiger Farbwelt-Schlüssel, `null` oder leerer Text) und `categoryColors` mit den erforderlichen Einträgen `public`, `vacation` und `custom`. Die Farbwelt-Schlüssel sind `wood`, `minimal`, `architect`, `sage`, `modern`, `coastal` und `warm`; auch die Kategorie-Farbwerte müssen `#RRGGBB` oder `#RRGGBBAA` sein.
* **CAD und QR:** `backpanelOffsetHeightMm` und `backpanelOffsetWidthMm` (je −100 bis 100 mm), `qrEnabled` (boolesch), `qrGapMm` (0–100 mm) und `showVacations` (boolesch).
* **Kopf- und Kalenderwochenanzeige:** `monthHeaderTextColor`, `monthHeaderTextSize` (0,5–3), `calendarWeekTextColor`, `calendarWeekTextSize` (0,5–3), `calendarWeekPosition` (`auto`, `left`, `right`), `dayContentAlignment` (`top`, `center`, `bottom`), `dayCellPaddingMm` (0–10 mm) und `moonOpacity` (0–1). Ältere Vorlagen und Links verwenden `auto` für die KW, `center` für den Tagesinhalt und 2 mm Innenabstand.
* **Angehängte Felder:** `paperGrammage` (60–250, Fallback 80), `windingAllowanceLeftMm` und `windingAllowanceRightMm` (0–200, Fallback 0), `cropMarkStyle` (`none`, `corners`, `lines`, Fallback aus `showCropMarks`), `headerHeightMm` (10–40 mm oder `null`), `calendarWeekPosition`, `dayContentAlignment`, `dayCellPaddingMm` und zuletzt `qrSizeMm` (30–100 mm, Fallback 50). Bestehende Array-Positionen und Payload-Version bleiben unverändert. Inkompatible neue Layoutkombinationen werden mit Meldung verworfen, ohne den bisherigen Zustand teilweise zu überschreiben.

Dieses Beispiel erzeugt aus dem oben gezeigten Vorlagenobjekt einen aktuellen Jahreslink. `preset` ist dabei der Wert unter dem gewünschten Vorlagennamen, nicht das äußere Objekt mit dem Vorlagennamen als Schlüssel. Die Feldnamen müssen in genau dieser Reihenfolge in `werte` stehen:

```js
const shareFieldOrder = [
  'year', 'hVisible', 'bVisible', 'pufferLeft', 'pufferRight',
  'pufferLeftContent', 'pufferRightContent', 'bannerCustomTitle', 'monthLayout',
  'subColumns', 'guideLinesCount', 'guideLinesStyle', 'showKW', 'showMoon',
  'showCropMarks', 'headerStyle', 'headerAlign', 'fontFamily', 'fontHeaderScale',
  'fontDayScale', 'lineGrid', 'lineBorder', 'paperColor', 'colorHeaderBg',
  'colorHeaderText', 'colorGrid', 'colorText', 'colorSaturdayBg',
  'colorSaturdayText', 'colorSundayBg', 'colorSundayText', 'colorWeekendBg',
  'colorWeekendText', 'designStyle', 'themeKey', 'categoryColors',
  'backpanelOffsetHeightMm', 'backpanelOffsetWidthMm', 'qrEnabled', 'qrGapMm',
  'showVacations', 'monthHeaderTextColor', 'monthHeaderTextSize',
  'calendarWeekTextColor', 'calendarWeekTextSize', 'moonOpacity',
  'paperGrammage', 'windingAllowanceLeftMm', 'windingAllowanceRightMm',
  'cropMarkStyle', 'headerHeightMm', 'calendarWeekPosition',
  'dayContentAlignment', 'dayCellPaddingMm', 'qrSizeMm'
];
const separators = ['single', 'double'].map(layout => {
  const item = preset.monthSeparators[layout];
  return [item.enabled, item.widthMm, item.colorMode, item.color, item.header];
});
const payload = [
  1,
  shareFieldOrder.map(name => preset[name] ?? ({
    paperGrammage: 80, windingAllowanceLeftMm: 0, windingAllowanceRightMm: 0,
    cropMarkStyle: preset.showCropMarks ? 'corners' : 'none', headerHeightMm: null,
    calendarWeekPosition: 'auto', dayContentAlignment: 'center', dayCellPaddingMm: 2,
    qrSizeMm: 50
  })[name]),
  preset.country,
  preset.bundesland,
  separators
];
const bytes = new TextEncoder().encode(JSON.stringify(payload));
let binary = '';
bytes.forEach(byte => { binary += String.fromCharCode(byte); });
const encoded = btoa(binary)
  .replace(/\+/g, '-')
  .replace(/\//g, '_')
  .replace(/=+$/, '');
const url = `https://koljal.github.io/ChronoScroll/?config=${encoded}`;
console.log(url);
```

`land`/`region` sind ein geprüftes Paar: Deutschland (`DE`: `NW`, `BW`, `BY`, `BE`, `BB`, `HB`, `HH`, `HE`, `MV`, `NI`, `RP`, `SL`, `SN`, `ST`, `SH`, `TH`), Österreich (`AT`: `W`, `B`, `K`, `NOE`, `OOE`, `S`, `ST`, `T`, `V`) oder Schweiz (`CH`: `ZH`, `BE`, `LU`, `BS`, `BL`, `SG`, `GR`, `AG`, `GE`). Die Monatstrennstreifen enthalten je einen Eintrag für `single` und `double`; jeder Eintrag ist ein Array in der Reihenfolge `[enabled, widthMm, colorMode, color, header]`. `enabled` und `header` sind boolesch, `widthMm` liegt zwischen 0,1 und 20 mm, `colorMode` ist `custom` oder `paper` und `color` folgt demselben Hex-Farbformat.

Beim Erstellen eines Links werden die Felder und Wertebereiche geprüft; ein Kalenderjahr für einen Folgejahres-Link muss daher spätestens 2099 sein. Der Folgejahres-Link erhöht `year` um eins und ersetzt im individuellen Titel erkannte Vorkommen des bisherigen Jahres. Die kodierte Konfiguration darf höchstens 8192 Zeichen lang sein. Beim Öffnen werden nur genau ein `config`-Parameter und die unterstützte Payload-Version 1 verarbeitet. Fehlerhafte Payloads, doppelte Parameter und nicht unterstützte Versionen werden ignoriert; ungültige Einzelwerte oder Regionen werden nicht übernommen, während andere gültige Werte wiederhergestellt werden können. Ältere kürzere Feld-Arrays erhalten für fehlende Darstellungs- und Farbweltfelder die klassischen beziehungsweise keine Farbwelt-Defaults.

Nicht im Link enthalten sind insbesondere individuelle, importierte und gespeicherte Terminlisten, Such- und Filterzustände, Zoom und Ansichtsposition sowie hochgeladene Schriftdateien. Beim Öffnen werden Feiertage für das gewählte Jahr und die Region neu berechnet; Ferien werden entsprechend `showVacations` erzeugt. Die Base64url-Kodierung ist keine Verschlüsselung: Die übertragenen Einstellungen stehen im Link und können darin gelesen werden.

* **RGB-Plotter-PDF für Endlosplotter:**
  * Generiert über **jsPDF** eine millimetergenaue Vektor-PDF mit dem Kalendernamen als Dateinamen, exakt einer Seite, eingebetteten TrueType-Schnitten (normal, fett, kursiv), deutschen Monatsnamen (`Januar` bis `Dezember`), deutschen Tageskürzeln (`Mo` bis `So`) und Randbeschriftungen.
  * Im rechten Montagepuffer steht ein vektorieller QR-Code mit demselben Folgejahres-Link wie im Tab „Vorlagen & Teilen“. Die Rollenmaße ändern sich nicht; bei zu schmalem Puffer, unvollständigem Inhalt, nicht verfügbarem Schriftschnitt oder nicht platzierbarem Titel meldet der Export einen Fehler statt eine unvollständige Datei zu speichern.
  * Die Datei enthält sachliche Basis-Metadaten und bleibt ein RGB-Plotterexport ohne PDF/X-, ICC-, CMYK- oder Sonderfarbenzusage. Die Drucksoftware beziehungsweise der Druckdienstleister führt die Ausgabe-Farbkonvertierung aus.
* **Druckflächen-Schätzung und Spartipps:** Die Statusleiste zeigt für die gesamte 14-Monats-Rolle den geschätzten mittleren Schwarzauftrag (K) und den summierten Farbauftrag (C+M+Y). Im Tab „Erscheinung“ lassen sich passende Änderungsvorschläge vergleichen und einzeln anwenden, zum Beispiel Papier- oder Wochenendhintergründe auf Weiß/Papierfarbe setzen oder Terminfarben entsättigen. Die Werte werden aus einer verkleinerten RGB-Renderung abgeleitet, nicht aus einer druckerspezifischen CMYK-Separation; sie sind daher weder eine Verbrauchs- noch eine Preiszusage. Der summierte Farbwert kann bis zu 300 % betragen.

---

## 🛠️ Empfehlungen für den Eigenbau

1. **Horizontale Holzleisten (oben & unten):**
   * Querschnitt z. B. $20 \times 40\text{ mm}$ oder $25 \times 50\text{ mm}$ (z. B. Eiche, Buche oder Nussbaum).
   * Erhalten an beiden Enden Sacklöcher bzw. Bohrungen (oder kleine Kugellager/Messingbuchsen) zur Aufnahme der Stabenden.
2. **Vertikale Rundstäbe:**
   * Rundstäbe (Durchmesser $20\text{ bis }25\text{ mm}$). An den Enden ggf. abgedreht oder mit Holzdübeln als Drehachse versehen. Ein oberer Drehknauf oder Rändelrad erleichtert das Weitertransportieren.
3. **Rückwand / Schreibplatte:**
   * Eine $4\text{ bis }6\text{ mm}$ starke Platte (z. B. HDF, Multiplex oder Acrylglas), die oben und unten fest in einer Nut sitzt oder von hinten an die Querleisten verschraubt ist.
   * Die seitlichen Kanten sollten leicht gerundet geschliffen werden, damit das Papier beim Transport nicht kratzt.
4. **Papiersorte:**
   * **$90\text{ bis }120\text{ g/m²}$ gestrichenes CAD-/Plotterpapier (matt)**:
   * Schlägt beim Beschreiben nicht durch.
   * Bleibt auch aufgerollt flexibel und baut nicht zu dick auf den Walzen auf.

---
 
## 💻 Verwendung

Keine Installation und kein Node.js erforderlich. Du kannst die Anwendung lokal durch Öffnen von [index.html](./index.html) in einem modernen Webbrowser (Chrome, Firefox, Safari, Edge) verwenden oder sie über GitHub Pages aufrufen.

Die Versionsangabe in der unteren Statusleiste wird in `index.html` manuell gepflegt; Git-Commits erhöhen sie nicht automatisch. Bei einer Versionsänderung auch den Titel und die Überschrift in `index.html` entsprechend anpassen.

Maße deiner Schreibplatte eintragen, Design anpassen und auf **„Plotter-PDF exportieren“** klicken. Die fertige PDF-Datei kannst du an einen Rollenplotter oder Druckdienstleister senden.

Für die Konstruktion den Modus **„CAD-Konstruktion“** wählen. Die Kalendermaße bleiben dort standardmäßig synchronisiert und schreibgeschützt; nach einer bestätigten Preset-Übernahme lassen sie sich über **„Mit Kalender verknüpfen“** wieder synchronisieren. CAD-SVG und -PDF sind im A4-Querformat angelegt. Auch beim direkten Öffnen per `file://` ist kein lokaler Webserver erforderlich.

Die Stückliste steht im Zeichenblatt und wird mit SVG und PDF exportiert. Unter **DIN-Schriftfeld** lässt sich die Anzahl der Kalender von 1 bis 99 einstellen; alle Stückzahlen werden entsprechend vervielfacht. Die Kollisionsprüfung erscheint an der Zeichnung: Warnungen lassen sich ausblenden, bei Fehlern führt „Parameter korrigieren“ zum betroffenen Eingabefeld. Nach Änderungen werden aktive Meldungen erneut angezeigt; ein Export ist auch bei Fehlern möglich.

Für eine eigene Schrift im Bereich **Erscheinung → Typografie** eine TTF-Datei auswählen. Sie wird nur im Browser verarbeitet und nicht hochgeladen; eine einzelne TTF-Datei wird für normale, fette und kursive Textstellen verwendet. Eigene Schriften müssen nach einem Neuladen erneut ausgewählt werden. Die mitgelieferten Schriften Lato, PT Serif und Cousine stehen unter der SIL Open Font License 1.1; die Lizenztexte liegen in [`fonts/`](./fonts/).

Der QR-Code wird lokal mit [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) ([MIT-Lizenz](./js/qrcode.LICENSE.txt), Copyright Kazuhiko Arase) erzeugt; die Konfiguration wird nicht an einen QR-Dienst gesendet. Der Folgejahres-Link öffnet die öffentliche Anwendung und überträgt keine individuellen oder importierten Termine. Ein zum Kalenderjahr passender Jahresbestandteil im individuellen Titel wird auf das Folgejahr gesetzt. Die Jahresauswahl reicht bis 2100; für 2100 ist deshalb kein Folgejahres-Link verfügbar.

Die eingebetteten PT-Serif-Dateien stammen aus der Google-Fonts-Auslieferung (Version 19: [normal](https://fonts.gstatic.com/s/ptserif/v19/EJRVQgYoZZY2vCFuvDFR.ttf), [fett](https://fonts.gstatic.com/s/ptserif/v19/EJRSQgYoZZY2vCFuvAnt65qV.ttf), [kursiv](https://fonts.gstatic.com/s/ptserif/v19/EJRTQgYoZZY2vCFuvAFTzro.ttf)). Sie enthalten GPOS-Kerning ohne die zu große ältere `kern`-Tabelle. Bei eigenen TTF-Dateien weist CronoScroll auf erkennbar übergroße Kerning-Untertabellen hin; die Datei wird nicht verändert und andere Font-Probleme lassen sich nicht vollständig vorab erkennen.

---

## 🧪 Entwicklung & Tests

Die Anwendung benötigt keinen Build-Schritt. Für die Testsuite gilt:

```bash
# Gesamte Testsuite (nativer Node.js-Test-Runner):
node --test tests/*.test.js
# oder kurz:
npm test

# Für realPdfExport.test.js und presetCatalogPdf.test.js (jsPDF aus devDependencies):
npm install          # nur bei fehlendem jspdf aus devDependencies
npm test             # einschließlich der echten PDF-Tests
npm run print:proof  # A3-PDF und SVG-Druckproben
```

> [!NOTE]
> `realPdfExport.test.js`, `presetCatalogPdf.test.js` und die Druckprobenerzeugung laden jsPDF aus `node_modules/`. Die übrigen Unit-Tests benötigen keine installierten Pakete. Im Browser wird die bereits vorhandene jsPDF-Version lokal aus `js/vendor/` eingebunden, nicht über ein CDN.

**Neue Parameter (Phase 4.3):**

| Eingabe-ID / Schlüssel | Bereich | Standard | Wirkung |
|---|---|---|---|
| `input-winding-allowance-left` | 0–200 mm | 0 | Verlängert Vorlauf (`leadInMm`) |
| `input-winding-allowance-right` | 0–200 mm | 0 | Verlängert Nachlauf (`leadOutMm`) |
| `input-paper-grammage` | 60–250 g/m² | 80 | Papierdicke-Näherung für CAD-Rollendurchmesser |
| `select-crop-mark-style` | none / corners / lines | none | Schnittmarken in Vorschau, PDF und SVG |
| `blindHoleClearanceMm` (CAD) | — | 0 | Bohrtoleranz Sackloch; BOM zeigt Bohrdurchmesser |
| `rodAxialPlayMm` (CAD) | — | 0 | Axialspiel Rundstab |
| `minSideGapMm` (CAD) | — | 0 | Kollisionswarnschwelle seitlicher Restspalt |

**Rendering-Optimierungen (Phase 4.2):** `scheduleRenderPreview()` und `scheduleUpdate()` (CAD) nutzen einen `requestAnimationFrame`-Guard; `scheduleCoverageStatus()` debounced 400 ms, `scheduleNextYearLink()` debounced 250 ms.




