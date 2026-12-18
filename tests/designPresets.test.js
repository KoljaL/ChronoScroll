const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const context = { window: {}, atob };
vm.createContext(context);
for (const file of ['geometry.js', 'holidays.js', 'themePresets.js', 'embeddedFonts.js', 'fontManager.js', 'designPresets.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', file), 'utf8'), context);
}
const { CronoGeometry: geometry, CronoHolidays: holidays, CronoDesigns: designs } = context.window;
const state = {
  year: 2028, bVisible: 42, hVisible: 32, pufferLeft: 15, pufferRight: 15,
  monthLayout: 'single', subColumns: 1, fontDayScale: 1, fontHeaderScale: 1,
  showKW: true, showMoon: false
};
const months = holidays.get14MonthsData(2028, [
  { title: 'Feiertag & Fest', start: '2028-02-29', end: '2028-02-29', type: 'public', color: '#ff0000' }
]);

test('moon shapes share the selected opacity and disappear at zero opacity', () => {
  const transparent = designs.moonCommands('new', 10, 20, 1, 0, '#ffffff');
  assert.equal(transparent.length, 0);
  const opaque = designs.moonCommands('new', 10, 20, 1, 1, '#ffffff');
  assert.equal(opaque[0].fillColor, '#475569');
  const half = designs.moonCommands('first_quarter', 10, 20, 1, 0.5, '#ffffff');
  assert.equal(half[0].strokeColor, '#a3aab4');
  assert.ok(half.some(command => command.type === 'line'));
  assert.ok(designs.svgCommands(half, 'sans').join('').includes('#a3aab4'));
  const coloredPaper = designs.moonCommands('new', 10, 20, 1, 0.5, '#ff000080', '#0000ff');
  assert.equal(coloredPaper[0].fillColor, '#642b74');
});

test('only classic print layouts move event text left when moon phases are disabled', () => {
  const month = {
    ...months[2],
    days: [{ dayNum: 1, dayName: 'Mo', isValid: true, isoWeek: 9,
      moonPhase: { type: 'new' }, holiday: { title: 'Sehr langer Feiertag mit weiteren Terminen' } }]
  };
  for (const designStyle of ['classic', 'midcentury', 'bauhaus', 'gantt', 'zen', 'kursbuch', 'notizatelier', 'fokus']) {
    for (const calendarWeekPosition of ['left', 'right']) {
      const current = { ...state, bVisible: 42, headerHeightMm: 24, fontFamily: 'sans',
        designStyle, calendarWeekPosition, showMoon: true };
      const geo = geometry.calculate(current);
      const withMoon = designs.monthCommands(current, geo, month, 2, 0);
      const withoutMoon = designs.monthCommands({ ...current, showMoon: false }, geo, month, 2, 0);
      const noPhase = designs.monthCommands(current, geo,
        { ...month, days: [{ ...month.days[0], moonPhase: null }] }, 2, 0);
      const week = withMoon.find(c => c.role === 'week');
      const event = withMoon.find(c => c.role === 'event');
      const previous = withoutMoon.find(c => c.role === 'event');
      assert.ok(week && event && previous, `${designStyle} ${calendarWeekPosition}`);
      if (designStyle === 'classic') assert.ok(previous.x < event.x, `${designStyle} ${calendarWeekPosition}`);
      else assert.equal(event.x, previous.x, `${designStyle} ${calendarWeekPosition}`);
      if (designStyle === 'classic') {
        const day = withoutMoon.find(c => c.role === 'day');
        const weekOff = withoutMoon.find(c => c.role === 'week');
        const lastLeft = calendarWeekPosition === 'left' ? weekOff : day;
        assert.ok(previous.x - (lastLeft.x + lastLeft.bounds.width) >= 2 - 1e-9);
      }
      assert.equal(noPhase.find(c => c.role === 'event').x, event.x, `${designStyle} ${calendarWeekPosition}`);
      assert.equal(week.align, calendarWeekPosition);
      if (designStyle !== 'gantt') {
        const moon = withMoon.find(c => c.type === 'circle');
        const day = withMoon.find(c => c.role === 'day');
        assert.ok(moon, designStyle);
        assert.ok(day.x + day.bounds.width <= moon.x - moon.r, designStyle);
        assert.ok(moon.x + moon.r <= event.x, designStyle);
        if (calendarWeekPosition === 'left') assert.ok(week.x + week.bounds.width <= moon.x - moon.r, designStyle);
        assert.ok(event.x + event.bounds.width <= (calendarWeekPosition === 'right' ? week.x - week.bounds.width : geo.getMonthMetrics(2).listWidthMm) + 1e-9, designStyle);
      }
    }
  }
});

test('weekly agenda keeps its week brackets regardless of position setting', () => {
  const current = { ...state, designStyle: 'wochenagenda', headerHeightMm: 24, fontFamily: 'sans' };
  const geo = geometry.calculate(current);
  const weeks = position => designs.monthCommands({ ...current, calendarWeekPosition: position }, geo, months[2], 2, 0)
    .filter(c => c.role === 'week' || c.role === 'week-bracket');
  assert.deepEqual(weeks('left'), weeks('right'));
});

