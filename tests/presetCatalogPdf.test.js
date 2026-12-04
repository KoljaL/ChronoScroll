const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { jsPDF } = require('jspdf');
const qrcode = require('../js/qrcode.js');

const root = path.join(__dirname, '..');

function setup(useRealQr = true, qrCount = 21) {
  const calls = { pages: [], links: [], qr: [], months: [], text: [], rects: [], coverRects: [], matrices: [], depths: [], saved: false };
  function Pdf(options) {
    const doc = new jsPDF(options);
    let lastRect;
    let depth = 0;
    const saveGraphicsState = doc.saveGraphicsState;
    doc.saveGraphicsState = function() { depth++; return saveGraphicsState.call(this); };
    const restoreGraphicsState = doc.restoreGraphicsState;
    doc.restoreGraphicsState = function() { depth--; return restoreGraphicsState.call(this); };
    const transform = doc.setCurrentTransformationMatrix;
    doc.setCurrentTransformationMatrix = function(matrix) {
      calls.matrices.push({ page: doc.getNumberOfPages(), depth, matrix: matrix.toString() });
      return transform.call(this, matrix);
    };
    const pageSize = () => [doc.internal.pageSize.getWidth(), doc.internal.pageSize.getHeight()];
    calls.pages.push(pageSize());
    const addPage = doc.addPage;
    doc.addPage = function(...args) {
      calls.depths.push(depth);
      const result = addPage.apply(this, args);
      calls.pages.push(pageSize());
      return result;
    };
    const text = doc.text;
    doc.text = function(value, x, y, ...args) {
      if (Array.isArray(value) ||
          (doc.getNumberOfPages() <= 2 && typeof value === 'string') ||
          (typeof value === 'string' && (value.includes('Vorlagen') || value.includes('Sichtfenster') ||
          value.includes('Online:') || value.includes('Scannen') || value.includes('Ohne Termine') ||
          / – .*20\d\d/.test(value) ||
          /^(Darstellung|Theme|Tageslisten|Planungsspuren|Kopfzone|Kalenderwochen):/.test(value) ||
          value === 'Vorlage online öffnen'))) {
        const widths = (Array.isArray(value) ? value : [value]).map(line => doc.getTextWidth(line));
        calls.text.push({ page: doc.getNumberOfPages(), value, x, y, size: doc.getFontSize(), widths });
      }
      return text.call(this, value, x, y, ...args);
    };
    const link = doc.link;
    doc.link = function(x, y, width, height, options) {
      calls.links.push({ page: doc.getNumberOfPages(), x, y, width, height, url: options.url, box: lastRect });
      return link.call(this, x, y, width, height, options);
    };
    const rect = doc.rect;
    doc.rect = function(x, y, width, height, style) {
      lastRect = { x, y, width, height, style };
      if (doc.getNumberOfPages() === 1 && depth === 1) {
        calls.coverRects.push({ x, y, width, height, style });
      }
      if (calls.links.length && calls.links.at(-1).page === doc.getNumberOfPages()) {
        calls.rects.push({ page: doc.getNumberOfPages(), x, y, width, height, style });
      }
      return rect.call(this, x, y, width, height, style);
    };
    doc.save = function() {
      calls.saved = true;
      calls.pdf = Buffer.from(doc.output('arraybuffer'));
    };
    return doc;
  }
  Pdf.version = jsPDF.version;
  const context = {
    window: { jspdf: { jsPDF: Pdf } },
    document: { fonts: new Set() },
    TextEncoder, TextDecoder, URLSearchParams, Uint8Array, DataView, ArrayBuffer,
    atob: value => Buffer.from(value, 'base64').toString('binary'),
    btoa: value => Buffer.from(value, 'binary').toString('base64')
  };
  context.window.qrcode = (...args) => {
    const qr = useRealQr ? qrcode(...args) : {
      addData() {}, make() {}, getModuleCount: () => qrCount, isDark: (r, c) => r === c
    };
    const record = {};
    calls.qr.push(record);
    const addData = qr.addData;
    qr.addData = function(data) { record.url = data; return addData.call(this, data); };
    const make = qr.make;
    qr.make = function() {
      const result = make.call(this);
      record.count = qr.getModuleCount();
      return result;
    };
    return qr;
  };
  vm.createContext(context);
  for (const file of ['embeddedFonts.js', 'fontManager.js', 'geometry.js', 'themePresets.js',
    'designPresets.js', 'holidays.js', 'shareConfig.js', 'builtInPresets.js', 'pdfExport.js']) {
    vm.runInContext(fs.readFileSync(path.join(root, 'js', file), 'utf8'), context);
  }
  const designs = context.window.CronoDesigns;
  const monthCommands = designs.monthCommands;
  designs.monthCommands = function(state, geo, month, index, left) {
    calls.months.push({ index, left, year: month.year, monthIndex: month.monthIndex,
      events: month.days.flatMap(day => day.events || []), holidays: state.holidays });
    calls.months.at(-1).state = structuredClone(state);
    return monthCommands.apply(this, arguments);
  };
  return { window: context.window, calls };
}

