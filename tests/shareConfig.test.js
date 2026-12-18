const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const context = { window: {}, TextEncoder, TextDecoder, URLSearchParams, btoa, atob };
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js/geometry.js'), 'utf8'), context);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js/themePresets.js'), 'utf8'), context);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js/shareConfig.js'), 'utf8'), context);
const share = context.window.CronoShare;

function state() {
  const separator = { enabled: true, widthMm: 2, colorMode: 'paper', color: '#123456', header: false };
  return {
    year: 2027, hVisible: 32, bVisible: 42, pufferLeft: 15, pufferRight: 15,
    pufferLeftContent: 'title', pufferRightContent: 'notes', bannerCustomTitle: 'Übersicht 2027 / 12027',
    monthLayout: 'double', monthSeparators: { single: { ...separator }, double: { ...separator } },
    subColumns: 3, guideLinesCount: 2, guideLinesStyle: 'dotted',
    showKW: true, showMoon: false, showCropMarks: true,
    headerStyle: 'numbered', headerAlign: 'left', fontFamily: 'serif',
    fontHeaderScale: 1.2, fontDayScale: 0.8, lineGrid: 0.2, lineBorder: 0.6,
    paperColor: '#ffffff', colorHeaderBg: '#111111', colorHeaderText: '#222222',
    colorGrid: '#333333', colorText: '#444444', colorSaturdayBg: '#555555',
    colorSaturdayText: '#666666', colorSundayBg: '#777777', colorSundayText: '#888888',
    colorWeekendBg: '#999999', colorWeekendText: '#aaaaaa',
    country: 'AT', bundesland: 'NOE', holidays: [{ title: 'Privater Termin' }],
    zoom: 2, holidaySearchQuery: 'privat', designStyle: 'gantt', themeKey: 'architect'
  };
}

test('next-year URL round trips only durable settings and updates matching title years', () => {
  const original = state();
  original.qrSizeMm = 75;
  const url = new URL(share.createNextYearUrl(original));
  assert.equal(`${url.origin}${url.pathname}`, 'https://koljal.github.io/ChronoScroll/');
  const restored = state();
  restored.holidays = [];
  restored.zoom = 1;
  restored.holidaySearchQuery = '';
  share.restore(url.search, restored);
  assert.equal(restored.year, 2028);
  assert.equal(restored.bannerCustomTitle, 'Übersicht 2028 / 12027');
  assert.equal(restored.country, 'AT');
  assert.equal(restored.bundesland, 'NOE');
  assert.equal(restored.monthSeparators.double.widthMm, 2);
  assert.equal(restored.designStyle, 'gantt');
  assert.equal(restored.themeKey, 'architect');
  assert.equal(restored.qrSizeMm, 75);
  assert.deepEqual(restored.holidays, []);
  assert.equal(restored.zoom, 1);
  assert.equal(restored.holidaySearchQuery, '');
  assert.equal(original.year, 2027);
});

test('QR sizes in legacy links default to 50 mm and invalid sizes are rejected', () => {
  const url = new URL(share.createCurrentUrl({ ...state(), qrSizeMm: 75 }));
  const data = JSON.parse(Buffer.from(url.searchParams.get('config'), 'base64url').toString('utf8'));
  data[1].pop();
  const restored = { ...state(), qrSizeMm: 90 };
  share.restore(`?config=${Buffer.from(JSON.stringify(data)).toString('base64url')}`, restored);
  assert.equal(restored.qrSizeMm, 50);
  for (const qrSizeMm of [29, 101]) {
    assert.throws(() => share.createCurrentUrl({ ...state(), qrSizeMm }), /qrSizeMm/);
  }
});

test('current-year URL retains year and title even at the last supported year', () => {
  const original = state();
  original.year = 2100;
  original.bannerCustomTitle = 'Kalender 2100';
  const restored = state();
  share.restore(new URL(share.createCurrentUrl(original)).search, restored);
  assert.equal(restored.year, 2100);
  assert.equal(restored.bannerCustomTitle, 'Kalender 2100');
  assert.throws(() => share.createNextYearUrl(original), /Folgejahr/);
});