test('week position works in legacy designs and both day-column layouts', () => {
  const month = { ...months[2], days: [{
    dayNum: 1, dayName: 'Mo', isValid: true, isoWeek: 9,
    moonPhase: { type: 'new' }, holiday: { title: 'Feiertag' }
  }] };
  for (const designStyle of designs.styles) {
    for (const monthLayout of ['single', 'double']) {
      const current = { ...state, designStyle, monthLayout, showMoon: true };
      const geo = geometry.calculate(current);
      const commands = position => designs.monthCommands({ ...current, calendarWeekPosition: position }, geo, month, 2, 0);
      const week = list => list.find(c => c.type === 'text' && (c.value === 'KW 9' || c.value === '9'));
      const left = commands('left');
      const right = commands('right');
      assert.ok(week(right).x > week(left).x, `${designStyle} ${monthLayout}`);
      const event = right.find(c => c.type === 'text' && c.value === 'Feiertag');
      const moon = right.find(c => c.type === 'circle' && c.fill);
      if (event && moon && designStyle !== 'midcentury') {
        assert.ok(moon.x + moon.r <= event.x - event.maxWidth, `${designStyle} ${monthLayout}`);
      }
    }
  }
});

test('narrow split print rows keep week, moon and event in their own column', () => {
  const month = { ...months[2], days: [1, 16].map(dayNum => ({
    dayNum, dayName: 'Mo', isValid: true, isoWeek: 9, moonPhase: { type: 'new' },
    holiday: { title: 'Sehr langer Feiertagsname' }
  })) };
  for (const calendarWeekPosition of ['left', 'right']) {
    const current = { ...state, bVisible: 30, headerHeightMm: 24, fontFamily: 'sans',
      designStyle: 'classic', monthLayout: 'double', calendarWeekPosition, showMoon: true };
    const geo = geometry.calculate(current);
    const commands = designs.monthCommands(current, geo, month, 2, 0);
    const off = designs.monthCommands({ ...current, showMoon: false }, geo, month, 2, 0);
    for (let column = 0; column < 2; column++) {
      const start = column * geo.getMonthMetrics(2).listWidthMm / 2;
      const end = start + geo.getMonthMetrics(2).listWidthMm / 2;
      const pick = (list, role) => list.find(c => c.role === role && c.x >= start && c.x < end);
      const week = pick(commands, 'week');
      const event = pick(commands, 'event');
      const previous = pick(off, 'event');
      const moon = commands.find(c => c.type === 'circle' && c.x >= start && c.x < end);
      assert.ok(week && event && previous && moon);
      assert.ok(previous.x < event.x);
      assert.ok(moon.x - moon.r >= start && moon.x + moon.r <= event.x);
      assert.ok(event.x + event.bounds.width <= end);
      if (calendarWeekPosition === 'right') assert.ok(event.x + event.bounds.width <= week.x - week.bounds.width);
      else assert.ok(week.x + week.bounds.width <= moon.x - moon.r);
    }
  }
});

test('classic event text keeps at least 2 mm after the date when moon and week are disabled', () => {
  const month = { ...months[2], days: [1, 16].map(dayNum => ({
    dayNum, dayName: 'Di', isValid: true, holiday: { title: 'Feiertag' }
  })) };
  for (const monthLayout of ['single', 'double']) {
    const current = { ...state, headerHeightMm: 24, fontFamily: 'sans', designStyle: 'classic',
      monthLayout, showKW: false, showMoon: false };
    const geo = geometry.calculate(current);
    const commands = designs.monthCommands(current, geo, month, 2, 0);
    const days = commands.filter(c => c.role === 'day');
    const events = commands.filter(c => c.role === 'event');
    assert.equal(days.length, 2);
    assert.equal(events.length, 2);
    for (let i = 0; i < days.length; i++) {
      assert.ok(events[i].x - days[i].x - days[i].bounds.width >= 2 - 1e-9);
    }
  }
});

test('vertical padding is limited to the available space in a short row', () => {
  const top = 2.8;
  const bottom = 7.2;
  const rowHeight = 5;
  const topOffset = designs.dayContentOffset(top, bottom, 2.5, rowHeight, 'top');
  const bottomOffset = designs.dayContentOffset(top, bottom, 2.5, rowHeight, 'bottom');
  assert.ok(top + topOffset >= 2.5);
  assert.ok(bottom + bottomOffset <= 2.5 + rowHeight);
  assert.ok(topOffset <= 0 && bottomOffset >= 0);
});

