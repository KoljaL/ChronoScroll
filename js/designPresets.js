/**
 * Gemeinsame, millimetergenaue Zeichenbefehle für die zusätzlichen Designs.
 */
window.CronoDesigns = (function() {
  'use strict';

  const styles = ['midcentury', 'bauhaus', 'gantt', 'zen', 'kursbuch'];
  const modes = ['wochenagenda', 'notizatelier', 'fokus'];
  const printLayout = state => state.headerHeightMm != null || modes.includes(state.designStyle);
  const active = state => printLayout(state) || styles.includes(state.designStyle);
  const fontKey = state => printLayout(state) ? state.fontFamily ?? 'sans' : state.themeKey &&
    (!window.CronoThemes || window.CronoThemes.isValidKey(state.themeKey))
    ? state.fontFamily
    : state.designStyle === 'gantt' || state.designStyle === 'kursbuch' ? 'mono' : 'sans';

  function contrastText(background, preferred) {
    const rgb = /^#([0-9a-f]{6})$/i.exec(background || '');
    if (!rgb) return preferred || '#000000';
    const channels = rgb[1].match(/../g).map(value => {
      const channel = parseInt(value, 16) / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
    const blackContrast = (luminance + 0.05) / 0.05;
    const whiteContrast = 1.05 / (luminance + 0.05);
    if (preferred) {
      const match = /^#([0-9a-f]{6})$/i.exec(preferred);
      if (match) {
        const preferredChannels = match[1].match(/../g).map(value => {
          const channel = parseInt(value, 16) / 255;
          return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
        });
        const preferredLuminance = 0.2126 * preferredChannels[0] +
          0.7152 * preferredChannels[1] + 0.0722 * preferredChannels[2];
        const contrast = (Math.max(luminance, preferredLuminance) + 0.05) /
          (Math.min(luminance, preferredLuminance) + 0.05);
        if (contrast >= 4.5) return preferred;
      }
    }
    return blackContrast >= whiteContrast ? '#000000' : '#ffffff';
  }

  function moonCommands(phase, x, y, radius, opacity, background, paper = '#ffffff') {
    const alpha = Math.max(0, Math.min(1, Number.isFinite(opacity) ? opacity : 0.89));
    if (!alpha) return [];
    const baseColor = background
      ? window.CronoGeometry.flattenColor(background, paper)
      : window.CronoGeometry.flattenColor(paper);
    const base = /^#([0-9a-f]{6})$/i.exec(baseColor);
    const channels = base[1].match(/../g).map((value, i) =>
      Math.round(parseInt(value, 16) * (1 - alpha) + [71, 85, 105][i] * alpha));
    const color = `#${channels.map(value => value.toString(16).padStart(2, '0')).join('')}`;
    const commands = [{
      type: 'circle', x, y, r: radius, fill: phase === 'new',
      fillColor: color, strokeColor: color
    }];
    if (phase === 'first_quarter' || phase === 'last_quarter') {
      for (let dy = -radius + 0.1; dy < radius; dy += 0.2) {
        const dx = Math.sqrt(Math.max(0, radius * radius - dy * dy));
        commands.push({
          type: 'line', x1: phase === 'first_quarter' ? x - dx : x,
          x2: phase === 'first_quarter' ? x : x + dx,
          y1: y + dy, y2: y + dy, width: 0.2, strokeColor: color
        });
      }
    }
    return commands;
  }

  function shortenText(value, width, measure) {
    if (measure(value) <= width) return value;
    if (measure('…') > width) return '';
    const characters = Array.from(value);
    let lo = 0;
    let hi = characters.length;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      if (measure(characters.slice(0, mid).join('') + '…') <= width) lo = mid;
      else hi = mid - 1;
    }
    return characters.slice(0, lo).join('').trimEnd() + '…';
  }

  function dayContentOffset(top, bottom, rowTop, rowHeight, alignment, paddingMm = 2) {
    if (alignment !== 'top' && alignment !== 'bottom') return 0;
    const padding = Math.min(paddingMm, Math.max(0, (rowHeight - (bottom - top)) / 2));
    const min = rowTop + padding - top;
    const max = rowTop + rowHeight - padding - bottom;
    if (min > max) return 0;
    return alignment === 'top' ? min : max;
  }

  function monthCommands(state, geo, month, index, left) {
    if (printLayout(state)) return printMonthCommands(state, geo, month, index, left);
    const commands = [];
    const style = state.designStyle;
    const colors = window.CronoThemes
      ? window.CronoThemes.colorRoles(state)
      : {
        grid: state.colorGrid || '#000000',
        text: state.colorText || '#000000',
        header: {
          background: state.colorHeaderBg || state.paperColor || '#ffffff',
          text: state.colorHeaderText || state.colorText || '#000000'
        },
        saturday: {
          background: state.colorSaturdayBg || state.colorWeekendBg || state.paperColor || '#ffffff',
          text: state.colorSaturdayText || state.colorWeekendText || state.colorText || '#000000'
        },
        sunday: {
          background: state.colorSundayBg || state.colorWeekendBg || state.paperColor || '#ffffff',
          text: state.colorSundayText || state.colorWeekendText || state.colorText || '#000000'
        },
        highlight: state.colorSundayText || state.colorHeaderText || state.colorText || '#000000'
      };
    const gridColor = colors.grid;
    const textColor = colors.text;
    const headerBg = colors.header.background;
    const headerText = state.monthHeaderTextColor || colors.header.text;
    const highlight = colors.highlight;
    const metrics = geo.getMonthMetrics(index);
    const x = left + metrics.leftInsetMm;
    const w = metrics.dayColumnWidthMm;
    const h = geo.hDayMm;
    const fullWidth = metrics.contentWidthMm;
    const ganttGutter = Math.min(45, w * 0.55);
    const ganttDateWidth = Math.min(16, ganttGutter * 0.42);
    const ganttWeekWidth = Math.min(12, ganttGutter * 0.32);
    const ganttLaneWidth = (w - ganttGutter) / geo.subColumns;
    const line = (x1, y1, x2, y2, width = 0.15, dash = false) =>
      commands.push({ type: 'line', x1, y1, x2, y2, width, dash, strokeColor: gridColor });
    const rect = (rx, ry, rw, rh, fill = false, width = 0.15, fillColor = textColor) =>
      commands.push({ type: 'rect', x: rx, y: ry, w: rw, h: rh, fill, width, fillColor, strokeColor: gridColor });
    const text = (value, tx, ty, size, maxWidth, options = {}) =>
      commands.push({
        type: 'text', value: String(value), x: tx, y: ty, size,
        maxWidth: Math.max(0.1, maxWidth), textColor, ...options
      });
    const circle = (cx, cy, r, fill = false) =>
      commands.push({ type: 'circle', x: cx, y: cy, r, fill,
        fillColor: highlight, strokeColor: gridColor });
    const daySize = Math.min(5 * (state.fontDayScale || 1), h * 0.55, w * 0.16);
    const headerSize = Math.min(5.5 * (state.fontHeaderScale || 1) * (state.monthHeaderTextSize || 1), h * 0.65);
    const weekSize = daySize * 0.75 * (state.calendarWeekTextSize || 1);
    const headerY = h * (style === 'gantt' ? 0.35 : 0.52);
    if (style === 'midcentury') rect(x, 0, fullWidth, h, true, 0.15, headerBg);
    let headerTitle = month.label.toUpperCase();
    if (state.headerStyle === 'titlecase') headerTitle = month.label;
    else if (state.headerStyle === 'numbered') headerTitle = `${month.monthNumber} · ${month.monthName.toUpperCase()} ${month.year}`;
    const leftHeader = state.headerAlign === 'left' || (state.headerAlign == null && style === 'bauhaus');
    text(headerTitle, leftHeader ? x + 2 : x + fullWidth / 2,
      headerY, headerSize, fullWidth - 4,
      {
        align: leftHeader ? 'left' : 'center',
        bold: style !== 'zen',
        textColor: state.monthHeaderTextColor || (style === 'midcentury' ? contrastText(headerBg, headerText) : headerText)
      });

    if (style === 'gantt') {
      for (let col = 0; col < geo.dayColumns; col++) {
        const cx = x + col * w;
        const labels = ['PROJEKTE', 'MATERIAL', 'TERMINE', 'NOTIZEN'];
        for (let i = 0; i < geo.subColumns; i++) {
          const label = ganttLaneWidth >= 22 && labels[i] ? labels[i] : String(i + 1);
          text(label, cx + ganttGutter + ganttLaneWidth * (i + 0.5), h * 0.78,
            Math.min(3.75, h * 0.375), ganttLaneWidth - 1, { align: 'center' });
        }
        for (let i = 0; i <= geo.subColumns; i++) {
          const laneX = cx + ganttGutter + i * ganttLaneWidth;
          line(laneX, h, laneX, geo.hVisibleMm, state.lineGrid);
        }
      }
    }

    month.days.forEach((day, i) => {
      if (!day.isValid) return;
      const pos = geo.getDayPosition(i + 1);
      const cx = x + pos.column * w;
      const y = (pos.row + 1) * h;
      const cy = y + h / 2;
      const weekend = day.isSaturday || day.isSunday;
      const strip = Math.min(style === 'kursbuch' ? 22 : 19, w * 0.38);
      const date = String(day.dayNum).padStart(2, '0');
      const dayTextColor = day.isSunday
        ? colors.sunday.text
        : day.isSaturday
          ? colors.saturday.text
          : textColor;
      let detailStart = strip + 1;
      let detailEnd = style === 'gantt' ? ganttGutter : w;
      const weekOnRight = state.calendarWeekPosition === 'right' && state.showKW && day.isoWeek;

      if (style === 'midcentury') {
        line(cx, y, cx + w, y, 0.25 * 25.4 / 72);
        text(date + ' ' + day.dayName, cx + 2, cy, daySize, strip - 3, { textColor: dayTextColor });
        if (state.showKW && day.isoWeek) {
          const r = Math.min(3.75, h * 0.375, Math.max(0.1, (w - strip - 1) / 2));
          const weekX = weekOnRight ? cx + detailEnd - r - 1 : cx + strip + r;
          circle(weekX, cy, r);
          text(day.isoWeek, weekX, cy, Math.min(weekSize, r), 2 * r - 0.3, { align: 'center', textColor: state.calendarWeekTextColor || textColor });
          if (weekOnRight) detailEnd -= 2 * r + 2;
          else detailStart = strip + 2 * r + 1;
        }
        if (day.dayNum === 1) {
          const arrowEnd = weekOnRight ? detailEnd - 1 : w - 1;
          line(cx + arrowEnd - 3, cy, cx + arrowEnd, cy);
          line(cx + arrowEnd, cy, cx + arrowEnd - 1, cy - 1);
          line(cx + arrowEnd, cy, cx + arrowEnd - 1, cy + 1);
          if (weekOnRight) detailEnd -= 4;
        }
      } else if (style === 'bauhaus') {
        const weekendBg = day.isSunday ? colors.sunday.background : colors.saturday.background;
        if (weekend) rect(cx, y, strip, h, true, 0.15, weekendBg);
        text(date, cx + 1.5, cy, daySize, strip * 0.4, {
          bold: true,
          textColor: weekend ? contrastText(weekendBg, dayTextColor) : dayTextColor
        });
        text(day.dayName.toUpperCase().split('').join(' '), cx + strip * 0.48, cy,
          daySize, strip * 0.48, {
            textColor: weekend ? contrastText(weekendBg, dayTextColor) : dayTextColor
          });
      } else if (style === 'gantt') {
        text(date + ' ' + day.dayName, cx + 1, cy, daySize, ganttDateWidth - 2, { textColor: dayTextColor });
        detailStart = ganttDateWidth + 1;
        if (state.showKW && day.isoWeek && !weekOnRight) {
          text('KW ' + day.isoWeek, cx + detailStart, cy, weekSize,
            ganttWeekWidth - 1, { textColor: state.calendarWeekTextColor || textColor });
          detailStart += ganttWeekWidth;
        }
        if (day.dayName === 'Mo') {
          line(cx, y, cx + w, y, Math.max(0.2, (state.lineGrid ?? 0.15) * 1.5));
          for (let n = 0; n < geo.subColumns; n++) {
            const size = Math.min(1.5, h * 0.2, ganttLaneWidth * 0.2);
            rect(cx + ganttGutter + ganttLaneWidth * (n + 0.5) - size / 2, y - size / 2, size, size);
          }
        }
      } else if (style === 'zen') {
        line(cx, y, cx + w, y, 0.08, true);
        if (day.isSunday || (day.events || []).some(event => event.type === 'public') ||
            (day.holiday && day.holiday.type === 'public')) circle(cx + 2, cy, 0.45, true);
        text(date + ' ' + day.dayName, cx + 4, cy, daySize, strip - 4, { textColor: dayTextColor });
      } else {
        line(cx, y, cx + w, y, 0.18);
        if (day.dayName === 'Mo') line(cx, y + Math.min(0.7, h * 0.1), cx + w, y + Math.min(0.7, h * 0.1), 0.18);
        const utc = Date.UTC(month.year, Number(month.monthNumber) - 1, day.dayNum);
        const ordinal = Math.floor((utc - Date.UTC(month.year, 0, 1)) / 86400000) + 1;
        const counterWidth = Math.min(8, w * 0.15);
        line(cx + counterWidth, y, cx + counterWidth, y + h);
        text(String(ordinal).padStart(3, '0'), cx + counterWidth / 2, cy, daySize, counterWidth - 1, { align: 'center' });
        text(date + ' ' + day.dayName, cx + counterWidth + 1, cy, daySize,
          strip - counterWidth - 1, { textColor: dayTextColor });
      }

      if (state.showKW && day.isoWeek && !weekOnRight && style !== 'midcentury' && style !== 'gantt' && w - strip > 20) {
        text('KW ' + day.isoWeek, cx + strip + 1, cy, weekSize, 9, { textColor: state.calendarWeekTextColor || textColor });
        detailStart += 10;
      }
      if (weekOnRight && style !== 'midcentury') {
        const weekWidth = Math.min(style === 'gantt' ? ganttWeekWidth : 10, Math.max(0, detailEnd - detailStart - 1));
        if (weekWidth > 1) {
          text('KW ' + day.isoWeek, cx + detailEnd - 1, cy, weekSize, weekWidth - 1,
            { align: 'right', shorten: true, textColor: state.calendarWeekTextColor || textColor });
          detailEnd -= weekWidth;
        }
      }
      const hasTitle = day.holiday && day.holiday.title;
      if (state.showMoon && day.moonPhase && detailEnd - detailStart > (style === 'gantt' && hasTitle ? 14 : 9)) {
        const r = Math.min(1.2, h * 0.2);
        const mx = cx + detailStart + r;
        commands.push(...moonCommands(day.moonPhase.type, mx, cy, r, state.moonOpacity, state.paperColor));
        detailStart += 2 * r + 1;
      }
      if (hasTitle && detailEnd - detailStart > 8) {
        text(day.holiday.title, cx + detailEnd - 2, cy,
          daySize * 0.85, detailEnd - detailStart - 2, { align: 'right', shorten: style === 'gantt' });
      }
    });
    return commands;
  }

  function printTools(state, commands) {
    const font = fontKey(state);
    const measure = (value, size, bold) => window.CronoFonts.measureTextMm(value, size, font, bold);
    const text = (value, x, centerY, size, maxWidth, options = {}) => {
      if (maxWidth <= 0) return;
      const fitted = shortenText(String(value), maxWidth, value => measure(value, size, options.bold).width);
      if (!fitted) return;
      const bounds = measure(fitted, size, options.bold);
      commands.push({
        type: 'text', value: fitted, x, y: centerY + (bounds.ascent - bounds.descent) / 2,
        size, maxWidth, textColor: state.colorText || '#0f172a',
        baseline: true, bounds, ...options
      });
    };
    const line = (x1, y1, x2, y2, width = state.lineGrid ?? 0.15, options = {}) =>
      commands.push({ type: 'line', x1, y1, x2, y2, width, strokeColor: state.colorGrid || '#94a3b8', ...options });
    const rect = (x, y, w, h, options = {}) => commands.push({
      type: 'rect', x, y, w, h, width: state.lineGrid ?? 0.15,
      strokeColor: state.colorGrid || '#94a3b8', ...options
    });
    return { text, line, rect, measure };
  }

  function printMonthCommands(state, geo, month, index, left) {
    const commands = [];
    const { text, line, rect, measure } = printTools(state, commands);
    const m = geo.getMonthMetrics(index);
    const x = left + m.leftInsetMm;
    const width = m.contentWidthMm;
    const h = geo.hDayMm;
    const top = geo.daysTopMm;
    const style = state.designStyle;
    const lanes = style === 'gantt' || (style === 'classic' && geo.subColumns > 1);
    const listWidth = m.listWidthMm / geo.dayColumns;
    const dateWidth = m.dateWidthMm;
    const gutter = m.planningLeftMm;
    const laneWidth = m.laneWidthMm;
    const daySize = Math.max(12 * 25.4 / 72, Math.min(5.75, 5 * (state.fontDayScale ?? 1), h * 0.55));
    const detailSize = 10 * 25.4 / 72;
    const weekSize = Math.max(detailSize, Math.min(detailSize * (state.calendarWeekTextSize ?? 1), h * 0.5));
    const headerSize = Math.max(16 * 25.4 / 72,
      Math.min(8, 5.7 * (state.fontHeaderScale ?? 1) * (state.monthHeaderTextSize ?? 1)));
    let title = month.label.toUpperCase();
    if (state.headerStyle === 'titlecase') title = month.label;
    if (state.headerStyle === 'numbered') title = `${month.monthNumber} · ${month.monthName.toUpperCase()} ${month.year}`;
    const headerBounds = measure(title, headerSize, true);
    const headerCenter = top / 2;
    const headerBg = state.colorHeaderBg || state.paperColor || '#ffffff';
    if (headerBg !== '#ffffff') rect(x, 0, width, top, { fill: true, fillColor: headerBg, width: 0 });
    text(title, state.headerAlign === 'left' ? x + 2 : x + width / 2,
      headerCenter, headerSize, width - 4, {
        bold: true, align: state.headerAlign === 'left' ? 'left' : 'center',
        textColor: contrastText(window.CronoGeometry.flattenColor(headerBg, state.paperColor || '#ffffff'),
          state.monthHeaderTextColor || state.colorHeaderText || state.colorText),
        role: 'month'
      });
    const headerGap = (top - headerBounds.ascent - headerBounds.descent) / 2;
    if (headerGap < (lanes || m.notesWidthMm ? 6 : 1)) {
      throw new Error('Die Kopfzone ist für die gewählte Schriftgröße zu niedrig. Bitte die Kopfzone vergrößern.');
    }
    line(x, top, x + width, top, Math.max(0.2, state.lineGrid ?? 0.15));
    if (lanes) {
      for (let col = 0; col < geo.dayColumns; col++) {
        const cx = x + col * listWidth;
        for (let n = 0; n < geo.subColumns; n++) {
          text(`${style === 'gantt' ? 'SPUR' : 'PERSON'} ${n + 1}`,
            cx + gutter + (n + 0.5) * laneWidth, top - 3, detailSize, laneWidth - 2,
            { align: 'center', role: 'lane' });
        }
        for (let n = 0; n <= geo.subColumns; n++) {
          line(cx + gutter + n * laneWidth, top, cx + gutter + n * laneWidth, geo.hVisibleMm,
            state.lineGrid ?? 0.15, { role: 'lane-boundary' });
        }
      }
    }
    if (m.notesWidthMm) {
      const nx = x + m.listWidthMm;
      line(nx, top, nx, geo.hVisibleMm, Math.max(0.25, state.lineGrid ?? 0.15), { role: 'notes-boundary' });
      text('MONATSNOTIZEN', nx + 2, top - 3, detailSize, m.notesWidthMm - 4, { role: 'notes' });
      for (let y = top + 10; y < geo.hVisibleMm - 1; y += 10) {
        line(nx + 2, y, x + width - 2, y, state.lineGrid, { role: 'notes-line' });
      }
    }
    const validDays = month.days.filter(day => day.isValid);
    if (style === 'wochenagenda') {
      for (let i = 0; i < validDays.length;) {
        const start = validDays[i];
        const week = window.CronoGeometry.getISOWeek(new Date(month.year, Number(month.monthNumber) - 1, start.dayNum));
        let end = i + 1;
        while (end < validDays.length && validDays[end].dayName !== 'Mo') end++;
        const y1 = geo.getDayTopMm(start.dayNum);
        const y2 = geo.getDayTopMm(validDays[end - 1].dayNum) + h;
        line(x + m.weekWidthMm - 1, y1 + 1, x + m.weekWidthMm - 1, y2 - 1, 0.25, { role: 'week-bracket' });
        line(x + m.weekWidthMm - 3, y1 + 1, x + m.weekWidthMm - 1, y1 + 1, 0.25);
        line(x + m.weekWidthMm - 3, y2 - 1, x + m.weekWidthMm - 1, y2 - 1, 0.25);
        if (state.showKW) text(`KW ${week}`, x + 1, (y1 + y2) / 2, weekSize, m.weekWidthMm - 5,
          { role: 'week', textColor: state.calendarWeekTextColor || state.colorText });
        i = end;
      }
    }
    for (const day of validDays) {
      const pos = geo.getDayPosition(day.dayNum);
      const cx = x + pos.column * listWidth;
      const y = geo.getDayTopMm(day.dayNum);
      const cy = y + h / 2;
      const dateX = cx + m.weekWidthMm;
      const background = day.holiday?.color || (day.isSunday ? state.colorSundayBg || state.colorWeekendBg
        : day.isSaturday ? state.colorSaturdayBg || state.colorWeekendBg : null);
      if (background) {
        // Flatten once so overlapping accents cannot accumulate beyond the selected tint.
        commands.unshift({ type: 'rect', x: dateX, y, w: listWidth - m.weekWidthMm, h,
          fill: true, fillColor: window.CronoGeometry.flattenColor(background, state.paperColor || '#ffffff'), width: 0 });
      }
      const bg = background ? window.CronoGeometry.flattenColor(background, state.paperColor || '#ffffff') : state.paperColor || '#ffffff';
      const dayColor = contrastText(bg, day.isSunday ? state.colorSundayText : day.isSaturday ? state.colorSaturdayText : state.colorText);
      const isWeekStart = day.dayName === 'Mo';
      line(dateX, y + h, cx + listWidth, y + h, state.lineGrid ?? 0.15,
        { dash: style === 'zen', role: 'day-line' });
      if (isWeekStart) line(dateX, y, cx + listWidth, y,
        Math.max(0.25, state.lineGrid ?? 0.15), { role: 'week-boundary' });
      const contentStart = commands.length;
      const label = `${String(day.dayNum).padStart(2, '0')} ${day.dayName}`;
      const padding = style === 'classic'
        ? window.CronoGeometry.dayCellPaddingMm(state, lanes ? Math.min(gutter, listWidth) : listWidth,
          measure(label, daySize, false).width)
        : 2;
      if (style === 'kursbuch') {
        const ordinal = Math.floor((Date.UTC(month.year, Number(month.monthNumber) - 1, day.dayNum) - Date.UTC(month.year, 0, 1)) / 86400000) + 1;
        text(String(ordinal).padStart(3, '0'), dateX + 1, cy, detailSize, 8, { role: 'ordinal' });
      }
      const hasEvent = !!day.holiday?.title;
      text(label, dateX + (style === 'kursbuch' ? 10 : padding), lanes && hasEvent ? y + h * 0.28 : cy,
        daySize, style === 'classic' ? Math.min(dateWidth - padding - 1, listWidth - 2 * padding)
          : dateWidth - (style === 'kursbuch' ? 11 : 3),
        { bold: style === 'midcentury', role: 'day', textColor: dayColor });
      const dayCommand = commands[commands.length - 1];
      let occupiedEnd = dayCommand.role === 'day' ? dayCommand.x + dayCommand.bounds.width : dateX + padding;
      let detailStart = cx + gutter + 1;
      let detailEnd = cx + (style === 'classic' && lanes ? Math.min(gutter, listWidth) : lanes ? gutter : listWidth) - padding;
      if (state.showKW && day.isoWeek && style !== 'wochenagenda') {
        const weekOnRight = state.calendarWeekPosition === 'right';
        const weekWidth = Math.min(14, Math.max(0, detailEnd - (lanes ? cx + dateWidth : detailStart)));
        text(`KW ${day.isoWeek}`, weekOnRight ? detailEnd : lanes ? cx + dateWidth : detailStart,
          lanes && hasEvent ? y + h * 0.28 : cy, weekSize, weekWidth,
          { align: weekOnRight ? 'right' : 'left', role: 'week',
            textColor: contrastText(bg, state.calendarWeekTextColor || state.colorText) });
        if (!lanes) {
          if (weekOnRight) detailEnd -= weekWidth + 1;
          else {
            const weekCommand = commands[commands.length - 1];
            if (weekCommand.role === 'week') occupiedEnd = Math.max(occupiedEnd, weekCommand.x + weekCommand.bounds.width);
            detailStart += weekWidth + 1;
          }
        }
      }
      if (style === 'fokus') {
        const box = Math.min(4, h - 2);
        rect(detailStart, cy - box / 2, box, box, { role: 'checkbox' });
        occupiedEnd = Math.max(occupiedEnd, detailStart + box);
        detailStart += box + 3;
        line(detailStart, y + h - 1.5, cx + listWidth - 2, y + h - 1.5, state.lineGrid, { role: 'writing' });
      }
      if (!lanes) {
        detailStart = style === 'classic' && !state.showMoon
          ? occupiedEnd + 2
          : Math.max(detailStart, occupiedEnd + 4);
        if (state.showMoon && day.moonPhase && detailStart <= detailEnd) {
          commands.push(...moonCommands(day.moonPhase.type, detailStart - 2.2, cy, 1.2, state.moonOpacity, background, state.paperColor)
            .map(command => ({ ...command, role: 'moon' })));
        }
      }
      if (hasEvent) {
        const eventTitle = day.events?.length > 1 ? `[${day.events.length}] ${day.holiday.title}` : day.holiday.title;
        text(eventTitle, lanes ? cx + padding : detailStart, lanes ? y + h * 0.78 : cy,
          detailSize, lanes ? (style === 'classic' ? Math.min(gutter, listWidth) - 2 * padding : gutter - 4) : detailEnd - detailStart,
          { role: 'event', textColor: contrastText(bg, day.holiday.textColor || state.colorText) });
      }
      if (style === 'classic' && state.dayContentAlignment && state.dayContentAlignment !== 'center') {
        const content = commands.slice(contentStart).filter(command =>
          ['day', 'week', 'event', 'moon'].includes(command.role));
        const bounds = content.map(command => {
          if (command.type === 'text') return [command.y - command.bounds.ascent, command.y + command.bounds.descent];
          if (command.type === 'circle') return [command.y - command.r, command.y + command.r];
          return [Math.min(command.y1, command.y2), Math.max(command.y1, command.y2)];
        });
        if (bounds.length) {
          const offset = dayContentOffset(Math.min(...bounds.map(bound => bound[0])),
            Math.max(...bounds.map(bound => bound[1])), y, h, state.dayContentAlignment, padding);
          content.forEach(command => {
            if (command.type === 'line') { command.y1 += offset; command.y2 += offset; }
            else command.y += offset;
          });
        }
      }
      if (!lanes && style !== 'fokus' && !hasEvent) {
        for (let n = 1; n <= (state.guideLinesCount ?? 0); n++) {
          const gy = y + h * n / ((state.guideLinesCount ?? 0) + 1);
          line(cx + gutter + 1, gy, cx + listWidth - 2, gy, state.lineGrid,
            { dash: state.guideLinesStyle === 'solid' ? false : state.guideLinesStyle || 'dashed', role: 'guide' });
        }
      }
    }
    if (geo.dayColumns === 2) line(x + listWidth, top, x + listWidth, geo.hVisibleMm, state.lineGrid);
    return commands;
  }

  function bufferCommands(state, geo, side) {
    const commands = [];
    const { text, line, rect } = printTools(state, commands);
    const width = side === 'left' ? geo.leadInMm : geo.leadOutMm;
    const x = side === 'left' ? 0 : geo.lTotalMm - width;
    const content = side === 'left' ? state.pufferLeftContent : state.pufferRightContent;
    const detail = 10 * 25.4 / 72;
    const header = 16 * 25.4 / 72;
    if (content === 'title') {
      text(state.bannerCustomTitle || `CRONOSCROLL ${state.year}`, x + width / 2, geo.hVisibleMm / 2 - 5,
        header, width - 10, { bold: true, align: 'center', role: 'buffer-title' });
      text('14-Monate-Endlosbanner', x + width / 2, geo.hVisibleMm / 2 + 5, detail, width - 10, { align: 'center' });
    } else if (content === 'notes') {
      text('NOTIZEN', x + 5, 12, header, width - 10, { bold: true });
      for (let y = 25; y < geo.hVisibleMm - 4; y += 9) {
        rect(x + 5, y - 4, 4, 4);
        line(x + 12, y, x + width - 5, y);
      }
    } else if (content === 'year_overview') {
      text(`JAHRESÜBERSICHT ${state.year}`, x + width / 2, 10, header, width - 10, { bold: true, align: 'center' });
      const cellW = (width - 10) / 3;
      const cellH = (geo.hVisibleMm - 25) / 4;
      for (let month = 0; month < 12; month++) {
        const mx = x + 5 + (month % 3) * cellW;
        const my = 25 + Math.floor(month / 3) * cellH;
        text(window.CronoHolidays.MONTH_NAMES[month], mx, my, header, cellW - 3, { bold: true, role: 'overview-month' });
        const offset = (new Date(state.year, month, 1).getDay() + 6) % 7;
        const count = new Date(state.year, month + 1, 0).getDate();
        for (let d = 1; d <= count; d++) {
          const slot = offset + d - 1;
          text(d, mx + (slot % 7) * cellW / 7, my + 10 + Math.floor(slot / 7) * 7,
            12 * 25.4 / 72, cellW / 7 - 0.5, { role: 'overview-day' });
        }
      }
    }
    return commands;
  }

  const lineDash = c => !c.dash ? [] : c.dash === 'dashed' ? [1.2, 0.8] : [0.2, 0.8];

  function drawCanvas(ctx, commands, scale, font) {
    ctx.save();
    ctx.fontKerning = 'none';
    ctx.textBaseline = 'middle';
    commands.forEach(c => {
      ctx.strokeStyle = c.strokeColor || '#000000';
      ctx.fillStyle = c.fillColor || (c.white ? '#ffffff' : '#000000');
      ctx.lineWidth = (c.width ?? 0.15) * scale;
      ctx.setLineDash(lineDash(c).map(value => value * scale));
      if (c.type === 'line') {
        ctx.beginPath(); ctx.moveTo(c.x1 * scale, c.y1 * scale);
        ctx.lineTo(c.x2 * scale, c.y2 * scale); ctx.stroke();
      } else if (c.type === 'rect') {
        if (c.fill) ctx.fillRect(c.x * scale, c.y * scale, c.w * scale, c.h * scale);
        else ctx.strokeRect(c.x * scale, c.y * scale, c.w * scale, c.h * scale);
      } else if (c.type === 'circle') {
        ctx.beginPath(); ctx.arc(c.x * scale, c.y * scale, c.r * scale, 0, 2 * Math.PI);
        if (c.fill) ctx.fill(); else ctx.stroke();
      } else {
        ctx.textBaseline = c.baseline ? 'alphabetic' : 'middle';
        ctx.font = `${c.bold ? 'bold ' : ''}${c.size * scale}px ${font}`;
        ctx.textAlign = c.align || 'left';
        ctx.fillStyle = c.textColor || (c.white ? '#ffffff' : '#000000');
        if (c.baseline) {
          ctx.fillText(c.value, c.x * scale, c.y * scale);
        } else if (c.shorten) {
          const value = shortenText(c.value, c.maxWidth * scale, text => ctx.measureText(text).width);
          if (value) ctx.fillText(value, c.x * scale, c.y * scale);
        } else {
          ctx.fillText(c.value, c.x * scale, c.y * scale, Math.max(0.1, c.maxWidth * scale));
        }
      }
    });
    ctx.restore();
  }

  function hexRgb(hex, background = '#ffffff') {
    const match = /^#([0-9a-f]{6})$/i.exec(window.CronoGeometry.flattenColor(hex || '#000000', background));
    if (!match) return [0, 0, 0];
    return match[1].match(/../g).map(channel => parseInt(channel, 16));
  }

  function drawPdf(doc, commands, font, background = '#ffffff') {
    commands.forEach(c => {
      const stroke = hexRgb(c.strokeColor || '#000000', background);
      doc.setDrawColor(...stroke);
      doc.setLineWidth(c.width ?? 0.15);
      doc.setLineDashPattern(lineDash(c), 0);
      if (c.type === 'line') doc.line(c.x1, c.y1, c.x2, c.y2);
      else if (c.type === 'rect') {
        doc.setFillColor(...hexRgb(c.fillColor || '#000000', background));
        doc.rect(c.x, c.y, c.w, c.h, c.fill ? 'F' : 'D');
      } else if (c.type === 'circle') {
        doc.setFillColor(...hexRgb(c.fillColor || '#000000', background));
        doc.circle(c.x, c.y, c.r, c.fill ? 'F' : 'D');
      } else {
        doc.setTextColor(...hexRgb(c.textColor || (c.white ? '#ffffff' : '#000000'), background));
        doc.setFont(font, c.bold ? 'bold' : 'normal');
        let size = c.size * 72 / 25.4;
        doc.setFontSize(size);
        const value = c.shorten ? shortenText(c.value, c.maxWidth, text => doc.getTextWidth(text)) : c.value;
        if (!c.shorten && !c.baseline) {
          const width = doc.getTextWidth(value);
          if (width > c.maxWidth) { size *= c.maxWidth / width; doc.setFontSize(size); }
        }
        if (value) doc.text(value, c.x, c.y + (c.baseline ? 0 : size * 25.4 / 72 * 0.35), { align: c.align || 'left' });
      }

    });
    doc.setLineDashPattern([], 0);
  }

  function escapeXml(value) {
    return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  }

  function svgCommands(commands, font) {
    return commands.map(c => {
      if (c.type === 'line') return `<line x1="${c.x1}" y1="${c.y1}" x2="${c.x2}" y2="${c.y2}" stroke="${c.strokeColor || '#000'}" stroke-width="${c.width}"${c.dash ? ` stroke-dasharray="${lineDash(c).join(' ')}"` : ''}/>`;
      if (c.type === 'rect') return `<rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" fill="${c.fill ? c.fillColor || '#000' : 'none'}" stroke="${c.strokeColor || '#000'}" stroke-width="${c.width}"/>`;
      if (c.type === 'circle') return `<circle cx="${c.x}" cy="${c.y}" r="${c.r}" fill="${c.fill ? c.fillColor || '#000' : 'none'}" stroke="${c.strokeColor || '#000'}" stroke-width="0.15"/>`;
      const anchor = c.align === 'center' ? 'middle' : c.align === 'right' ? 'end' : 'start';
      if (c.baseline) return `<text x="${c.x}" y="${c.y}" text-anchor="${anchor}" style="font-family:'${escapeXml(font)}';font-kerning:none" font-size="${c.size}" font-weight="${c.bold ? 'bold' : 'normal'}" fill="${c.textColor || '#000'}">${escapeXml(c.value)}</text>`;
      const clipX = c.x - (c.align === 'center' ? c.maxWidth / 2 : c.align === 'right' ? c.maxWidth : 0);
      return `<svg x="${clipX}" y="${c.y - c.size}" width="${Math.max(0.1, c.maxWidth)}" height="${c.size * 2}" viewBox="0 0 ${Math.max(0.1, c.maxWidth)} ${c.size * 2}" overflow="hidden"><text x="${c.x - clipX}" y="${c.size * 1.35}" text-anchor="${anchor}" style="font-family:'${escapeXml(font)}'" font-size="${c.size}" font-weight="${c.bold ? 'bold' : 'normal'}" fill="${c.textColor || (c.white ? '#fff' : '#000')}">${escapeXml(c.value)}</text></svg>`;
    });
  }

  return { styles, modes, printLayout, active, fontKey, monthCommands, bufferCommands, moonCommands, dayContentOffset, drawCanvas, drawPdf, svgCommands };
})();