test('catalog links restore the selected window without changing older links', () => {
  for (const index of [0, 1, 11]) {
    const original = { ...state(), year: 2034, currentMonthIndex: index };
    const url = new URL(share.createCurrentUrl(original, index));
    const restored = { ...state(), viewMode: 'banner', currentMonthIndex: 5 };
    share.restore(url.search, restored);
    assert.equal(restored.year, 2034);
    assert.equal(restored.currentMonthIndex, index);
    assert.equal(restored.viewMode, 'plate');
    assert.equal(url.searchParams.get('mode'), 'calendar');
  }
  const restored = { ...state(), viewMode: 'banner', currentMonthIndex: 5 };
  share.restore(new URL(share.createCurrentUrl(state())).search, restored);
  assert.equal(restored.currentMonthIndex, 5);
  assert.equal(restored.viewMode, 'banner');
  for (const suffix of ['&month=-1', '&month=12', '&month=1.5', '&month=01', '&month=1&month=2']) {
    const target = { ...state(), currentMonthIndex: 3 };
    const before = structuredClone(target);
    assert.match(share.restore(new URL(share.createCurrentUrl(state())).search + suffix, target), /Dreimonatsindex/);
    assert.deepEqual(target, before);
  }
  assert.throws(() => share.createCurrentUrl(state(), 12), /Dreimonatsindex/);
});

test('transparent color settings survive a shared link', () => {
  const original = state();
  original.colorSundayBg = '#e11d481c';
  original.categoryColors = { public: '#d977061c', vacation: '#0284c71c', custom: '#16a34a1c' };
  original.monthSeparators.single.color = '#12345680';
  const restored = state();
  share.restore(new URL(share.createCurrentUrl(original)).search, restored);
  assert.equal(restored.colorSundayBg, '#e11d481c');
  assert.equal(restored.categoryColors.public, '#d977061c');
  assert.equal(restored.monthSeparators.single.color, '#12345680');
});

test('malformed, unsupported and invalid values do not block restoration', () => {
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  for (const search of ['?config=%%%', '?config=e30', '?config=abc&config=abc',
    `?config=${encode([2, [], 'DE', 'NW', []])}`]) {
    const target = state();
    share.restore(search, target);
    assert.equal(target.year, 2027);
  }
  const target = state();
  const data = [1, [9999, -4, 50], '__proto__', 'NW', [[true, -1, 'bad', '#fff', true]]];
  share.restore(`?config=${encode(data)}`, target);
  assert.equal(target.year, 2027);
  assert.equal(target.hVisible, 32);
  assert.equal(target.bVisible, 50);
  assert.equal(target.country, 'AT');
  assert.equal(target.monthSeparators.single.widthMm, 2);
  assert.equal(target.monthSeparators.single.header, true);
});

test('links created before themes keep their design and default to no selected theme', () => {
  const original = state();
  const url = new URL(share.createNextYearUrl(original));
  const data = JSON.parse(Buffer.from(url.searchParams.get('config'), 'base64url').toString('utf8'));
  data[1].splice(34);
  const restored = state();
  share.restore(`?config=${Buffer.from(JSON.stringify(data)).toString('base64url')}`, restored);
  assert.equal(restored.designStyle, 'gantt');
  assert.equal(restored.themeKey, null);
});

test('links created before design styles restore the classic design', () => {
  const original = state();
  const url = new URL(share.createNextYearUrl(original));
  const data = JSON.parse(Buffer.from(url.searchParams.get('config'), 'base64url').toString('utf8'));
  data[1].splice(33);
  const restored = state();
  share.restore(`?config=${Buffer.from(JSON.stringify(data)).toString('base64url')}`, restored);
  assert.equal(restored.designStyle, 'classic');
  assert.equal(restored.themeKey, null);
});

test('invalid current settings and out-of-range next year are reported', () => {
  const target = state();
  target.year = 2100;
  assert.throws(() => share.createNextYearUrl(target), /Folgejahr/);
  target.year = 2027;
  target.hVisible = 0;
  assert.throws(() => share.createNextYearUrl(target), /hVisible/);
});

test('new modes and appended head zone round trip without migrating old full configurations', () => {
  for (const designStyle of ['wochenagenda', 'notizatelier', 'fokus']) {
    const original = { ...state(), designStyle, monthLayout: 'single', subColumns: 1, headerHeightMm: 24 };
    const url = new URL(share.createNextYearUrl(original));
    const restored = state();
    share.restore(url.search, restored);
    assert.equal(restored.designStyle, designStyle);
    assert.equal(restored.headerHeightMm, 24);
    assert.equal(restored.hVisible, 32);
    assert.equal(restored.year, 2028);
    assert.throws(() => share.createCurrentUrl({ ...original, monthLayout: 'double' }), /einspaltige/);
    assert.throws(() => share.createCurrentUrl({ ...original, subColumns: 4 }), /Zusatzspalte/);
  }
  const url = new URL(share.createCurrentUrl(state()));
  const data = JSON.parse(Buffer.from(url.searchParams.get('config'), 'base64url'));
  data[1].splice(share.calendarSettingNames.indexOf('headerHeightMm'));
  const restored = { ...state(), headerHeightMm: 22 };
  share.restore(`?config=${Buffer.from(JSON.stringify(data)).toString('base64url')}`, restored);
  assert.equal(restored.headerHeightMm, null);
  assert.equal(restored.hVisible, 32);
  assert.equal(restored.bVisible, 42);
  const invalid = JSON.parse(Buffer.from(new URL(share.createCurrentUrl({
    ...state(), designStyle: 'fokus', monthLayout: 'single', subColumns: 1, headerHeightMm: 22
  })).searchParams.get('config'), 'base64url'));
  invalid[1][9] = 4;
  const before = structuredClone(restored);
  const error = share.restore(`?config=${Buffer.from(JSON.stringify(invalid)).toString('base64url')}`, restored);
  assert.match(error, /nicht geladen.*Zusatzspalte/);
  assert.deepEqual(JSON.parse(JSON.stringify(restored)), before);
});