test('classic cell padding uses the same horizontal and vertical distance', () => {
  const month = { ...months[2], days: [1, 16].map(dayNum => ({
    dayNum, dayName: 'Mo', isValid: true, isoWeek: 9, moonPhase: { type: 'new' },
    holiday: { title: 'Feiertag' }
  })) };
  for (const monthLayout of ['single', 'double']) {
    for (const subColumns of [1, 2]) {
      for (const padding of [0, 1.5, 4]) {
        const current = { ...state, hVisible: 100, bVisible: 60, headerHeightMm: 24,
          fontFamily: 'sans', designStyle: 'classic', monthLayout, subColumns, showMoon: true,
          calendarWeekPosition: 'right', dayCellPaddingMm: padding };
        const geo = geometry.calculate(current);
        const commands = alignment => designs.monthCommands({ ...current, dayContentAlignment: alignment }, geo, month, 2, 0)
          .filter(c => ['day', 'week', 'event', 'moon'].includes(c.role));
        const top = commands('top');
        const bottom = commands('bottom');
        for (const dayNum of [1, 16]) {
          const rowTop = geo.getDayTopMm(dayNum);
          const cellLeft = geo.getDayPosition(dayNum).column * geo.getMonthMetrics(2).listWidthMm / geo.dayColumns;
          const inCell = c => {
            const left = c.align === 'right' ? c.x - c.bounds.width : c.x;
            return left >= cellLeft && left < cellLeft + geo.getMonthMetrics(2).listWidthMm / geo.dayColumns &&
              c.y >= rowTop && c.y <= rowTop + geo.hDayMm;
          };
          const topCell = top.filter(inCell);
          const bottomCell = bottom.filter(inCell);
          const date = topCell.find(c => c.role === 'day');
          assert.ok(date);
          assert.ok(Math.abs(date.x - cellLeft - padding) < 1e-8);
          const upper = Math.min(...topCell.map(c => c.type === 'text' ? c.y - c.bounds.ascent : c.y - c.r));
          const lower = Math.max(...bottomCell.map(c => c.type === 'text' ? c.y + c.bounds.descent : c.y + c.r));
          assert.ok(Math.abs(upper - rowTop - padding) < 1e-8);
          assert.ok(Math.abs(rowTop + geo.hDayMm - lower - padding) < 1e-8);
          const cellRight = cellLeft + geo.getMonthMetrics(2).listWidthMm / geo.dayColumns;
          for (const command of topCell.filter(c => c.type === 'text')) {
            const left = command.align === 'right' ? command.x - command.bounds.width : command.x;
            const right = command.align === 'right' ? command.x : command.x + command.bounds.width;
            assert.ok(left >= cellLeft + padding - 1e-8, `${monthLayout}/${subColumns}/${padding}/${dayNum}: ${JSON.stringify(command)}`);
            assert.ok(right <= cellRight - padding + 1e-8, `${monthLayout}/${subColumns}/${padding}/${dayNum}: ${JSON.stringify(command)}`);
          }
        }
      }
    }
  }
});

test('padding is reduced for narrow cells without changing the configured value', () => {
  const current = { ...state, dayCellPaddingMm: 10 };
  assert.equal(geometry.dayCellPaddingMm(current, 12, 8), 2);
  assert.equal(current.dayCellPaddingMm, 10);
  assert.throws(() => geometry.dayCellPaddingMm({ ...current, dayCellPaddingMm: -1 }, 12), /Innenabstand/);
});

test('classic day contents move as a bounded block in both column layouts', () => {
  const month = { ...months[2], days: [1, 16].map(dayNum => ({
    dayNum, dayName: 'Mo', isValid: true, isoWeek: 9, moonPhase: { type: 'first_quarter' },
    holiday: { title: 'Feiertag' }
  })) };
  for (const monthLayout of ['single', 'double']) {
    for (const subColumns of [1, 2]) {
      const current = { ...state, hVisible: 70, bVisible: 60, headerHeightMm: 24,
        fontFamily: 'sans', designStyle: 'classic', monthLayout, subColumns, showMoon: true };
      const geo = geometry.calculate(current);
      const commands = alignment => designs.monthCommands({ ...current, dayContentAlignment: alignment }, geo, month, 2, 0)
        .filter(c => ['day', 'week', 'event', 'moon'].includes(c.role));
      const top = commands('top');
      const middle = commands('center');
      const bottom = commands('bottom');
      assert.equal(top.length, middle.length);
      for (const dayNum of [1, 16]) {
        const rowTop = geo.getDayTopMm(dayNum);
        const columnStart = geo.getDayPosition(dayNum).column * geo.getMonthMetrics(2).listWidthMm / geo.dayColumns;
        const inCell = c => {
          const x = c.type === 'line' ? c.x1 : c.x;
          const y = c.type === 'line' ? c.y1 : c.y;
          return x >= columnStart && x < columnStart + geo.getMonthMetrics(2).listWidthMm / geo.dayColumns &&
            y >= rowTop && y <= rowTop + geo.hDayMm;
        };
        const day = list => list.find(c => c.role === 'day' && inCell(c));
        assert.ok(day(top).y < day(middle).y);
        assert.ok(day(bottom).y > day(middle).y);
        const topOffset = day(top).y - day(middle).y;
        const bottomOffset = day(bottom).y - day(middle).y;
        for (let i = 0; i < middle.length; i++) {
          if (!inCell(middle[i])) continue;
          const coordinate = middle[i].type === 'line' ? 'y1' : 'y';
          assert.ok(Math.abs((top[i][coordinate] - middle[i][coordinate]) - topOffset) < 1e-8);
          assert.ok(Math.abs((bottom[i][coordinate] - middle[i][coordinate]) - bottomOffset) < 1e-8);
          if (top[i].type === 'text') {
            assert.ok(top[i].y - top[i].bounds.ascent >= rowTop + 1 - 1e-9);
            assert.ok(bottom[i].y + bottom[i].bounds.descent <= rowTop + geo.hDayMm - 1 + 1e-9);
          } else if (top[i].type === 'circle') {
            assert.ok(top[i].y - top[i].r >= rowTop + 1 - 1e-9);
            assert.ok(bottom[i].y + bottom[i].r <= rowTop + geo.hDayMm - 1 + 1e-9);
          }
        }
      }
    }
  }
});

