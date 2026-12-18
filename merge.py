#!/usr/bin/env python3
"""
================================================================================
PDF-PANORAMA & PLOTTER-MONTAGE SKRIPT (macOS)
================================================================================

WAS MACHT DIESES SKRIPT?
1. Verwendet die im Terminal angegebenen PDFs oder öffnet einen nativen
   macOS-Finder-Auswahldialog für die Mehrfachauswahl.
2. Liest die exakten Seitenmaße jeder gewählten Datei automatisch aus.
3. Platziert die PDFs entlang ihrer kurzen Seite nebeneinander, ohne sie zu
   skalieren, und lässt dazwischen einen Spalt (Standard: 1,0 mm). Die
   Gesamtbreite darf 950 mm nicht überschreiten.
4. Zeichnet in die Mitte jedes Spalts alle 50 cm eine sehr feine, kaum
   sichtbare Schnittmarke (als Schneidehilfe nach dem Plotten).
5. Übernimmt die Dokument-Metadaten (Titel, Autor etc.) aus der ersten Datei.
6. Wandelt auf Wunsch (--outline) alle Schriften über Ghostscript in
   Vektorpfade (Kurven) um – ideal für externe Großformat-Plotter.
7. Speichert das Ergebnis im selben Ordner wie die erste ausgewählte Datei.

VORAUSSETZUNGEN & INSTALLATION (im macOS-Terminal ausführen):
- Python 3 (auf macOS vorhanden oder via 'brew install python')
- Virtuelle Umgebung mit den benötigten Python-Bibliotheken:
    python3 -m venv .venv
    source .venv/bin/activate
    python -m pip install pypdf reportlab
- Optional (nur nötig, wenn der Parameter '--outline' genutzt wird):
    brew install ghostscript

ANWENDUNG IM TERMINAL:
- Mit Finder-Auswahldialog:
    python3 merge.py
- Mit Dateien in der gewünschten Reihenfolge (Schriften bleiben eingebettet):
    python3 merge.py teil1.pdf teil2.pdf teil3.pdf
- Für Plotter-Druck (Schriften werden in Vektorpfade umgewandelt):
    python3 merge.py --outline teil1.pdf teil2.pdf teil3.pdf
================================================================================
"""

import argparse
import io
import os
import subprocess
import sys
from pypdf import PdfReader, PdfWriter, Transformation
from reportlab.pdfgen import canvas

# ==============================================================================
# KONFIGURATION (Hier Werte nach Bedarf anpassen)
# ==============================================================================
OUTPUT_FILENAME = 'gesamt_druckfertig.pdf'  # Name der fertigen Zieldatei

GAP_MM = 1.0              # Abstand/Spalt zwischen den einzelnen PDFs in Millimetern
MAX_WIDTH_MM = 950.0      # Maximale Breite quer zur langen Seite
MARK_INTERVAL_CM = 50.0   # Abstand der Schnittmarken entlang der langen Seite
MARK_LENGTH_MM = 4.0      # Gesamtlänge einer einzelnen Schnittmarke in Millimetern
MARK_GRAY = 0.85          # Grauwert der Marken: 0.0 = Schwarz, 0.85 = Hellgrau, 1.0 = Weiß
# ==============================================================================

# Umrechnungsfaktoren in PDF-Points (1 Inch = 72 Points = 25.4 mm)
MM_TO_PT = 72.0 / 25.4
CM_TO_PT = 72.0 / 2.54


def select_pdfs_via_macos_dialog():
    """
    Öffnet den nativen macOS-Finder-Dialog zur Mehrfachauswahl von PDF-Dateien.
    Gibt eine Liste der ausgewählten Dateipfade zurück.
    """
    applescript = '''
    set chosenFiles to choose file with prompt "Bitte die PDF-Dateien auswählen (Cmd-Taste für Mehrfachauswahl):" of type {"com.adobe.pdf"} with multiple selections allowed
    set pathList to {}
    repeat with aFile in chosenFiles
        set end of pathList to POSIX path of aFile
    end repeat
    set AppleScript's text item delimiters to linefeed
    return pathList as text
    '''
    try:
        result = subprocess.run(
            ['osascript', '-e', applescript],
            capture_output=True,
            text=True,
            check=True
        )
        # Pfade aus der Rückgabe extrahieren und leere Zeilen herausfiltern
        files = [line.strip() for line in result.stdout.splitlines() if line.strip()]
        return files
    except subprocess.CalledProcessError:
        # Tritt ein, wenn der Nutzer im Finder-Dialog auf "Abbrechen" klickt
        return []


def create_marks_overlay(width_pt, height_pt, gap_centers_y):
    """
    Erzeugt eine transparente PDF-Seite in der Zielgröße und zeichnet mittig
    in jedem Spalt alle 50 cm eine feine, hellgraue Schnittmarke.
    """
    packet = io.BytesIO()
    c = canvas.Canvas(packet, pagesize=(width_pt, height_pt))

    c.setStrokeColorRGB(MARK_GRAY, MARK_GRAY, MARK_GRAY)
    c.setLineWidth(0.25)  # Feine Haarlinie (0.25 Points)

    interval_pt = MARK_INTERVAL_CM * CM_TO_PT
    half_len_pt = (MARK_LENGTH_MM * MM_TO_PT) / 2.0

    for y in gap_centers_y:
        x = 0.0
        while x <= width_pt + 1.0:
            x_start = max(0.0, x - half_len_pt)
            x_end = min(width_pt, x + half_len_pt)
            c.line(x_start, y, x_end, y)
            x += interval_pt

    c.save()
    packet.seek(0)
    return PdfReader(packet).pages[0]