function assertFrontalIllustration(calls, width, height) {
  assert.equal(calls.matrices.length, 1);
  assert.equal(calls.matrices[0].page, 1);
  assert.equal(calls.matrices[0].depth, 2);
  const [scale, b, c, verticalScale, tx, ty] = calls.matrices[0].matrix.split(' ').map(Number);
  const k = 72 / 25.4;
  const x = tx / k;
  const y = 297 * (1 - scale) - ty / k;
  assert.ok(scale > 0 && scale < 1 && b === 0 && c === 0 && verticalScale === scale);
  assert.ok(x >= 225 && x + width * scale <= 393);
  assert.ok(y >= 41 && y + height * scale <= 282);
  assert.ok(calls.coverRects.length >= 162);
  assert.ok(calls.coverRects.every(rect => rect.style === 'F' && rect.x >= 200 && rect.y >= 28 &&
    rect.x + rect.width <= 420 && rect.y + rect.height <= 297));
}

test('real catalog contains each neutral viewport and matching vector QR link', () => {
  const { window, calls } = setup();
  const presets = window.CronoBuiltInPresets;
  const original = JSON.stringify(presets);
  const defaults = { ...presets[0].state, designStyle: 'classic', themeKey: null, headerHeightMm: 22,
    holidays: [{ title: 'Privat' }], showVacations: true };
  const defaultOriginal = JSON.stringify(defaults);
  window.CronoPDF.exportPresetCatalogPDF(presets, 2031, 11, defaults);
  assert.equal(JSON.stringify(presets), original);
  assert.equal(JSON.stringify(defaults), defaultOriginal);
  assert.ok(calls.saved);
  assert.match(calls.pdf.toString('latin1'), /\/Count 16\b/);
  assert.equal(calls.pages.length, presets.length + 1);
  for (const [width, height] of calls.pages) {
    assert.ok(Math.abs(width - 420) < 0.001 && Math.abs(height - 297) < 0.001);
  }
  assert.equal(calls.months.length, (presets.length + 1) * 3);
  const illustration = calls.months.slice(0, 3);
  assert.deepEqual(illustration.map(m => [m.index, m.year, m.monthIndex]), [[11, 2031, 10], [12, 2031, 11], [13, 2032, 0]]);
  assert.ok(illustration.every(m => m.state.designStyle === 'classic' && m.state.themeKey === null &&
    m.events.length === 0 && m.holidays.length === 0 && m.state.showVacations === false));
  const geo = window.CronoGeometry.calculate(defaults);
  assertFrontalIllustration(calls, geo.bVisibleMm, geo.hVisibleMm);
  assert.ok(calls.depths.every(depth => depth === 0));
  assert.equal(calls.links.length, presets.length);
  for (let i = 0; i < presets.length; i++) {
    assert.ok(calls.text.some(t => t.page === 1 && Array.isArray(t.value) && t.value.join(' ').includes(presets[i].name)));
    assert.ok(calls.text.some(t => t.page === 1 && t.value === String(i + 2)));
    const months = calls.months.slice((i + 1) * 3, (i + 2) * 3);
    assert.deepEqual(months.map(m => [m.index, m.year, m.monthIndex]), [[11, 2031, 10], [12, 2031, 11], [13, 2032, 0]]);
    assert.deepEqual(months.map(m => Math.round(m.left)), [0, 140, 280]);
    assert.ok(months.every(m => m.events.length === 0 && m.holidays.length === 0));
    const link = calls.links[i];
    assert.equal(link.page, i + 2);
    assert.equal(link.url, calls.qr[i].url);
    assert.equal(link.box.style, 'FD');
    assert.ok(Math.abs(link.box.x + link.box.width - 415) < 0.001);
    assert.ok(Math.abs(link.box.y + link.box.height - 292) < 0.001);
    assert.ok(link.x >= link.box.x && link.y >= link.box.y &&
      link.y + link.height <= link.box.y + link.box.height);
    assert.ok(calls.text.some(t => t.page === i + 2 && Array.isArray(t.value) &&
      t.value.join(' ').includes(presets[i].name) && t.size >= 14 &&
      t.x >= link.box.x && t.y >= link.box.y));
    const target = { ...presets[i].state, year: 2027, currentMonthIndex: 1, viewMode: 'banner' };
    window.CronoShare.restore(new URL(link.url).search, target);
    assert.equal(target.year, 2031);
    assert.equal(target.currentMonthIndex, 11);
    assert.equal(target.viewMode, 'plate');
    assert.equal(target.designStyle, presets[i].state.designStyle);
    assert.equal(target.themeKey, presets[i].state.themeKey);
    assert.equal(target.monthLayout, presets[i].state.monthLayout);
    const qrRects = calls.rects.filter(rect => rect.page === i + 2);
    const white = qrRects[0];
    const moduleSize = white.width / (calls.qr[i].count + 8);
    assert.ok(moduleSize >= 0.35 - 1e-10);
    assert.ok(white.x >= 0 && white.y >= 0 && white.x + white.width <= 420 && white.y + white.height <= 297);
    assert.ok(link.x + link.width < white.x);
    assert.ok(qrRects.length > 10);
    assert.ok(qrRects.slice(1).every(rect => rect.x >= white.x + 4 * moduleSize - 1e-8 &&
      rect.y >= white.y + 4 * moduleSize - 1e-8 &&
      rect.x + rect.width <= white.x + white.width - 4 * moduleSize + 1e-8 &&
      rect.y + rect.height <= white.y + white.height - 4 * moduleSize + 1e-8));
    const boxTexts = calls.text.filter(t => t.page === i + 2 && typeof t.value === 'string' &&
      t.x === link.box.x + 5 && t.y >= link.box.y && t.y <= link.box.y + link.box.height);
    const textValues = boxTexts.map(t => t.value);
    assert.ok(textValues.includes(`Tageslisten: ${presets[i].state.monthLayout === 'double' ? '2 Spalten' : '1 Spalte'} je Monat`));
    assert.ok(textValues.includes(`Kalenderwochen: ${presets[i].state.showKW ? 'Ja' : 'Nein'}`));
    assert.ok(textValues.includes(`Kopfzone: ${presets[i].state.headerHeightMm} mm`));
    assert.ok(textValues.includes(`Theme: ${window.CronoThemes.themes[presets[i].state.themeKey].label}`));
    assert.ok(textValues.some(value => value.startsWith('Darstellung: ')));
    if (presets[i].state.designStyle === 'gantt' ||
        (presets[i].state.designStyle === 'classic' && presets[i].state.subColumns > 1)) {
      assert.ok(textValues.includes(`Planungsspuren: ${presets[i].state.subColumns}`));
    } else {
      assert.ok(!textValues.some(value => value.startsWith('Planungsspuren:')));
    }
    assert.ok(boxTexts.every(t => t.size >= 10 && t.x + t.widths[0] < white.x && t.y + 1 <= link.box.y + link.box.height));
    assert.ok(!textValues.some(value => /Sichtfenster:|Vorlagenvorschau|Ohne Termine|Online:| – .*20\d\d/.test(value)));
    assert.ok(textValues.includes('Vorlage online öffnen'));
    assert.ok(calls.text.some(t => t.page === i + 2 && t.value.includes('Scannen') && t.size >= 9));
  }
});