test('alignment leaves an oversized classic block and other designs unchanged', () => {
  const month = { ...months[2], days: [{
    dayNum: 1, dayName: 'Mo', isValid: true, isoWeek: 9, holiday: { title: 'Feiertag' }
  }] };
  const current = { ...state, hVisible: 10, headerHeightMm: 24, fontFamily: 'sans',
    designStyle: 'classic', subColumns: 2 };
  const geo = geometry.calculate(current);
  const commands = alignment => designs.monthCommands({ ...current, dayContentAlignment: alignment }, geo, month, 2, 0);
  assert.deepEqual(commands('top'), commands('center'));
  assert.deepEqual(commands('bottom'), commands('center'));
  const other = { ...current, hVisible: 70, designStyle: 'zen', subColumns: 1 };
  const otherGeo = geometry.calculate(other);
  assert.deepEqual(designs.monthCommands({ ...other, dayContentAlignment: 'top' }, otherGeo, month, 2, 0),
    designs.monthCommands({ ...other, dayContentAlignment: 'bottom' }, otherGeo, month, 2, 0));
});

test('classic aligned text and moon coordinates reach canvas, PDF and SVG', () => {
  const month = { ...months[2], days: [{
    dayNum: 1, dayName: 'Mo', isValid: true, isoWeek: 9, moonPhase: { type: 'new' },
    holiday: { title: 'Feiertag' }
  }] };
  const current = { ...state, hVisible: 70, headerHeightMm: 24, fontFamily: 'sans',
    designStyle: 'classic', showMoon: true, dayContentAlignment: 'bottom' };
  const commands = designs.monthCommands(current, geometry.calculate(current), month, 2, 0);
  const day = commands.find(c => c.role === 'day');
  const moon = commands.find(c => c.role === 'moon' && c.type === 'circle');
  const canvasTexts = [];
  const canvasCircles = [];
  designs.drawCanvas({
    save() {}, restore() {}, setLineDash() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, fill() {},
    fillRect() {}, strokeRect() {},
    arc(x, y, radius) { canvasCircles.push({ x, y, radius }); },
    fillText(value, x, y) { canvasTexts.push({ value, x, y }); }
  }, commands, 2, 'sans');
  const pdfTexts = [];
  const pdfCircles = [];
  designs.drawPdf({
    setDrawColor() {}, setFillColor() {}, setTextColor() {}, setLineWidth() {}, setLineDashPattern() {},
    line() {}, rect() {}, setFont() {}, setFontSize() {},
    circle(x, y, radius) { pdfCircles.push({ x, y, radius }); },
    text(value, x, y) { pdfTexts.push({ value, x, y }); }
  }, commands, 'sans');
  assert.equal(canvasTexts.find(c => c.value === day.value).y, day.y * 2);
  assert.equal(pdfTexts.find(c => c.value === day.value).y, day.y);
  assert.equal(canvasCircles[0].y, moon.y * 2);
  assert.equal(pdfCircles[0].y, moon.y);
  const svg = designs.svgCommands(commands, 'sans').join('\n');
  assert.ok(svg.includes(`y="${day.y}"`));
  assert.ok(svg.includes(`cy="${moon.y}"`));
});

test('all special designs apply header and calendar-week controls', () => {
  const geo = geometry.calculate(state);
  const month = {
    ...months[2],
    days: [{ dayNum: 1, dayName: 'Mo', isValid: true, isoWeek: 9 }]
  };
  for (const designStyle of designs.styles) {
    const current = {
      ...state, designStyle, headerStyle: 'titlecase', headerAlign: 'left',
      monthHeaderTextColor: '#112233', calendarWeekTextColor: '#445566',
      calendarWeekTextSize: 1.5
    };
    const commands = designs.monthCommands(current, geo, month, 2, 0);
    const header = commands.find(command => command.type === 'text');
    assert.equal(header.value, month.label);
    assert.equal(header.align, 'left');
    assert.equal(header.textColor, '#112233');
    assert.ok(commands.some(command => command.type === 'text' &&
      String(command.value).includes('9') && command.textColor === '#445566'), designStyle);
  }
});

test('all special designs meet classic default text sizes within their layout bounds', () => {
  const geo = geometry.calculate(state);
  const month = {
    ...months[2],
    days: [{
      dayNum: 1, dayName: 'Mo', isValid: true, isoWeek: 9,
      holiday: { title: 'Feiertag' }
    }]
  };
  for (const designStyle of designs.styles) {
    const commands = designs.monthCommands({
      ...state, designStyle, showKW: true, fontDayScale: 1,
      fontHeaderScale: 1, monthHeaderTextSize: 1, calendarWeekTextSize: 1
    }, geo, month, 2, 0);
    const header = commands.find(command => command.type === 'text' && command.value === month.label.toUpperCase());
    const day = commands.find(command => command.type === 'text' &&
      (command.value === '01 Mo' || command.value === '01'));
    const week = commands.find(command => command.type === 'text' &&
      (command.value === '9' || command.value === 'KW 9'));
    const holiday = commands.find(command => command.type === 'text' && command.value === 'Feiertag');
    assert.ok(header.size >= 5.5, `${designStyle} header: ${header.size}`);
    assert.ok(day.size >= 5, `${designStyle} day: ${day.size}`);
    assert.ok(week.size >= 3.75, `${designStyle} week: ${week.size}`);
    assert.ok(holiday.size >= 4.25, `${designStyle} holiday: ${holiday.size}`);
  }
});

