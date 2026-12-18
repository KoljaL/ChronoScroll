/**
 * CRONOSCROLL — VECTOR PDF EXPORT ENGINE
 * Generiert millimetergenaue Vektor-PDFs für Großformat-Plotter (HP, Canon, Epson)
 * mit allen Features: Schreiblinien, Spaltenteilung, Schnittmarken, KWs, Puffern.
 */

window.CronoPDF = (function() {
  'use strict';

  const JSPDF_VERSION = '2.5.1';
  const PDF_PRODUCER = `jsPDF ${JSPDF_VERSION} via ChronoScroll`;
  const RGB_EXPORT_DESCRIPTION =
    'RGB-Plotter-PDF. Die Drucksoftware beziehungsweise der Druckdienstleister führt die Ausgabe-Farbkonvertierung aus.';

  function formatMm(value) {
    return Number(value.toFixed(3)).toString().replace('.', ',');
  }

  function pdfProperties(state, geo) {
    const year = String(state.year);
    const customTitle = typeof state.bannerCustomTitle === 'string'
      ? state.bannerCustomTitle.trim()
      : '';
    const title = customTitle
      ? `${customTitle}${customTitle.includes(year) ? '' : ` ${year}`} – ChronoScroll`
      : `ChronoScroll Rollkalender ${year}`;
    return {
      title,
      subject: `14-Monate-Rollkalender; RGB-Plotterexport; ${formatMm(geo.lTotalMm)} × ${formatMm(geo.hVisibleMm)} mm; 1 Seite`,
      creator: 'ChronoScroll',
      keywords: 'Rollkalender, RGB, Vektor, Plotter, 14 Monate'
    };
  }

  function assertPageSize(doc, widthMm, heightMm) {
    const pageSize = doc && doc.internal && doc.internal.pageSize;
    if (!pageSize ||
        typeof pageSize.getWidth !== 'function' ||
        typeof pageSize.getHeight !== 'function') {
      throw new Error('Die PDF-Seitengröße konnte nicht überprüft werden.');
    }
    const tolerance = 0.001;
    if (Math.abs(pageSize.getWidth() - widthMm) > tolerance ||
        Math.abs(pageSize.getHeight() - heightMm) > tolerance) {
      throw new Error('Die erzeugte PDF-Seite entspricht nicht den berechneten Rollenmaßen.');
    }
  }

  function fitFontSize(doc, text, maxWidthMm, preferredSize) {
    if (!text || maxWidthMm <= 0) return preferredSize;
    let size = preferredSize;
    doc.setFontSize(size);
    const width = doc.getTextWidth(text);
    if (width > maxWidthMm) {
      size = Math.max(4, size * maxWidthMm / width);
      doc.setFontSize(size);
    }
    if (doc.getTextWidth(text) > maxWidthMm) {
      throw new Error('Der eigene Kalendertitel passt nicht in den linken Montagepuffer. Kürze den Titel oder vergrößere den Puffer.');
    }
    return size;
  }

  function hexToRgb(hex, background = '#ffffff') {
    if (!hex) return [0, 0, 0];
    let c = hex.replace('#', '');
    if (c.length === 3) c = c.split('').map(x => x + x).join('');
    c = window.CronoGeometry.flattenColor(`#${c}`, background).slice(1);
    const num = parseInt(c, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }

  function drawPdfCropMark(doc, xMm, yMm, lenMm = 4, offMm = 1.5, monochrome = false) {
    doc.setLineWidth(0.2);
    const color = typeof monochrome === 'string'
      ? hexToRgb(monochrome) : monochrome ? [0, 0, 0] : [15, 23, 42];
    doc.setDrawColor(...color);
    // Horizontale Marke
    doc.line(xMm - lenMm - offMm, yMm, xMm - offMm, yMm);
    doc.line(xMm + offMm, yMm, xMm + lenMm + offMm, yMm);
    // Vertikale Marke
    doc.line(xMm, yMm - lenMm - offMm, xMm, yMm - offMm);
    doc.line(xMm, yMm + offMm, xMm, yMm + lenMm + offMm);
  }

  function exportPlotterPDF(state, preview) {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      throw new Error('jsPDF-Bibliothek ist nicht geladen.');
    }

    const { jsPDF } = window.jspdf;
    if (jsPDF.version && String(jsPDF.version) !== JSPDF_VERSION) {
      throw new Error(`Die jsPDF-Version stimmt nicht mit dem erwarteten Plotterexport überein (${JSPDF_VERSION}).`);
    }
    const geo = window.CronoGeometry.calculate(state);
    const design = window.CronoDesigns && window.CronoDesigns.active(state);
    if (!Number.isFinite(geo.lTotalMm) || geo.lTotalMm <= 0 ||
        !Number.isFinite(geo.hVisibleMm) || geo.hVisibleMm <= 0) {
      throw new Error('Die berechneten Rollenmaße sind ungültig.');
    }
    const qrData = preview ? null : window.CronoGeometry.createQr(state, geo, window);
    const monthsData = window.CronoHolidays.get14MonthsData(state.year, preview ? [] : state.holidays, state);
    if (!Array.isArray(monthsData) || monthsData.length !== 14) {
      throw new Error('Der Kalender konnte nicht vollständig mit 14 Monaten erzeugt werden.');
    }

    // PDF im exakten Rollenmaß (in mm)
    const doc = preview ? preview.doc : new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: [geo.lTotalMm, geo.hVisibleMm],
      compress: true
    });

    if (!preview) {
      if (typeof doc.setProperties !== 'function') {
        throw new Error('PDF-Metadaten können in dieser Exportumgebung nicht gesetzt werden.');
      }
      doc.setProperties(pdfProperties(state, geo));
      assertPageSize(doc, geo.lTotalMm, geo.hVisibleMm);
    }

    const fontKey = design ? window.CronoDesigns.fontKey(state) : state.fontFamily;
    let baseFont = preview && preview.fonts.get(fontKey);
    if (!baseFont) {
      baseFont = window.CronoFonts.registerPdfFont(doc, fontKey);
      if (preview) preview.fonts.set(fontKey, baseFont);
    }

    const paper = state.paperColor || '#ffffff';
    const gridRgb = hexToRgb(state.colorGrid, paper);
    const textRgb = hexToRgb(state.colorText, paper);
    const borderRgb = hexToRgb(design ? state.colorText : state.colorBorder || '#0f172a', paper);
    const paperRgb = hexToRgb(state.paperColor || '#ffffff');

    // 1. Hintergrund für gesamtes Banner
    doc.setFillColor(paperRgb[0], paperRgb[1], paperRgb[2]);
    doc.rect(0, 0, preview ? geo.bVisibleMm : geo.lTotalMm, geo.hVisibleMm, 'F');

    // --- 2. VORLAUF (WICKEL-PUFFER LINKS) ---
    const leadInMm = preview ? 0 : (geo.leadInMm ?? geo.pufferLeftMm);
    if (!preview) {
    doc.setFillColor(...(design ? paperRgb : [248, 250, 252]));
    doc.rect(0, 0, leadInMm, geo.hVisibleMm, 'F');

    if (window.CronoDesigns && window.CronoDesigns.printLayout(state)) {
      window.CronoDesigns.drawPdf(doc, window.CronoDesigns.bufferCommands(state, geo, 'left'), baseFont, paper);
    } else if (state.pufferLeftContent === 'title') {
      doc.setTextColor(textRgb[0], textRgb[1], textRgb[2]);
      doc.setFont(baseFont, 'bold');
      const title = state.bannerCustomTitle || `CRONOSCROLL ${state.year}`;
      fitFontSize(doc, title, Math.max(0, leadInMm - 12), 16);
      doc.text(title, leadInMm / 2, geo.hVisibleMm / 2 - 4, { align: 'center' });
      doc.setFont(baseFont, 'normal');
      doc.setTextColor(...(design ? hexToRgb(state.colorHeaderText || state.colorText) : [100, 116, 139]));
      const subtitle = '14-Monate-Endlosbanner für Holz-Rollkalender';
      fitFontSize(doc, subtitle, Math.max(0, leadInMm - 12), 9);
      doc.text(subtitle, leadInMm / 2, geo.hVisibleMm / 2 + 4, { align: 'center' });
    } else if (leadInMm > 0) {
      doc.setTextColor(...(design ? textRgb : [148, 163, 184]));
      doc.setFont(baseFont, 'normal');
      doc.setFontSize(8);
      doc.text('WICKEL-PUFFER (MONTAGE)', leadInMm / 2, geo.hVisibleMm / 2, { align: 'center', angle: 90 });
    }
    }

    // --- 3. 14 MONATE ZEICHNEN ---
    const firstMonth = preview ? state.currentMonthIndex : 0;
    const visibleMonths = preview ? monthsData.slice(firstMonth, firstMonth + 3) : monthsData;
    if (preview && visibleMonths.length !== 3) throw new Error('Der Dreimonatsausschnitt ist unvollständig.');
    visibleMonths.forEach((month, offset) => {
      const mIdx = firstMonth + offset;
      const monthLeftMm = leadInMm + (offset * geo.bMonthMm);
      if (design) {
        window.CronoDesigns.drawPdf(doc, window.CronoDesigns.monthCommands(state, geo, month, mIdx, monthLeftMm), baseFont, paper);
        return;
      }
      const metrics = geo.getMonthMetrics(mIdx);
      const contentLeftMm = monthLeftMm + metrics.leftInsetMm;
      const dayColumnWidthMm = metrics.dayColumnWidthMm;
      const separator = state.monthSeparators && state.monthSeparators[geo.monthLayout];
      const insetHeader = geo.separatorWidthMm > 0 && separator.header;
      const headerLeftMm = insetHeader ? contentLeftMm : monthLeftMm;
      const headerWidthMm = insetHeader ? metrics.contentWidthMm : geo.bMonthMm;

      // Monatskopf (Header)
      const headerBgRgb = hexToRgb(state.colorHeaderBg || '#f1f5f9', paper);
      doc.setFillColor(headerBgRgb[0], headerBgRgb[1], headerBgRgb[2]);
      doc.setLineWidth(state.lineGrid);
      doc.setDrawColor(gridRgb[0], gridRgb[1], gridRgb[2]);
      doc.rect(headerLeftMm, 0, headerWidthMm, geo.hDayMm, 'FD');

      let headerTitle = month.label.toUpperCase();
      if (state.headerStyle === 'titlecase') headerTitle = month.label;
      else if (state.headerStyle === 'numbered') headerTitle = `${month.monthNumber} · ${month.monthName.toUpperCase()} ${month.year}`;

      const headerBackground = window.CronoGeometry.flattenColor(state.colorHeaderBg || '#f1f5f9', paper);
      doc.setTextColor(...hexToRgb(state.monthHeaderTextColor || state.colorHeaderText || state.colorText, headerBackground));
      doc.setFont(baseFont, 'bold');
      doc.setFontSize(10 * state.fontHeaderScale * (state.monthHeaderTextSize || 1));

      if (insetHeader) {
        while (headerTitle.length > 1 && doc.getTextWidth(headerTitle) > headerWidthMm - 6) {
          headerTitle = headerTitle.slice(0, -1);
        }
      }
      const headerTextXMm = (state.headerAlign === 'left') ? (headerLeftMm + 3) : (headerLeftMm + (headerWidthMm / 2));
      const headerAlign = (state.headerAlign === 'left') ? 'left' : 'center';
      doc.text(headerTitle, headerTextXMm, (geo.hDayMm / 2) + 1.4, { align: headerAlign });

      // Tageszeilen (1..31)
      month.days.forEach((day, dIdx) => {
        const position = geo.getDayPosition(dIdx + 1);
        const cellLeftMm = contentLeftMm + (position.column * dayColumnWidthMm);
        const rowTopMm = (position.row + 1) * geo.hDayMm;
        const background = day.holiday && day.holiday.color ? day.holiday.color
          : day.isSunday ? state.colorSundayBg || state.colorWeekendBg
            : day.isSaturday ? state.colorSaturdayBg || state.colorWeekendBg : null;
        const cellBackground = background
          ? window.CronoGeometry.flattenColor(background, paper)
          : window.CronoGeometry.flattenColor(paper);

        // Zellhintergrund
        if (!day.isValid) {
          doc.setFillColor(250, 250, 250);
          doc.rect(cellLeftMm, rowTopMm, dayColumnWidthMm, geo.hDayMm, 'F');
        } else if (day.holiday && day.holiday.color) {
          const hRgb = hexToRgb(day.holiday.color, paper);
          doc.setFillColor(hRgb[0], hRgb[1], hRgb[2]);
          doc.rect(cellLeftMm, rowTopMm, dayColumnWidthMm, geo.hDayMm, 'F');
        } else if (day.isSunday) {
          const sunBg = hexToRgb(state.colorSundayBg || state.colorWeekendBg, paper);
          doc.setFillColor(sunBg[0], sunBg[1], sunBg[2]);
          doc.rect(cellLeftMm, rowTopMm, dayColumnWidthMm, geo.hDayMm, 'F');
        } else if (day.isSaturday) {
          const satBg = hexToRgb(state.colorSaturdayBg || state.colorWeekendBg, paper);
          doc.setFillColor(satBg[0], satBg[1], satBg[2]);
          doc.rect(cellLeftMm, rowTopMm, dayColumnWidthMm, geo.hDayMm, 'F');
        }

        // Zellrahmen
        doc.setLineWidth(state.lineGrid);
        doc.setDrawColor(gridRgb[0], gridRgb[1], gridRgb[2]);
        doc.rect(cellLeftMm, rowTopMm, dayColumnWidthMm, geo.hDayMm, 'D');

        if (day.isValid) {
          // Mehrpersonen-Spaltenteilung (Sub-Columns)
          if (geo.subColumns > 1) {
            doc.setLineWidth(state.lineGrid * 0.6);
            for (let sc = 1; sc < geo.subColumns; sc++) {
              const scX = cellLeftMm + (sc * dayColumnWidthMm / geo.subColumns);
              doc.line(scX, rowTopMm, scX, rowTopMm + geo.hDayMm);
            }
          }

          // Dezente Schreiblinien
          if (state.guideLinesCount > 0) {
            doc.setLineWidth(0.15);
            doc.setDrawColor(203, 213, 225);
            const stepMm = geo.hDayMm / (state.guideLinesCount + 1);
            for (let g = 1; g <= state.guideLinesCount; g++) {
              const gY = rowTopMm + (g * stepMm);
              doc.line(cellLeftMm + 8, gY, cellLeftMm + dayColumnWidthMm - 2, gY);
            }
          }

          // Textfarbe für Tag
          if (day.isSunday) {
            const sunTxt = hexToRgb(state.colorSundayText || state.colorWeekendText, cellBackground);
            doc.setTextColor(sunTxt[0], sunTxt[1], sunTxt[2]);
          } else if (day.isSaturday) {
            const satTxt = hexToRgb(state.colorSaturdayText || state.colorWeekendText, cellBackground);
            doc.setTextColor(satTxt[0], satTxt[1], satTxt[2]);
          } else {
            doc.setTextColor(...hexToRgb(state.colorText, cellBackground));
          }

          doc.setFont(baseFont, 'normal');
          doc.setFontSize(8.5 * state.fontDayScale);
          const dayLabel = `${String(day.dayNum).padStart(2, '0')} ${day.dayName}`;
          const paddingMm = window.CronoGeometry.dayCellPaddingMm(state, dayColumnWidthMm, doc.getTextWidth(dayLabel));
          const contentHeightMm = Math.max(8.5 * state.fontDayScale, 7,
            state.showKW && day.isoWeek ? 6.5 * (state.calendarWeekTextSize || 1) : 0) * 25.4 / 72;
          const contentOffset = state.dayContentAlignment && state.dayContentAlignment !== 'center'
            ? window.CronoDesigns.dayContentOffset(
            rowTopMm + (geo.hDayMm - contentHeightMm) / 2, rowTopMm + (geo.hDayMm + contentHeightMm) / 2,
            rowTopMm, geo.hDayMm, state.dayContentAlignment, paddingMm) : 0;
          const textYMm = rowTopMm + (geo.hDayMm / 2) + 1.2 + contentOffset;
          doc.text(dayLabel, cellLeftMm + paddingMm, textYMm);

          let leftOffsetMm = paddingMm + (doc.getTextWidth(dayLabel)) + 1.5;
          let rightOffsetMm = paddingMm;

          // Kalenderwoche (KW) am Montag
          if (state.showKW && day.isoWeek) {
            doc.setFont(baseFont, 'bold');
            doc.setFontSize(6.5 * (state.calendarWeekTextSize || 1));
            doc.setTextColor(...hexToRgb(state.calendarWeekTextColor || '#64748b', cellBackground));
            let weekLabel = `KW ${day.isoWeek}`;
            const availableWidth = Math.max(0, dayColumnWidthMm - leftOffsetMm - rightOffsetMm);
            if (doc.getTextWidth(weekLabel) > availableWidth) {
              const characters = Array.from(weekLabel);
              while (characters.length && doc.getTextWidth(characters.join('') + '…') > availableWidth) characters.pop();
              weekLabel = doc.getTextWidth('…') <= availableWidth ? characters.join('').trimEnd() + '…' : '';
            }
            const weekWidth = doc.getTextWidth(weekLabel);
            if (state.calendarWeekPosition === 'right') {
              doc.text(weekLabel, cellLeftMm + dayColumnWidthMm - rightOffsetMm, textYMm, { align: 'right' });
              rightOffsetMm += weekWidth + 1.5;
            } else {
              doc.text(weekLabel, cellLeftMm + leftOffsetMm, textYMm);
              leftOffsetMm += weekWidth + 1.5;
            }
          }

          if (state.showMoon && day.moonPhase &&
              leftOffsetMm + 2 * Math.min(1.2, geo.hDayMm * 0.2) <= dayColumnWidthMm - rightOffsetMm) {
            const radius = Math.min(1.2, geo.hDayMm * 0.2);
            window.CronoDesigns.drawPdf(doc, window.CronoDesigns.moonCommands(
              day.moonPhase.type, cellLeftMm + leftOffsetMm + radius,
              rowTopMm + geo.hDayMm / 2 + contentOffset, radius, state.moonOpacity, background, paper), baseFont);
            leftOffsetMm += 2 * radius + 1;
          }

          // Feiertags-/Terminbezeichnung mit Kollisionsschutz
          if (day.holiday && day.holiday.title) {
            doc.setFont(baseFont, 'italic');
            doc.setFontSize(7);
            doc.setTextColor(30, 41, 59);

            let title = day.holiday.title;
            const maxTitleWidthMm = dayColumnWidthMm - leftOffsetMm - rightOffsetMm - 3.5;
            if (maxTitleWidthMm > 10) {
              if (doc.getTextWidth(title) > maxTitleWidthMm) {
                const characters = Array.from(title);
                while (characters.length && doc.getTextWidth(characters.join('') + '…') > maxTitleWidthMm) characters.pop();
                title = doc.getTextWidth('…') <= maxTitleWidthMm ? characters.join('').trimEnd() + '…' : '';
              }
              const compact = (state.designStyle ?? 'classic') === 'classic' && !state.showMoon;
              if (title) doc.text(title, compact ? cellLeftMm + leftOffsetMm + 1 : cellLeftMm + dayColumnWidthMm - rightOffsetMm,
                textYMm, { align: compact ? 'left' : 'right' });
            }
          }
        }
      });

      if (geo.dayColumns === 2) {
        const emptyRowTopMm = geo.daysPerColumn * geo.hDayMm;
        doc.setFillColor(250, 250, 250);
        doc.rect(contentLeftMm, emptyRowTopMm, dayColumnWidthMm, geo.hDayMm, 'F');
        doc.setLineWidth(state.lineGrid);
        doc.setDrawColor(gridRgb[0], gridRgb[1], gridRgb[2]);
        doc.rect(contentLeftMm, emptyRowTopMm, dayColumnWidthMm, geo.hDayMm, 'D');
      }
    });

    if (geo.separatorWidthMm > 0) {
      const separator = state.monthSeparators[geo.monthLayout];
      const color = hexToRgb(separator.colorMode === 'paper' ? paper : separator.color, paper);
      const topMm = separator.header ? 0 : geo.daysTopMm;
      doc.setFillColor(color[0], color[1], color[2]);
      const count = visibleMonths.length;
      for (let i = preview ? 0 : 1; i <= (preview ? count : count - 1); i++) {
        const boundary = firstMonth + i;
        if (boundary <= 0 || boundary >= 14) continue;
        const center = leadInMm + i * geo.bMonthMm;
        const left = preview ? Math.max(0, center - geo.separatorWidthMm / 2) : center - geo.separatorWidthMm / 2;
        const right = preview ? Math.min(geo.bVisibleMm, center + geo.separatorWidthMm / 2) : center + geo.separatorWidthMm / 2;
        doc.rect(left, topMm, right - left, geo.hVisibleMm - topMm, 'F');
      }
    }

    if (preview) {
      if (state.designStyle !== 'zen') {
        doc.setLineWidth(state.lineBorder);
        doc.setDrawColor(...borderRgb);
        doc.rect(0, 0, geo.bVisibleMm, geo.hVisibleMm, 'D');
      }
      return;
    }

    // --- 4. NACHLAUF (WICKEL-PUFFER RECHTS) ---
    const leadOutStartMm = geo.lTotalMm - (geo.leadOutMm ?? geo.pufferRightMm);
    doc.setFillColor(...(design ? paperRgb : [248, 250, 252]));
    doc.rect(leadOutStartMm, 0, geo.leadOutMm ?? geo.pufferRightMm, geo.hVisibleMm, 'F');
    if (window.CronoDesigns && window.CronoDesigns.printLayout(state)) {
      window.CronoDesigns.drawPdf(doc, window.CronoDesigns.bufferCommands(state, geo, 'right'), baseFont, paper);
    }
    if (qrData) {
      const { qr, count: moduleCount, size: qrSizeMm, moduleSize: moduleSizeMm, x: qrX, y: qrY } = qrData;
      doc.setFillColor(255, 255, 255);
      doc.rect(qrX + qrSizeMm, 0, geo.lTotalMm - qrX - qrSizeMm, geo.hVisibleMm, 'F');
      doc.rect(qrX, qrY, qrSizeMm, qrSizeMm, 'F');
      doc.setFillColor(0, 0, 0);
      for (let row = 0; row < moduleCount; row++) {
        for (let col = 0; col < moduleCount;) {
          if (!qr.isDark(row, col)) {
            col++;
            continue;
          }
          const start = col++;
          while (col < moduleCount && qr.isDark(row, col)) col++;
          doc.rect(qrX + (start + 4) * moduleSizeMm, qrY + (row + 4) * moduleSizeMm,
            (col - start) * moduleSizeMm, moduleSizeMm, 'F');
        }
      }
    }

    // --- 5. AUSSENRAHMEN ---
    doc.setLineWidth(state.lineBorder);
    doc.setDrawColor(borderRgb[0], borderRgb[1], borderRgb[2]);
    if (state.designStyle !== 'zen') doc.rect(0, 0, geo.lTotalMm, geo.hVisibleMm, 'D');

    // --- 6. SCHNEIDEMARKEN ---
    const cropStyle = ['none', 'corners', 'lines'].includes(state.cropMarkStyle)
      ? state.cropMarkStyle
      : (state.showCropMarks ? 'corners' : 'none');
    if (cropStyle === 'corners') {
      const cropColor = design ? state.colorText : design;
      const viewportStartMm = leadInMm + (state.currentMonthIndex * geo.bMonthMm);
      const viewportEndMm = viewportStartMm + geo.bVisibleMm;
      drawPdfCropMark(doc, viewportStartMm, 0, 4, 1.5, cropColor);
      drawPdfCropMark(doc, viewportEndMm, 0, 4, 1.5, cropColor);
      drawPdfCropMark(doc, viewportStartMm, geo.hVisibleMm, 4, 1.5, cropColor);
      drawPdfCropMark(doc, viewportEndMm, geo.hVisibleMm, 4, 1.5, cropColor);
    } else if (cropStyle === 'lines') {
      const cropRgb = hexToRgb((design ? state.colorText : null) || '#0f172a');
      const viewportStartMm = leadInMm + (state.currentMonthIndex * geo.bMonthMm);
      const viewportEndMm = viewportStartMm + geo.bVisibleMm;
      doc.setDrawColor(cropRgb[0], cropRgb[1], cropRgb[2]);
      doc.setLineWidth(0.2);
      if (typeof doc.setLineDashPattern === 'function') doc.setLineDashPattern([2, 1.5], 0);
      doc.line(viewportStartMm, 0, viewportStartMm, geo.hVisibleMm);
      doc.line(viewportEndMm, 0, viewportEndMm, geo.hVisibleMm);
      if (typeof doc.setLineDashPattern === 'function') doc.setLineDashPattern([], 0);
    }

    const originalVersion = jsPDF.version;
    try {
      if (originalVersion) jsPDF.version = `${JSPDF_VERSION} via ChronoScroll`;
      const calendarName = window.CronoGeometry.calendarFilename(state.bannerCustomTitle, state.year);
      doc.save(`${calendarName}.pdf`);
    } finally {
      if (originalVersion) jsPDF.version = originalVersion;
    }
  }

  function drawCatalogIllustration(doc, fonts, state) {
    const geo = window.CronoGeometry.calculate(state);
    if (!Number.isFinite(geo.bVisibleMm) || geo.bVisibleMm <= 0 ||
        !Number.isFinite(geo.hVisibleMm) || geo.hVisibleMm <= 0) {
      throw new Error('Die Sichtfenstermaße für die Katalogillustration sind ungültig.');
    }
    const scale = Math.min(156 / geo.bVisibleMm, 150 / geo.hVisibleMm);
    const width = geo.bVisibleMm * scale;
    const height = geo.hVisibleMm * scale;
    const x = 309 - width / 2;
    const y = 91;
    const rollWidth = 8;
    const barHeight = 6;
    const barX = x - rollWidth - 7;
    const barWidth = width + 2 * (rollWidth + 7);
    const gradient = (left, top, w, h, stops, horizontal, reverse = false) => {
      const steps = 40;
      for (let i = 0; i < steps; i++) {
        const t = reverse ? 1 - (i + 0.5) / steps : (i + 0.5) / steps;
        const upper = stops.findIndex(stop => stop[0] >= t);
        const a = stops[upper - 1];
        const b = stops[upper];
        const mix = (t - a[0]) / (b[0] - a[0]);
        doc.setFillColor(...a[1].map((value, j) => Math.round(value + (b[1][j] - value) * mix)));
        if (horizontal) doc.rect(left + w * i / steps, top, w / steps, h, 'F');
        else doc.rect(left, top + h * i / steps, w, h / steps, 'F');
      }
    };
    const wood = [
      [0, [201, 158, 103]], [0.12, [185, 137, 80]],
      [0.85, [166, 118, 63]], [1, [124, 83, 38]]
    ];
    const paper = [
      [0, [184, 182, 176]], [0.22, [232, 230, 224]], [0.48, [250, 249, 246]],
      [0.78, [223, 221, 215]], [1, [158, 156, 150]]
    ];

    doc.saveGraphicsState();
    try {
      doc.setFillColor(245, 245, 243);
      doc.rect(x - rollWidth - 1, y + 2, rollWidth + 1, height, 'F');
      doc.rect(x + width, y + 2, rollWidth + 1, height, 'F');
      doc.rect(barX + 1, y + height + barHeight, barWidth, 1, 'F');

      doc.saveGraphicsState();
      try {
        const k = doc.internal.scaleFactor;
        const pageHeight = doc.internal.pageSize.getHeight();
        // jsPDF emits coordinates in points with the PDF origin at the bottom left.
        doc.setCurrentTransformationMatrix(new doc.Matrix(
          scale, 0, 0, scale, x * k, (pageHeight * (1 - scale) - y) * k
        ));
        doc.rect(0, 0, geo.bVisibleMm, geo.hVisibleMm, null);
        doc.clip().discardPath();
        exportPlotterPDF(state, { doc, fonts });
      } finally {
        doc.restoreGraphicsState();
      }

      gradient(x - rollWidth, y, rollWidth, height, paper, true);
      gradient(x + width, y, rollWidth, height, paper, true, true);
      doc.setDrawColor(125, 123, 117);
      doc.setLineWidth(0.15);
      doc.line(x - 0.7, y, x - 0.7, y + height);
      doc.line(x + width + 0.7, y, x + width + 0.7, y + height);
      gradient(barX, y - barHeight, barWidth, barHeight, wood, false);
      gradient(barX, y + height, barWidth, barHeight, wood, false, true);
      doc.setDrawColor(143, 98, 49);
      doc.setLineWidth(0.12);
      for (const fraction of [0.23, 0.48, 0.75]) {
        doc.line(barX + 1, y - barHeight + fraction * barHeight, barX + barWidth - 1, y - barHeight + fraction * barHeight);
        doc.line(barX + 1, y + height + (1 - fraction) * barHeight, barX + barWidth - 1, y + height + (1 - fraction) * barHeight);
      }
      doc.setDrawColor(226, 190, 141);
      doc.line(barX + 1, y - barHeight + 0.25, barX + barWidth - 1, y - barHeight + 0.25);
      doc.line(barX + 1, y + height + barHeight - 0.25, barX + barWidth - 1, y + height + barHeight - 0.25);
    } finally {
      doc.restoreGraphicsState();
    }
  }

  function exportPresetCatalogPDF(presets, year, monthIndex, defaultState) {
    if (!Array.isArray(presets) || !presets.length) {
      throw new Error('Der integrierte Vorlagenkatalog ist nicht verfügbar oder leer.');
    }
    if (!Number.isInteger(monthIndex) || monthIndex < 0 || monthIndex > 11) {
      throw new Error('Der Dreimonatsausschnitt ist ungültig.');
    }
    if (!defaultState || typeof defaultState !== 'object') {
      throw new Error('Die Standard-Einstellungen für die Katalogillustration fehlen.');
    }
    if (!window.jspdf || !window.jspdf.jsPDF || typeof window.qrcode !== 'function' || !window.CronoShare) {
      throw new Error('PDF-, QR-Code- oder Teilen-Funktion ist nicht verfügbar.');
    }
    const { jsPDF } = window.jspdf;
    if (jsPDF.version && String(jsPDF.version) !== JSPDF_VERSION) {
      throw new Error(`Die jsPDF-Version stimmt nicht mit der erwarteten Version überein (${JSPDF_VERSION}).`);
    }
    const entries = presets.map((entry, index) => {
      if (!entry || typeof entry.name !== 'string' || !entry.name.trim() ||
          !entry.state || typeof entry.state !== 'object') {
        throw new Error(`Vorlage ${index + 1} ist ungültig.`);
      }
      const state = { ...entry.state, year, currentMonthIndex: monthIndex, holidays: [] };
      if (!Number.isFinite(state.bVisible) || state.bVisible <= 0 ||
          !Number.isFinite(state.hVisible) || state.hVisible <= 0) {
        throw new Error(`Ungültige Sichtfenstermaße in Vorlage ${index + 1}.`);
      }
      const geo = window.CronoGeometry.calculate(state);
      const url = window.CronoShare.createCurrentUrl(state, monthIndex);
      const qr = window.qrcode(0, 'L');
      try {
        qr.addData(url);
        qr.make();
      } catch (error) {
        throw new Error(`QR-Code für Vorlage ${index + 1} konnte nicht erstellt werden: ${error.message || error}`);
      }
      const count = qr.getModuleCount();
      const qrSize = Math.max(42, (count + 8) * 0.35);
      if (!Number.isInteger(count) || count <= 0 || !Number.isFinite(qrSize)) {
        throw new Error(`QR-Code für Vorlage ${index + 1} ist ungültig.`);
      }
      return { name: entry.name, state, geo, url, qr, count, qrSize };
    });

    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [420, 297], compress: true });
    if (typeof doc.setProperties !== 'function') throw new Error('PDF-Metadaten können nicht gesetzt werden.');
    doc.setProperties({
      title: `ChronoScroll Vorlagenkatalog ${year}`,
      subject: 'Vorlagenvorschau, kein druckfertiger Kalender',
      creator: 'ChronoScroll',
      keywords: 'Vorlagenkatalog, Vorschau, ChronoScroll'
    });
    assertPageSize(doc, 420, 297);
    const font = window.CronoFonts.registerPdfFont(doc, 'sans');
    const fonts = new Map([['sans', font]]);
    doc.setFont(font, 'normal');
    doc.setFontSize(12);
    const rows = entries.map((entry, index) => ({
      entry,
      index,
      lines: doc.splitTextToSize(`${index + 1}. ${entry.name}`, 160)
    }));
    const pages = [[]];
    let y = 41;
    rows.forEach(row => {
      let offset = 0;
      while (offset < row.lines.length) {
        const available = Math.floor((282 - y) / 6);
        if (available < 1 || (offset === 0 && y + 8 > 282)) {
          pages.push([]);
          y = 41;
          continue;
        }
        const lines = row.lines.slice(offset, offset + available);
        pages[pages.length - 1].push({ ...row, lines, y, showPage: offset === 0 });
        y += Math.max(8, lines.length * 6);
        offset += lines.length;
      }
    });
    pages.forEach((page, pageIndex) => {
      if (pageIndex) doc.addPage([420, 297], 'landscape');
      assertPageSize(doc, 420, 297);
      doc.setTextColor(15, 23, 42);
      doc.setFont(font, 'bold');
      doc.setFontSize(20);
      doc.text('Vorlagenkatalog', 15, 20);
      doc.setFont(font, 'normal');
      doc.setFontSize(10);
      doc.text('Neutrale Vorschauen – kein druckfertiger Kalender', 15, 28);
      doc.setFontSize(12);
      page.forEach(row => {
        doc.text(row.lines, 15, row.y);
        if (row.showPage) doc.text(String(pages.length + row.index + 1), 195, row.y, { align: 'right' });
      });
      if (pageIndex === 0) {
        drawCatalogIllustration(doc, fonts, {
          ...defaultState, year, currentMonthIndex: monthIndex, holidays: [], showVacations: false
        });
      }
    });

    entries.forEach((entry, index) => {
      const { state, geo, qr, count, qrSize, url } = entry;
      const width = geo.bVisibleMm;
      const height = geo.hVisibleMm;
      const boxWidth = Math.min(185, width - 10);
      const textWidth = boxWidth - qrSize - 18;
      if (textWidth < 45 || boxWidth <= 0 || !Number.isFinite(width) || !Number.isFinite(height)) {
        throw new Error(`Infobox und lesbarer QR-Code passen nicht in das Sichtfenster von Vorlage ${index + 1}.`);
      }
      doc.setFont(font, 'bold');
      doc.setFontSize(14);
      const titleLines = doc.splitTextToSize(`${index + 1}. ${entry.name}`, textWidth);
      doc.setFont(font, 'normal');
      doc.setFontSize(10);
      const styleNames = {
        classic: 'Klassisch', midcentury: 'Mid-Century', bauhaus: 'Bauhaus',
        gantt: 'Gantt', zen: 'Zen', kursbuch: 'Kursbuch',
        wochenagenda: 'Wochenagenda', notizatelier: 'Notizatelier', fokus: 'Fokus-Checkliste'
      };
      const theme = window.CronoThemes && window.CronoThemes.themes[state.themeKey];
      const details = [
        `Darstellung: ${styleNames[state.designStyle] || state.designStyle}`,
        `Theme: ${theme ? theme.label : 'Individuell'}`,
        `Tageslisten: ${geo.dayColumns} ${geo.dayColumns === 1 ? 'Spalte' : 'Spalten'} je Monat`
      ];
      if (state.designStyle === 'gantt' || (state.designStyle === 'classic' && geo.subColumns > 1)) {
        details.push(`Planungsspuren: ${geo.subColumns}`);
      }
      details.push(`Kopfzone: ${formatMm(geo.headerHeightMm)} mm`,
        `Kalenderwochen: ${state.showKW ? 'Ja' : 'Nein'}`);
      const detailLines = details.flatMap(line => doc.splitTextToSize(line, textWidth));
      const linkText = 'Vorlage online öffnen';
      const boxHeight = Math.max(qrSize + 18, 20 + titleLines.length * 6 + detailLines.length * 5);
      if (boxHeight > height - 10 || qrSize / (count + 8) < 0.35 ||
          detailLines.some(line => doc.getTextWidth(line) > textWidth) ||
          doc.getTextWidth(linkText) > textWidth) {
        throw new Error(`Infobox und lesbarer QR-Code passen nicht in das Sichtfenster von Vorlage ${index + 1}.`);
      }
      doc.addPage([width, height], width >= height ? 'landscape' : 'portrait');
      assertPageSize(doc, width, height);
      exportPlotterPDF(state, { doc, fonts });
      const x = width - boxWidth - 5;
      const top = height - boxHeight - 5;
      const qrX = x + boxWidth - qrSize - 5;
      const qrY = top + 5;
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.3);
      doc.rect(x, top, boxWidth, boxHeight, 'FD');
      doc.setTextColor(15, 23, 42);
      doc.setFont(font, 'bold');
      doc.setFontSize(14);
      doc.text(titleLines, x + 5, top + 7);
      const detailsY = top + 7 + titleLines.length * 6;
      doc.setFont(font, 'normal');
      doc.setFontSize(10);
      detailLines.forEach((line, i) => doc.text(line, x + 5, detailsY + i * 5));
      const linkY = detailsY + detailLines.length * 5 + 1;
      doc.setTextColor(29, 78, 216);
      doc.text(linkText, x + 5, linkY);
      doc.link(x + 5, linkY - 4, doc.getTextWidth(linkText), 5, { url });
      doc.setFillColor(255, 255, 255);
      doc.rect(qrX, qrY, qrSize, qrSize, 'F');
      doc.setFillColor(0, 0, 0);
      const moduleSize = qrSize / (count + 8);
      for (let row = 0; row < count; row++) {
        for (let col = 0; col < count;) {
          if (!qr.isDark(row, col)) { col++; continue; }
          const start = col++;
          while (col < count && qr.isDark(row, col)) col++;
          doc.rect(qrX + (start + 4) * moduleSize, qrY + (row + 4) * moduleSize,
            (col - start) * moduleSize, moduleSize, 'F');
        }
      }
      doc.setFont(font, 'normal');
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(9);
      doc.text('Scannen & online öffnen', qrX + qrSize / 2, qrY + qrSize + 5, { align: 'center' });
    });
    doc.save(`ChronoScroll-Vorlagenkatalog-${year}.pdf`);
  }

  return {
    PDF_PRODUCER,
    RGB_EXPORT_DESCRIPTION,
    JSPDF_VERSION,
    exportPlotterPDF,
    exportPresetCatalogPDF
  };
})();
