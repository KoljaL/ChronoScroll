/**
 * CRONOSCROLL — SVG & 300 DPI PNG EXPORT ENGINE
 * Skalierbare Vektorgrafiken für Laser- & Schneideplotter (Illustrator, Inkscape)
 * sowie hochauflösende Rastergrafiken (300 DPI Print).
 */

window.CronoVector = (function() {
  'use strict';

  function escapeText(value) {
    return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  }

  function fitText(value, width, measure) {
    if (measure(value) <= width) return value;
    if (measure('…') > width) return '';
    const characters = Array.from(value);
    while (characters.length && measure(characters.join('') + '…') > width) characters.pop();
    return characters.join('').trimEnd() + '…';
  }

  function exportSVG(state) {
    const geo = window.CronoGeometry.calculate(state);
    const design = window.CronoDesigns && window.CronoDesigns.active(state);
    const monthsData = window.CronoHolidays.get14MonthsData(state.year, state.holidays, state);
    const qrData = window.CronoGeometry.createQr(state, geo, window);

    const wMm = geo.lTotalMm;
    const hMm = geo.hVisibleMm;
    const leadInMm = geo.leadInMm ?? geo.pufferLeftMm;
    const leadOutMm = geo.leadOutMm ?? geo.pufferRightMm;
    const designFontKey = design ? window.CronoDesigns.fontKey(state) : null;
    const designFont = design
      ? (window.CronoFonts && window.CronoFonts.getFontData
        ? window.CronoFonts.getFontData(designFontKey)
        : window.CronoEmbeddedFonts[designFontKey === 'architect' || designFontKey === 'custom' ? 'sans' : designFontKey])
      : null;

    let svg = [
      `<?xml version="1.0" encoding="UTF-8"?>`,
      `<svg xmlns="http://www.w3.org/2000/svg" width="${wMm}mm" height="${hMm}mm" viewBox="0 0 ${wMm} ${hMm}">`,
      `<style>`,
      ...(design ? [
        `  @font-face { font-family: "${designFont.family}"; font-weight: normal; src: url(data:font/ttf;base64,${designFont.styles.normal}) format("truetype"); }`,
        `  @font-face { font-family: "${designFont.family}"; font-weight: bold; src: url(data:font/ttf;base64,${designFont.styles.bold}) format("truetype"); }`
      ] : []),
      `  text { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }`,
      `  .header-text { font-weight: bold; font-size: ${3.2 * (state.fontHeaderScale || 1) * (state.monthHeaderTextSize || 1)}mm; fill: ${state.monthHeaderTextColor || state.colorHeaderText || state.colorText}; }`,
      `  .day-text { font-size: 2.6mm; fill: ${state.colorText}; }`,
      `  .wk-text { font-size: 2.6mm; fill: ${state.colorSundayText || '#e11d48'}; }`,
      `  .kw-text { font-size: ${2 * (state.calendarWeekTextSize || 1)}mm; font-weight: bold; fill: ${state.calendarWeekTextColor || '#64748b'}; }`,
      `  .holiday-text { font-size: 2.1mm; font-style: italic; fill: #1e293b; text-anchor: end; }`,
      `  .grid-line { stroke: ${state.colorGrid}; stroke-width: ${state.lineGrid}mm; }`,
      `  .border-line { stroke: ${state.colorBorder || '#0f172a'}; stroke-width: ${state.lineBorder}mm; fill: none; }`,
      `</style>`,
      `<g id="background">`,
      `  <rect x="0" y="0" width="${wMm}" height="${hMm}" fill="${state.paperColor || '#ffffff'}"/>`,
      `  <rect x="0" y="0" width="${leadInMm}" height="${hMm}" fill="${design ? state.paperColor || '#ffffff' : '#f8fafc'}"/>`,
      `  <rect x="${wMm - leadOutMm}" y="0" width="${leadOutMm}" height="${hMm}" fill="${design ? state.paperColor || '#ffffff' : '#f8fafc'}"/>`,
      `</g>`,
      `<g id="grid">`
    ];

    // 14 Monate
    monthsData.forEach((month, mIdx) => {
      const monthLeftMm = leadInMm + (mIdx * geo.bMonthMm);
      if (design) {
        svg.push(...window.CronoDesigns.svgCommands(window.CronoDesigns.monthCommands(state, geo, month, mIdx, monthLeftMm), designFont.family));
        return;
      }
      const metrics = geo.getMonthMetrics(mIdx);
      const contentLeftMm = monthLeftMm + metrics.leftInsetMm;
      const dayColumnWidthMm = metrics.dayColumnWidthMm;
      const separator = state.monthSeparators && state.monthSeparators[geo.monthLayout];
      const insetHeader = geo.separatorWidthMm > 0 && separator.header;
      const headerLeftMm = insetHeader ? contentLeftMm : monthLeftMm;
      const headerWidthMm = insetHeader ? metrics.contentWidthMm : geo.bMonthMm;

      // Header Zelle
      svg.push(`  <rect x="${headerLeftMm}" y="0" width="${headerWidthMm}" height="${geo.hDayMm}" fill="${state.colorHeaderBg || '#f1f5f9'}" stroke="${state.colorGrid}" stroke-width="${state.lineGrid}"/>`);
      const hAlign = (state.headerAlign === 'left') ? 'start' : 'middle';
      const hX = (state.headerAlign === 'left') ? (headerLeftMm + 2.5) : (headerLeftMm + headerWidthMm / 2);
      if (insetHeader) svg.push(`  <clipPath id="month-header-${mIdx}"><rect x="${headerLeftMm}" y="0" width="${headerWidthMm}" height="${geo.hDayMm}"/></clipPath>`);
      const headerClip = insetHeader ? ` clip-path="url(#month-header-${mIdx})"` : '';
      let headerTitle = month.label.toUpperCase();
      if (state.headerStyle === 'titlecase') headerTitle = month.label;
      else if (state.headerStyle === 'numbered') headerTitle = `${month.monthNumber} · ${month.monthName.toUpperCase()} ${month.year}`;
      svg.push(`  <text x="${hX}" y="${geo.hDayMm / 2 + 1.1}" text-anchor="${hAlign}" class="header-text"${headerClip}>${headerTitle}</text>`);

      month.days.forEach((day, dIdx) => {
        const position = geo.getDayPosition(dIdx + 1);
        const cellLeftMm = contentLeftMm + (position.column * dayColumnWidthMm);
        const rowTopMm = (position.row + 1) * geo.hDayMm;

        let bg = 'none';
        if (!day.isValid) bg = '#fafafa';
        else if (day.holiday && day.holiday.color) bg = day.holiday.color;
        else if (day.isSunday) bg = state.colorSundayBg || state.colorWeekendBg;
        else if (day.isSaturday) bg = state.colorSaturdayBg || state.colorWeekendBg;

        if (bg !== 'none') {
          svg.push(`  <rect x="${cellLeftMm}" y="${rowTopMm}" width="${dayColumnWidthMm}" height="${geo.hDayMm}" fill="${bg}"/>`);
        }

        // Zellrand
        svg.push(`  <rect x="${cellLeftMm}" y="${rowTopMm}" width="${dayColumnWidthMm}" height="${geo.hDayMm}" fill="none" stroke="${state.colorGrid}" stroke-width="${state.lineGrid}"/>`);

        if (day.isValid) {
          // Schreiblinien
          if (state.guideLinesCount > 0) {
            const stepMm = geo.hDayMm / (state.guideLinesCount + 1);
            for (let g = 1; g <= state.guideLinesCount; g++) {
              const gY = rowTopMm + (g * stepMm);
              svg.push(`  <line x1="${cellLeftMm + 7}" y1="${gY}" x2="${cellLeftMm + dayColumnWidthMm - 2}" y2="${gY}" stroke="${state.colorGrid}" stroke-width="0.15" stroke-dasharray="0.8,0.8"/>`);
            }
          }

          // Sub-Columns
          if (geo.subColumns > 1) {
            for (let sc = 1; sc < geo.subColumns; sc++) {
              const scX = cellLeftMm + (sc * dayColumnWidthMm / geo.subColumns);
              svg.push(`  <line x1="${scX}" y1="${rowTopMm}" x2="${scX}" y2="${rowTopMm + geo.hDayMm}" stroke="${state.colorGrid}" stroke-width="0.2" stroke-dasharray="1,1"/>`);
            }
          }

          // Text Tag
          const tCls = (day.isSunday || day.isSaturday) ? 'wk-text' : 'day-text';
          const measure = (value, size, bold) => window.CronoFonts && window.CronoFonts.measureTextMm
            ? window.CronoFonts.measureTextMm(value, size, 'sans', bold).width
            : Array.from(value).length * size;
          const dayLabel = `${String(day.dayNum).padStart(2, '0')} ${day.dayName}`;
          const paddingMm = window.CronoGeometry.dayCellPaddingMm(state, dayColumnWidthMm, measure(dayLabel, 2.6, false));
          const contentHeightMm = Math.max(2.6, 2.1,
            state.showKW && day.isoWeek ? 2 * (state.calendarWeekTextSize || 1) : 0);
          const contentOffset = state.dayContentAlignment && state.dayContentAlignment !== 'center'
            ? window.CronoDesigns.dayContentOffset(
            rowTopMm + (geo.hDayMm - contentHeightMm) / 2, rowTopMm + (geo.hDayMm + contentHeightMm) / 2,
            rowTopMm, geo.hDayMm, state.dayContentAlignment, paddingMm) : 0;
          const textY = rowTopMm + (geo.hDayMm / 2) + 0.9 + contentOffset;
          svg.push(`  <text x="${cellLeftMm + paddingMm}" y="${textY}" class="${tCls}">${dayLabel}</text>`);

          let leftOffsetMm = paddingMm + Math.max(10.5, measure(dayLabel, 2.6, false) + 1);
          let rightOffsetMm = paddingMm;
          if (state.showKW && day.isoWeek) {
            const size = 2 * (state.calendarWeekTextSize || 1);
            const available = Math.max(0, dayColumnWidthMm - leftOffsetMm - rightOffsetMm);
            const label = fitText(`KW ${day.isoWeek}`, available, value => measure(value, size, true));
            const width = Math.min(available, Math.max(10, measure(label, size, true) + 1));
            if (state.calendarWeekPosition === 'right') {
              svg.push(`  <text x="${cellLeftMm + dayColumnWidthMm - rightOffsetMm}" y="${textY}" text-anchor="end" class="kw-text">${escapeText(label)}</text>`);
              rightOffsetMm += width;
            } else {
              svg.push(`  <text x="${cellLeftMm + leftOffsetMm}" y="${textY}" class="kw-text">${escapeText(label)}</text>`);
              leftOffsetMm += width;
            }
          }

          if (state.showMoon && day.moonPhase &&
              leftOffsetMm + 2 * Math.min(1.2, geo.hDayMm * 0.2) <= dayColumnWidthMm - rightOffsetMm) {
            const background = day.holiday && day.holiday.color ? day.holiday.color
              : day.isSunday ? state.colorSundayBg || state.colorWeekendBg
                : day.isSaturday ? state.colorSaturdayBg || state.colorWeekendBg : null;
            const radius = Math.min(1.2, geo.hDayMm * 0.2);
            const moonX = cellLeftMm + leftOffsetMm + radius;
            svg.push(...window.CronoDesigns.svgCommands(window.CronoDesigns.moonCommands(
              day.moonPhase.type, moonX, rowTopMm + geo.hDayMm / 2 + contentOffset,
              radius, state.moonOpacity, background, state.paperColor), designFont ? designFont.family : 'sans-serif'));
            leftOffsetMm += 2 * radius + 1;
          }

          if (day.holiday && day.holiday.title) {
            const width = dayColumnWidthMm - rightOffsetMm - leftOffsetMm - 1;
            const title = fitText(day.holiday.title, width, value => measure(value, 2.1, false));
            if (title) {
              const compact = (state.designStyle ?? 'classic') === 'classic' && !state.showMoon;
              const x = compact ? cellLeftMm + leftOffsetMm + 1 : cellLeftMm + dayColumnWidthMm - rightOffsetMm - width;
              const anchor = compact ? ' style="text-anchor:start"' : '';
              svg.push(`  <svg x="${x}" y="${rowTopMm}" width="${width}" height="${geo.hDayMm}" overflow="hidden"><text x="${compact ? 0 : width}" y="${textY - rowTopMm}" class="holiday-text"${anchor}>${escapeText(title)}</text></svg>`);
            }
          }
        }
      });

      if (geo.dayColumns === 2) {
        const emptyRowTopMm = geo.daysPerColumn * geo.hDayMm;
        svg.push(`  <rect x="${contentLeftMm}" y="${emptyRowTopMm}" width="${dayColumnWidthMm}" height="${geo.hDayMm}" fill="#fafafa" stroke="${state.colorGrid}" stroke-width="${state.lineGrid}"/>`);
      }
    });

    if (geo.separatorWidthMm > 0) {
      const separator = state.monthSeparators[geo.monthLayout];
      const color = separator.colorMode === 'paper' ? state.paperColor : separator.color;
      const topMm = separator.header ? 0 : geo.daysTopMm;
      for (let i = 1; i < 14; i++) {
        svg.push(`  <rect x="${leadInMm + i * geo.bMonthMm - geo.separatorWidthMm / 2}" y="${topMm}" width="${geo.separatorWidthMm}" height="${hMm - topMm}" fill="${state.paperColor || '#ffffff'}"/>`);
        svg.push(`  <rect x="${leadInMm + i * geo.bMonthMm - geo.separatorWidthMm / 2}" y="${topMm}" width="${geo.separatorWidthMm}" height="${hMm - topMm}" fill="${color}"/>`);
      }
    }

    // Puffer Beschriftungen
    if (window.CronoDesigns && window.CronoDesigns.printLayout(state)) {
      for (const side of ['left', 'right']) {
        svg.push(...window.CronoDesigns.svgCommands(window.CronoDesigns.bufferCommands(state, geo, side), designFont.family));
      }
    } else {
      svg.push(`  <text x="${leadInMm / 2}" y="${hMm / 2}" transform="rotate(-90 ${leadInMm / 2} ${hMm / 2})" text-anchor="middle" fill="${design ? state.colorText : '#94a3b8'}" font-size="3mm">WICKEL-PUFFER (MONTAGE)</text>`);
      svg.push(`  <text x="${wMm - leadOutMm / 2}" y="${hMm / 2}" transform="rotate(-90 ${wMm - leadOutMm / 2} ${hMm / 2})" text-anchor="middle" fill="${design ? state.colorText : '#94a3b8'}" font-size="3mm">WICKEL-PUFFER (MONTAGE)</text>`);
    }

    if (qrData) {
      const { qr, count, size, moduleSize, x, y } = qrData;
      svg.push(`  <rect x="${x + size}" y="0" width="${wMm - x - size}" height="${hMm}" fill="#ffffff"/>`);
      svg.push(`  <g id="qr-code"><rect x="${x}" y="${y}" width="${size}" height="${size}" fill="#ffffff"/>`);
      for (let row = 0; row < count; row++) {
        for (let col = 0; col < count;) {
          if (!qr.isDark(row, col)) { col++; continue; }
          const start = col++;
          while (col < count && qr.isDark(row, col)) col++;
          svg.push(`  <rect x="${x + (start + 4) * moduleSize}" y="${y + (row + 4) * moduleSize}" width="${(col - start) * moduleSize}" height="${moduleSize}" fill="#000000"/>`);
        }
      }
      svg.push('  </g>');
    }
    // Rahmen
    if (state.designStyle !== 'zen') {
      svg.push(design ? `  <rect x="0" y="0" width="${wMm}" height="${hMm}" fill="none" stroke="${state.colorText}" stroke-width="${state.lineBorder}"/>` : `  <rect x="0" y="0" width="${wMm}" height="${hMm}" class="border-line"/>`);
    }
    const cropStyle = ['none', 'corners', 'lines'].includes(state.cropMarkStyle)
      ? state.cropMarkStyle
      : (state.showCropMarks ? 'corners' : 'none');
    if (cropStyle !== 'none') {
      const cropStroke = (design ? state.colorText : null) || '#0f172a';
      const viewportStartMm = leadInMm + (state.currentMonthIndex * geo.bMonthMm);
      const viewportEndMm = viewportStartMm + geo.bVisibleMm;
      if (cropStyle === 'lines') {
        svg.push(`  <line x1="${viewportStartMm}" y1="0" x2="${viewportStartMm}" y2="${hMm}" stroke="${cropStroke}" stroke-width="0.2" stroke-dasharray="1.5,1"/>`);
        svg.push(`  <line x1="${viewportEndMm}" y1="0" x2="${viewportEndMm}" y2="${hMm}" stroke="${cropStroke}" stroke-width="0.2" stroke-dasharray="1.5,1"/>`);
      } else {
        const len = 4;
        [viewportStartMm, viewportEndMm].forEach((x) => {
          svg.push(`  <line x1="${x}" y1="0" x2="${x}" y2="${len}" stroke="${cropStroke}" stroke-width="0.2"/>`);
          svg.push(`  <line x1="${x - len / 2}" y1="1.5" x2="${x + len / 2}" y2="1.5" stroke="${cropStroke}" stroke-width="0.2"/>`);
          svg.push(`  <line x1="${x}" y1="${hMm}" x2="${x}" y2="${hMm - len}" stroke="${cropStroke}" stroke-width="0.2"/>`);
          svg.push(`  <line x1="${x - len / 2}" y1="${hMm - 1.5}" x2="${x + len / 2}" y2="${hMm - 1.5}" stroke="${cropStroke}" stroke-width="0.2"/>`);
        });
      }
    }
    svg.push(`</g>`);
    svg.push(`</svg>`);

    const blob = new Blob([svg.join('\n')], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const calendarName = window.CronoGeometry.calendarFilename(state.bannerCustomTitle, state.year);
    a.download = `${calendarName}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // Hochauflösender PNG-Export (300 DPI Print-Grafik)
  function exportHighResPNG(state) {
    const geo = window.CronoGeometry.calculate(state);
    const dpm = 300 / 25.4; // Punkte pro Millimeter bei 300 DPI

    const offCanvas = document.createElement('canvas');
    offCanvas.width = Math.round(geo.lTotalMm * dpm);
    offCanvas.height = Math.round(geo.hVisibleMm * dpm);

    const offContainer = document.createElement('div');
    const offState = {
      ...state,
      viewMode: 'banner',
      zoom: dpm / 2
    };

    const renderOptions = { showViewportOverlay: false, pixelRatio: 1, updateUi: false };
    window.CronoCanvas.render(offCanvas, offContainer, offState, renderOptions);

    offCanvas.toBlob((blob) => {
      if (!blob) {
        alert('PNG konnte nicht erstellt werden. Bitte kleinere Druckmaße wählen.');
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const calendarName = window.CronoGeometry.calendarFilename(state.bannerCustomTitle, state.year);
      a.download = `${calendarName}-300dpi.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 'image/png');
  }

  return {
    exportSVG,
    exportHighResPNG
  };
})();