test('frontal illustration fits a tall default viewport without distortion', () => {
  const { window, calls } = setup(false);
  const state = window.CronoBuiltInPresets[0].state;
  const defaults = { ...state, bVisible: 30, hVisible: 40 };
  window.CronoPDF.exportPresetCatalogPDF([{ name: 'Vorlage', state }], 2029, 1, defaults);
  const geo = window.CronoGeometry.calculate(defaults);
  assertFrontalIllustration(calls, geo.bVisibleMm, geo.hVisibleMm);
  assert.ok(calls.depths.every(depth => depth === 0));
});

test('catalog paginates its contents and rejects unplaceable codes without saving', () => {
  const { window, calls } = setup(false);
  const preset = window.CronoBuiltInPresets[0];
  const many = Array.from({ length: 35 }, (_, i) => ({ name: `Vorlage ${i + 1}`, state: preset.state }));
  window.CronoPDF.exportPresetCatalogPDF(many, 2029, 0, preset.state);
  assert.equal(calls.pages.length, 37);
  assert.equal(calls.links[0].page, 3);
  for (let i = 0; i < many.length; i++) {
    assert.ok(calls.text.some(t => t.page <= 2 && Array.isArray(t.value) && t.value.join(' ').includes(many[i].name)));
    assert.ok(calls.text.some(t => t.page <= 2 && t.value === String(i + 3)));
  }
  const second = setup(false, 177);
  const tiny = { ...second.window.CronoBuiltInPresets[0].state, bVisible: 15, hVisible: 10 };
  assert.throws(() => second.window.CronoPDF.exportPresetCatalogPDF([{ name: 'Kleine Vorlage '.repeat(20), state: tiny }], 2029, 0, preset.state),
    /Sichtfenster|passt|Infobox/);
  assert.equal(second.calls.saved, false);
  assert.throws(() => second.window.CronoPDF.exportPresetCatalogPDF([], 2029, 0), /katalog/i);
});