test('special-design text sizes reach canvas, PDF and SVG renderers', () => {
  const geo = geometry.calculate(state);
  const month = {
    ...months[2],
    days: [{
      dayNum: 1, dayName: 'Mo', isValid: true, isoWeek: 9,
      holiday: { title: 'Feiertag' }
    }]
  };
  const commands = designs.monthCommands({
    ...state, designStyle: 'midcentury', showKW: true, fontDayScale: 1,
    fontHeaderScale: 1, monthHeaderTextSize: 1, calendarWeekTextSize: 1
  }, geo, month, 2, 0);
  const canvasFonts = [];
  designs.drawCanvas({
    save() {}, restore() {}, setLineDash() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, fill() {},
    fillRect() {}, strokeRect() {}, arc() {},
    fillText() { canvasFonts.push(this.font); }
  }, commands, 2, 'sans');
  assert.ok(canvasFonts.includes('10px sans'));
  assert.ok(canvasFonts.some(font => font.includes('11px sans')));
  assert.ok(canvasFonts.includes('7.5px sans'));

  const pdfSizes = [];
  designs.drawPdf({
    setDrawColor() {}, setFillColor() {}, setTextColor() {}, setLineWidth() {},
    setLineDashPattern() {}, line() {}, rect() {}, circle() {},
    setFont() {}, setFontSize(size) { pdfSizes.push(size); },
    getTextWidth: () => 0, text() {}
  }, commands, 'sans');
  for (const sizeMm of [5, 5.5, 3.75]) {
    assert.ok(pdfSizes.some(size => Math.abs(size - sizeMm * 72 / 25.4) < 1e-9));
  }

  const svg = designs.svgCommands(commands, 'sans').join('');
  for (const sizeMm of ['5', '5.5', '3.75']) {
    assert.ok(svg.includes(`font-size="${sizeMm}"`));
  }
});

test('all designs use the original coordinates and stay within the roll in both layouts', () => {
  for (const designStyle of designs.styles) {
    for (const monthLayout of ['single', 'double']) {
      const current = { ...state, designStyle, monthLayout };
      const geo = geometry.calculate(current);
      const commands = designs.monthCommands(current, geo, months[2], 2, 430);
      assert.equal(geo.lTotalMm, 2260);
      assert.equal(geo.hVisibleMm, 320);
      const day16 = commands.find(c => c.type === 'text' && (c.value === '16' || c.value.startsWith('16 ')));
      const position = geo.getDayPosition(16);
      assert.ok(day16.x >= 430 + position.column * geo.dayColumnWidthMm);
      assert.ok(day16.x < 430 + (position.column + 1) * geo.dayColumnWidthMm);
      assert.equal(day16.y, (position.row + 1.5) * geo.hDayMm);
      assert.ok(commands.some(c => c.type === 'text' && c.value === 'Feiertag & Fest'));
      assert.ok(commands.every(c => c.type !== 'line' ||
        (c.x1 >= 430 && c.x2 <= 570 && c.y1 >= 0 && c.y2 <= 320)));
    }
  }
});

test('design signatures include exact hairlines, inverse weekends, lanes and zen separators', () => {
  const geo = geometry.calculate(state);
  const commands = style => designs.monthCommands({ ...state, designStyle: style }, geo, months[2], 2, 0);
  const mid = commands('midcentury');
  assert.ok(mid.some(c => c.type === 'line' && Math.abs(c.width - 0.25 * 25.4 / 72) < 1e-12));
  assert.ok(mid.some(c => c.type === 'rect' && c.fill && c.y === 0));
  assert.ok(mid.some(c => c.type === 'circle' && !c.fill));
  const bauhaus = commands('bauhaus');
  assert.ok(bauhaus.some(c => c.type === 'rect' && c.fill && c.y > 0));
  assert.ok(bauhaus.some(c => c.type === 'text' && c.textColor === '#000000' && c.value === '05'));
  const zen = commands('zen');
  assert.ok(zen.some(c => c.type === 'line' && c.dash));
  assert.ok(zen.filter(c => c.type === 'line').every(c => c.y1 === c.y2));
  assert.ok(zen.some(c => c.type === 'circle' && c.fill));
  assert.ok(!zen.some(c => c.type === 'rect'));
});

test('Gantt gives each configured lane a heading and marker without placing date, week or events in the lanes', () => {
  const month = {
    ...months[2],
    days: [{ dayNum: 1, dayName: 'Mo', isValid: true, isoWeek: 9, holiday: { title: 'Bundesweiter Feiertag' } }]
  };
  for (const monthLayout of ['single', 'double']) {
    for (const subColumns of [2, 4]) {
      const current = { ...state, designStyle: 'gantt', monthLayout, subColumns, lineGrid: 0.18 };
      const geo = geometry.calculate(current);
      const commands = designs.monthCommands(current, geo, month, 2, 0);
      const dividers = commands.filter(c => c.type === 'line' && c.x1 === c.x2 && c.y2 === geo.hVisibleMm);
      const headings = commands.filter(c => c.type === 'text' && c.y < geo.hDayMm).slice(1);
      assert.equal(dividers.length, geo.dayColumns * (subColumns + 1));
      assert.equal(headings.length, geo.dayColumns * subColumns);
      for (let col = 0; col < geo.dayColumns; col++) {
        const boundaries = dividers.slice(col * (subColumns + 1), (col + 1) * (subColumns + 1));
        const width = boundaries[1].x1 - boundaries[0].x1;
        boundaries.slice(1).forEach(({ x1, width: lineWidth }, i) => {
          assert.ok(Math.abs(x1 - boundaries[i].x1 - width) < 1e-8);
          assert.equal(lineWidth, current.lineGrid);
          assert.ok(Math.abs(headings[col * subColumns + i].x - (x1 - width / 2)) < 1e-8);
        });
      }
      assert.equal(commands.filter(c => c.type === 'rect' && !c.fill).length, subColumns);
      const rowText = commands.filter(c => c.type === 'text' && c.y > geo.hDayMm);
      assert.deepEqual(Array.from(rowText, c => c.value), ['01 Mo', 'KW 9', 'Bundesweiter Feiertag']);
      let end = 0;
      for (const c of rowText) {
        const start = c.align === 'right' ? c.x - c.maxWidth : c.x;
        assert.ok(start >= end);
        end = start + c.maxWidth;
      }
      assert.ok(end < dividers[0].x1);
    }
  }
});