test('a 15 mm head zone is accepted and round-trips through shared settings', () => {
  const original = { ...state(), designStyle: 'classic', monthLayout: 'single', headerHeightMm: 15 };
  const url = new URL(share.createCurrentUrl(original));
  const restored = { ...original, headerHeightMm: 22 };
  share.restore(url.search, restored);
  assert.equal(restored.headerHeightMm, 15);
  assert.throws(() => share.createCurrentUrl({ ...original, headerHeightMm: 9 }), /headerHeightMm/);
});

test('calendar week position round trips and old links restore the original layout', () => {
  for (const calendarWeekPosition of ['auto', 'left', 'right']) {
    const url = new URL(share.createCurrentUrl({ ...state(), calendarWeekPosition }));
    const restored = { ...state(), calendarWeekPosition: 'right' };
    share.restore(url.search, restored);
    assert.equal(restored.calendarWeekPosition, calendarWeekPosition);
  }
  const url = new URL(share.createCurrentUrl({ ...state(), calendarWeekPosition: 'left' }));
  const data = JSON.parse(Buffer.from(url.searchParams.get('config'), 'base64url'));
  data[1].splice(share.calendarSettingNames.indexOf('calendarWeekPosition'));
  const restored = { ...state(), calendarWeekPosition: 'right' };
  share.restore(`?config=${Buffer.from(JSON.stringify(data)).toString('base64url')}`, restored);
  assert.equal(restored.calendarWeekPosition, 'auto');
  assert.throws(() => share.createCurrentUrl({ ...state(), calendarWeekPosition: 'invalid' }), /calendarWeekPosition/);
});

test('day content alignment round trips and older links default to center', () => {
  for (const dayContentAlignment of ['top', 'center', 'bottom']) {
    const url = new URL(share.createCurrentUrl({ ...state(), dayContentAlignment }));
    const restored = { ...state(), dayContentAlignment: 'bottom' };
    share.restore(url.search, restored);
    assert.equal(restored.dayContentAlignment, dayContentAlignment);
  }
  const data = JSON.parse(Buffer.from(new URL(share.createCurrentUrl({ ...state(), dayContentAlignment: 'top' })).searchParams.get('config'), 'base64url'));
  data[1].splice(share.calendarSettingNames.indexOf('dayContentAlignment'));
  const restored = { ...state(), dayContentAlignment: 'bottom' };
  share.restore(`?config=${Buffer.from(JSON.stringify(data)).toString('base64url')}`, restored);
  assert.equal(restored.dayContentAlignment, 'center');
  assert.throws(() => share.createCurrentUrl({ ...state(), dayContentAlignment: 'invalid' }), /dayContentAlignment/);
});

test('day cell padding round trips and older links default to 2 mm', () => {
  for (const dayCellPaddingMm of [0, 1.5, 10]) {
    const url = new URL(share.createCurrentUrl({ ...state(), dayCellPaddingMm }));
    const restored = { ...state(), dayCellPaddingMm: 7 };
    share.restore(url.search, restored);
    assert.equal(restored.dayCellPaddingMm, dayCellPaddingMm);
  }
  const data = JSON.parse(Buffer.from(new URL(share.createCurrentUrl(state())).searchParams.get('config'), 'base64url'));
  data[1].splice(share.calendarSettingNames.indexOf('dayCellPaddingMm'));
  const restored = { ...state(), dayCellPaddingMm: 7 };
  share.restore(`?config=${Buffer.from(JSON.stringify(data)).toString('base64url')}`, restored);
  assert.equal(restored.dayCellPaddingMm, 2);
  for (const dayCellPaddingMm of [-1, 11, NaN]) {
    assert.throws(() => share.createCurrentUrl({ ...state(), dayCellPaddingMm }), /dayCellPaddingMm/);
  }
});