def main():
    parser = argparse.ArgumentParser(description="PDFs unskaliert für den Plotter nebeneinander anordnen.")
    parser.add_argument('--outline', action='store_true', help="Schriften mit Ghostscript in Pfade umwandeln")
    parser.add_argument('files', nargs='*', help="PDF-Dateien in der gewünschten Reihenfolge")
    args = parser.parse_args()
    convert_to_outlines = args.outline

    # 1. Terminalargumente verwenden oder Dateien über den Finder auswählen
    files = args.files
    if not files:
        print("Öffne macOS-Dateiauswahl...")
        files = select_pdfs_via_macos_dialog()
        files.sort()

    if not files:
        print("Auswahl abgebrochen oder keine Dateien gewählt. Skript beendet.")
        sys.exit(0)

    output_dir = os.path.dirname(files[0])
    final_output_path = os.path.join(output_dir, OUTPUT_FILENAME)
    temp_output_path = os.path.join(output_dir, "temp_" + OUTPUT_FILENAME)
    output_paths = [final_output_path, temp_output_path] if convert_to_outlines else [final_output_path]
    if any(os.path.realpath(f) == os.path.realpath(output) for f in files for output in output_paths):
        parser.error("Die Ausgabedatei darf nicht gleichzeitig eine Eingabedatei sein.")

    print(f"{len(files)} Datei(en) ausgewählt:")
    for f in files:
        print(f"  - {os.path.basename(f)}")

    # 2. PDFs einlesen und jeweils die erste Seite laden
    readers = [PdfReader(f) for f in files]
    source_writer = PdfWriter()
    pages = [source_writer.add_page(r.pages[0]) for r in readers]
    for page in pages:
        if page.rotation:
            page.transfer_rotation_to_content()
        if page.mediabox.height > page.mediabox.width:
            page.rotate(90)
            page.transfer_rotation_to_content()

    gap_pt = GAP_MM * MM_TO_PT

    # 3. Lange PDF-Seiten bleiben in X-Richtung; die Breiten addieren sich in Y.
    total_length_pt = max(float(p.mediabox.width) * p.user_unit for p in pages)
    total_width_pt = sum(float(p.mediabox.height) * p.user_unit for p in pages) + gap_pt * (len(pages) - 1)
    if total_width_pt > MAX_WIDTH_MM * MM_TO_PT:
        parser.error(f"Die Gesamtbreite von {total_width_pt / MM_TO_PT:.2f} mm überschreitet {MAX_WIDTH_MM:g} mm.")

    print(f"Berechnete Zielgröße: {total_length_pt / MM_TO_PT:.2f} mm Länge x "
          f"{total_width_pt / MM_TO_PT:.2f} mm Breite (inkl. {GAP_MM} mm Spalt)")

    # 4. Neues Zieldokument mit den berechneten Maßen anlegen
    writer = PdfWriter()
    target_page = writer.add_blank_page(width=total_length_pt, height=total_width_pt)

    current_y = total_width_pt
    gap_centers_y = []

    # 5. Einzelne PDFs nebeneinander auf der Zielseite platzieren
    for i, p in enumerate(pages):
        unit = p.user_unit
        current_y -= float(p.mediabox.height) * unit
        transform = Transformation().scale(unit).translate(
            tx=-float(p.mediabox.left) * unit,
            ty=current_y - float(p.mediabox.bottom) * unit
        )
        target_page.merge_transformed_page(p, transform)

        if i < len(pages) - 1:
            gap_centers_y.append(current_y - gap_pt / 2.0)
            current_y -= gap_pt

    # 6. Schnittmarken-Ebene über die Spalten legen
    if gap_centers_y:
        marks_page = create_marks_overlay(total_length_pt, total_width_pt, gap_centers_y)
        target_page.merge_page(marks_page)

    # 7. Metadaten (Titel, Autor etc.) aus der ersten Datei übernehmen
    if readers[0].metadata:
        writer.add_metadata(readers[0].metadata)

    # 8. Zusammengefügtes PDF speichern
    save_target = temp_output_path if convert_to_outlines else final_output_path
    with open(save_target, 'wb') as out:
        writer.write(out)

    # 9. Optionale Umwandlung aller Schriften in Vektorpfade via Ghostscript
    if convert_to_outlines:
        print("Wandle Schriften via Ghostscript in Vektorpfade um...")
        try:
            subprocess.run([
                "gs",
                "-o", final_output_path,
                "-dNoOutputFonts",
                "-sDEVICE=pdfwrite",
                temp_output_path
            ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)
            os.remove(temp_output_path)
            print(f"Erfolgreich gespeichert (inkl. Pfad-Umwandlung):\n  -> {final_output_path}")
        except FileNotFoundError:
            print("FEHLER: Ghostscript ('gs') ist nicht installiert. Bitte 'brew install ghostscript' ausführen.")
            print(f"Die Datei ohne Pfad-Umwandlung liegt unter: {temp_output_path}")
        except subprocess.CalledProcessError as e:
            print(f"FEHLER bei der Ghostscript-Verarbeitung: {e}")
    else:
        print(f"Erfolgreich gespeichert (Schriften eingebettet):\n  -> {final_output_path}")


if __name__ == '__main__':
    main()