test('wrapped parameter labels keep the link inside the infobox', () => {
  const { window, calls } = setup(false);
  const state = window.CronoBuiltInPresets[0].state;
  window.CronoThemes.themes[state.themeKey].label = 'Ein besonders ausführlicher Name für ein individuell gestaltetes Theme mit mehreren Zeilen';
  window.CronoPDF.exportPresetCatalogPDF([{ name: 'Vorlage', state }], 2029, 1, state);
  const link = calls.links[0];
  assert.ok(link.y + link.height <= link.box.y + link.box.height);
  assert.ok(calls.text.some(t => t.page === link.page && typeof t.value === 'string' && t.value.startsWith('Theme:')));
});

test('catalog page dimensions and orientation follow each viewport', () => {
  const { window, calls } = setup(false);
  const state = { ...window.CronoBuiltInPresets[0].state, bVisible: 30, hVisible: 40 };
  window.CronoPDF.exportPresetCatalogPDF([{ name: 'Hochformat', state }], 2029, 1, window.CronoBuiltInPresets[0].state);
  assert.ok(Math.abs(calls.pages[1][0] - 300) < 0.001);
  assert.ok(Math.abs(calls.pages[1][1] - 400) < 0.001);
});

test('long contents entries wrap within the text column and continue on later pages', () => {
  const { window, calls } = setup(false);
  const state = window.CronoBuiltInPresets[0].state;
  const many = Array.from({ length: 28 }, (_, i) => ({
    name: `Vorlage ${i + 1} ${'ausführlicher Name mit mehreren Wörtern '.repeat(3)}`, state
  }));
  window.CronoPDF.exportPresetCatalogPDF(many, 2029, 1, state);
  const contentsPages = calls.pages.length - many.length;
  assert.ok(contentsPages > 1);
  const rows = calls.text.filter(t => t.page <= contentsPages && Array.isArray(t.value) && t.x === 15);
  assert.ok(rows.some(t => t.value.length > 1));
  assert.ok(rows.every(t => t.y >= 41 && t.y + t.value.length * 6 <= 282));
  assert.ok(rows.every(t => t.widths.every(width => width <= 160 + 1e-8 && t.x + width < 195)));
  const numberTexts = calls.text.filter(t => t.page <= contentsPages && t.x === 195);
  assert.equal(numberTexts.length, many.length);
  assert.deepEqual(numberTexts.map(t => Number(t.value)), many.map((_, i) => contentsPages + i + 1));
  assert.equal(calls.links[0].page, contentsPages + 1);
  assert.ok(calls.depths.every(depth => depth === 0));
});