test('Gantt shortens long event labels without compressing the text in Canvas or PDF', () => {
  const current = { ...state, designStyle: 'gantt', subColumns: 4 };
  const month = {
    ...months[2],
    days: [{ dayNum: 1, dayName: 'Mo', isValid: true, isoWeek: 9, holiday: { title: 'Bundesweiter Feiertag' } }]
  };
  const label = designs.monthCommands(current, geometry.calculate(current), month, 2, 0).at(-1);
  const actual = {};
  designs.drawCanvas({
    save() {}, restore() {}, setLineDash() {},
    measureText(text) { return { width: text.length * 4 }; },
    fillText(text, x, y, maxWidth) { actual.canvas = { text, maxWidth }; }
  }, [label], 2, 'sans');
  designs.drawPdf({
    setDrawColor() {}, setTextColor() {}, setLineWidth() {}, setLineDashPattern() {}, setFont() {},
    setFontSize(size) { this.size = size; },
    getTextWidth: text => text.length * 2,
    text(text) { actual.pdf = { text, size: this.size }; }
  }, [label], 'sans');
  assert.equal(actual.canvas.text, 'Bundes…');
  assert.equal(actual.canvas.maxWidth, undefined);
  assert.equal(actual.pdf.text, actual.canvas.text);
  assert.equal(actual.pdf.size, label.size * 72 / 25.4);
});

test('all seven shipped palettes keep highlights light and text legible after compositing', () => {
  const { keys, themes } = context.window.CronoThemes;
  assert.deepEqual(Array.from(keys), ['wood', 'minimal', 'architect', 'sage', 'modern', 'coastal', 'warm']);
  const luminance = hex => {
    const linear = hex.slice(1).match(/../g).map(pair => {
      const s = parseInt(pair, 16) / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
  };
  for (const key of keys) {
    const theme = themes[key];
    assert.equal(theme.paperColor, '#ffffff', key);
    assert.equal(theme.colorHeaderBg, '#ffffff', key);
    assert.equal(theme.fontFamily, 'sans', key);
    for (const role of ['Saturday', 'Sunday', 'Weekend']) {
      const tint = theme[`color${role}Bg`];
      assert.match(tint, /^#[0-9a-f]{8}$/);
      assert.ok(parseInt(tint.slice(7), 16) / 255 <= 0.12, `${key}/${role}`);
    }
    for (const [bg, foreground] of [
      [theme.paperColor, theme.colorText],
      [theme.colorHeaderBg, theme.colorHeaderText],
      ...['Saturday', 'Sunday', 'Weekend'].map(role => [theme[`color${role}Bg`], theme[`color${role}Text`]])
    ]) {
      const values = [luminance(geometry.flattenColor(bg, theme.paperColor)), luminance(foreground)];
      assert.ok((Math.max(...values) + 0.05) / (Math.min(...values) + 0.05) >= 4.5, key);
    }
  }
});

test('every theme supplies palette and font roles to all five special designs', () => {
  const geo = geometry.calculate(state);
  for (const key of context.window.CronoThemes.keys) {
    const theme = context.window.CronoThemes.themes[key];
    for (const designStyle of designs.styles) {
      const current = { ...state, designStyle };
      context.window.CronoThemes.apply(current, key);
      const commands = designs.monthCommands(current, geo, months[2], 2, 0);
      assert.equal(designs.fontKey(current), theme.fontFamily);
      assert.ok(commands.some(command => command.strokeColor === current.colorGrid));
      assert.ok(commands.some(command => command.textColor === current.colorText ||
        command.textColor === current.colorHeaderText));
      if (designStyle === 'midcentury') {
        assert.ok(commands.some(command => command.fillColor === current.colorHeaderBg));
      }
      if (designStyle === 'bauhaus') {
        assert.ok(commands.some(command => command.fillColor === current.colorSaturdayBg ||
          command.fillColor === current.colorSundayBg));
      }

      const svg = designs.svgCommands(commands, theme.fontFamily).join('');
      assert.ok(svg.includes(current.colorGrid));
      assert.ok(svg.includes(theme.fontFamily));
      const canvasFonts = [];
      designs.drawCanvas({
        save() {}, restore() {}, setLineDash() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, fill() {},
        fillRect() {}, strokeRect() {}, arc() {},
        measureText: text => ({ width: text.length }),
        fillText() { canvasFonts.push(this.font); }
      }, commands, 1, theme.fontFamily);
      assert.ok(canvasFonts.length > 0);
      assert.ok(canvasFonts.every(font => font.includes(theme.fontFamily)));

      const pdfFonts = [];
      designs.drawPdf({
        setDrawColor() {}, setFillColor() {}, setTextColor() {}, setLineWidth() {},
        setLineDashPattern() {}, line() {}, rect() {}, circle() {},
        setFont(font) { pdfFonts.push(font); }, setFontSize() {},
        getTextWidth: text => text.length, text() {}
      }, commands, theme.fontFamily);
      assert.ok(pdfFonts.length > 0);
      assert.ok(pdfFonts.every(font => font === theme.fontFamily));
    }
  }
});

test('inverse labels switch to a high-contrast color on dark theme fills', () => {
  const geo = geometry.calculate(state);
  const current = {
    ...state, designStyle: 'midcentury',
    colorHeaderBg: '#111111', colorHeaderText: '#222222'
  };
  const midcentury = designs.monthCommands(current, geo, months[2], 2, 0);
  assert.equal(midcentury.find(command => command.type === 'text').textColor, '#ffffff');

  current.designStyle = 'bauhaus';
  current.colorSaturdayBg = '#111111';
  current.colorSaturdayText = '#222222';
  const bauhaus = designs.monthCommands(current, geo, months[2], 2, 0);
  assert.ok(bauhaus.some(command => command.value === '05' && command.textColor === '#ffffff'));
});

test('very narrow split columns never produce negative text widths', () => {
  const narrow = {
    ...state, bVisible: 10, hVisible: 10, monthLayout: 'double',
    monthSeparators: { double: { enabled: true, widthMm: 20 } }
  };
  const geo = geometry.calculate(narrow);
  for (const designStyle of designs.styles) {
    const commands = designs.monthCommands({ ...narrow, designStyle }, geo, months[2], 2, 0);
    assert.ok(commands.filter(c => c.type === 'text').every(c => c.maxWidth > 0));
  }
});

test('Kursbuch counts each year independently including leap days and transition months', () => {
  const geo = geometry.calculate(state);
  const ordinal = (month, day) => {
    const commands = designs.monthCommands({ ...state, designStyle: 'kursbuch' }, geo, month, 0, 0);
    const y = (day + 0.5) * geo.hDayMm;
    return commands.find(c => c.type === 'text' && c.y === y && /^\d{3}$/.test(c.value)).value;
  };
  assert.equal(ordinal(months[0], 31), '365');
  assert.equal(ordinal(months[1], 1), '001');
  assert.equal(ordinal(months[2], 29), '060');
  assert.equal(ordinal(months[12], 31), '366');
  assert.equal(ordinal(months[13], 1), '001');
});

test('shared commands reach canvas, PDF and escaped SVG with the same coordinates', () => {
  const geo = geometry.calculate(state);
  const commands = designs.monthCommands({ ...state, designStyle: 'midcentury' }, geo, months[2], 2, 150);
  const canvasLines = [];
  let start;
  const canvas = {
    save() {}, restore() {}, setLineDash() {}, beginPath() {}, stroke() {}, fill() {},
    fillRect() {}, strokeRect() {}, arc() {}, fillText() {},
    moveTo(x, y) { start = [x, y]; },
    lineTo(x, y) { canvasLines.push([...start, x, y]); }
  };
  const pdfLines = [];
  const pdf = {
    setDrawColor() {}, setFillColor() {}, setTextColor() {}, setLineWidth() {},
    setLineDashPattern() {}, rect() {}, circle() {}, setFont() {}, setFontSize() {},
    getTextWidth: text => text.length, text() {},
    line(...args) { pdfLines.push(args); }
  };
  designs.drawCanvas(canvas, commands, 2, 'sans-serif');
  designs.drawPdf(pdf, commands, 'sans');
  assert.ok(pdfLines.length > 0);
  assert.deepEqual(canvasLines[0], pdfLines[0].map(value => value * 2));
  const svg = designs.svgCommands(commands, 'sans-serif').join('\n');
  assert.ok(svg.includes('Feiertag &amp; Fest'));
  assert.ok(svg.includes(`x1="${pdfLines[0][0]}" y1="${pdfLines[0][1]}"`));
});

test('PNG designs omit the colored viewport overlay', () => {
  let options;
  let pngState;
  const pngContext = {
    window: {
      CronoGeometry: geometry,
      CronoDesigns: designs,
      CronoCanvas: { render(canvas, container, renderState, renderOptions) { options = renderOptions; pngState = renderState; } }
    },
    document: {
      createElement(tag) {
        return tag === 'canvas' ? { toBlob() {} } : {};
      }
    }
  };
  vm.createContext(pngContext);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js/svgExport.js'), 'utf8'), pngContext);
  pngContext.window.CronoVector.exportHighResPNG({ ...state, designStyle: 'zen' });
  assert.equal(options.showViewportOverlay, false);
  assert.equal(pngState.zoom, 300 / 25.4 / 2);
  assert.equal(options.pixelRatio, 1);
  assert.equal(Math.round(2260 * 2 * pngState.zoom), Math.round(2260 * 300 / 25.4));
});

test('all 15 A3 presets fit real glyph bounds at the required print sizes across transition and leap months', () => {
  const catalog = ['genini1.json', 'a3-vorlagen.json'].flatMap(file =>
    Object.values(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'presets', file), 'utf8'))));
  assert.equal(catalog.length, 15);
  const seenDays = new Set();
  for (const preset of catalog) {
    for (const year of [2027, 2028]) {
      const current = { ...preset, year };
      const geo = geometry.calculate(current);
      const events = [
        { title: 'Sehr langer deutscher Feiertag mit weiteren Terminen & Gästen', start: `${year}-09-01`, end: `${year}-09-30`, type: 'public', color: preset.categoryColors.public },
        { title: 'Überlagerter privater Termin', start: `${year}-09-01`, end: `${year}-09-30`, type: 'custom', color: preset.categoryColors.custom }
      ];
      const data = holidays.get14MonthsData(year, events, current);
      for (let index = 0; index < data.length; index++) {
        const month = data[index];
        seenDays.add(month.days.filter(day => day.isValid).length);
        const commands = designs.monthCommands(current, geo, month, index, 0);
        const text = commands.filter(c => c.type === 'text');
        if (month.monthNumber === '09') {
          assert.ok(text.some(c => c.role === 'event' && c.value.startsWith('[2] ')), preset.bannerCustomTitle);
        }
        const header = text.find(c => c.role === 'month');
        const headerTopGap = header.y - header.bounds.ascent;
        const headerBottomGap = geo.daysTopMm - header.y - header.bounds.descent;
        assert.ok(Math.abs(headerTopGap - headerBottomGap) < 1e-9,
          `${preset.bannerCustomTitle}: centered month header`);
        assert.equal(text.filter(c => c.role === 'day').length, month.days.filter(day => day.isValid).length);
        for (const c of text) {
          const minPt = c.role === 'month' ? 16 : c.role === 'day' ? 12 : 10;
          assert.ok(c.size * 72 / 25.4 >= minPt - 1e-9, `${c.role}: ${c.value}`);
          assert.ok(c.bounds.width <= c.maxWidth + 1e-9);
          const left = c.x - (c.align === 'center' ? c.bounds.width / 2 : c.align === 'right' ? c.bounds.width : 0);
          assert.ok(left >= -1e-9 && left + c.bounds.width <= geo.bMonthMm + 1e-9, c.value);
          assert.ok(c.y - c.bounds.ascent >= -1e-9 && c.y + c.bounds.descent <= 297 + 1e-9, c.value);
          if (c.role === 'day') assert.match(c.value, /^\d\d (Mo|Di|Mi|Do|Fr|Sa|So)$/, 'never shorten dates');
        }
        for (const c of commands.filter(c => c.type === 'line')) {
          assert.ok(Math.min(c.y1, c.y2) >= 0 && Math.max(c.y1, c.y2) <= 297 + 1e-9);
        }
      }
      for (const side of ['left', 'right']) {
        for (const c of designs.bufferCommands(current, geo, side).filter(c => c.type === 'text')) {
          const minPt = c.role === 'overview-day' ? 12 : c.role === 'overview-month' || c.role === 'buffer-title' ? 16 : 10;
          assert.ok(c.size * 72 / 25.4 >= minPt - 1e-9);
          assert.ok(c.bounds.width <= c.maxWidth + 1e-9);
          assert.ok(c.y + c.bounds.descent <= 297, c.value);
          if (c.role === 'overview-day') assert.match(c.value, /^\d{1,2}$/);
        }
      }
    }
  }
  assert.deepEqual([...seenDays].sort(), [28, 29, 30, 31]);
});

test('A3 modes provide distinct week brackets, a separate note area, checkboxes and two or four usable lanes', () => {
  const base = { ...state, hVisible: 29.7, headerHeightMm: 24, fontFamily: 'sans', lineGrid: 0.17 };
  const month = holidays.get14MonthsData(2027, [], base)[1];
  const commands = designStyle => {
    const current = { ...base, designStyle };
    return designs.monthCommands(current, geometry.calculate(current), month, 1, 0);
  };
  const agenda = commands('wochenagenda');
  const weekLabels = agenda.filter(c => c.role === 'week');
  assert.deepEqual(Array.from(weekLabels, c => c.value), ['KW 53', 'KW 1', 'KW 2', 'KW 3', 'KW 4']);
  assert.equal(agenda.filter(c => c.role === 'week-bracket').length, 5);
  const agendaGeo = geometry.calculate({ ...base, designStyle: 'wochenagenda' });
  assert.deepEqual(Array.from(agenda.filter(c => c.role === 'week-boundary'), c => c.y1),
    [4, 11, 18, 25].map(day => agendaGeo.getDayTopMm(day)));
  const notes = commands('notizatelier');
  const boundary = notes.find(c => c.role === 'notes-boundary');
  assert.ok(notes.some(c => c.role === 'notes-line'));
  assert.ok(notes.filter(c => c.role === 'day' || c.role === 'event').every(c => c.x + c.bounds.width < boundary.x1));
  const focus = commands('fokus');
  assert.equal(focus.filter(c => c.role === 'checkbox').length, 31);
  assert.equal(focus.filter(c => c.role === 'writing').length, 31);
  for (const subColumns of [2, 4]) {
    const current = { ...base, designStyle: 'gantt', subColumns };
    const geo = geometry.calculate(current);
    const result = designs.monthCommands(current, geo, month, 1, 0);
    const lanes = result.filter(c => c.role === 'lane-boundary');
    assert.equal(lanes.length, subColumns + 1);
    assert.equal(result.filter(c => c.role === 'lane').length, subColumns);
    const width = lanes[1].x1 - lanes[0].x1;
    for (let n = 1; n < lanes.length; n++) assert.ok(Math.abs(lanes[n].x1 - lanes[n - 1].x1 - width) < 1e-9);
    assert.ok(result.filter(c => c.role === 'day' || c.role === 'week' || c.role === 'event')
      .every(c => c.x + c.bounds.width < lanes[0].x1));
  }
});
