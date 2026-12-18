const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const context = { window: {} };
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js/geometry.js'), 'utf8'), context);

const calculate = context.window.CronoGeometry.calculate;

test('single-column layout keeps the existing calendar geometry', () => {
  const geo = calculate({ bVisible: 42, hVisible: 32, pufferLeft: 15, pufferRight: 15 });

  assert.equal(geo.bMonth, 14);
  assert.equal(geo.hDay, 1);
  assert.equal(geo.lTotal, 226);
  assert.equal(geo.dayColumns, 1);
  assert.deepEqual({ ...geo.getDayPosition(31) }, { column: 0, row: 30 });
});

test('back panel offsets enlarge CAD and BOM sizes without changing the visible window', () => {
  const geo = calculate({
    bVisible: 42,
    hVisible: 30,
    pufferLeft: 15,
    pufferRight: 15,
    backpanelOffsetWidthMm: 4,
    backpanelOffsetHeightMm: 2,
  });

  assert.equal(geo.bVisible, 42);
  assert.equal(geo.hVisible, 30);
  assert.equal(geo.backingBoardCm.width, 42.4);
  assert.equal(geo.backingBoardCm.height, 30.2);
});

test('zero offsets and zero buffers remain zero', () => {
    const geo = calculate({
      bVisible: 42, hVisible: 30, pufferLeft: 0, pufferRight: 0,
      backpanelOffsetWidthMm: 0, backpanelOffsetHeightMm: 0
    });
    assert.equal(geo.backingBoardCm.width, 42);
    assert.equal(geo.backingBoardCm.height, 30);
    assert.equal(geo.pufferLeftMm, 0);
    assert.equal(geo.pufferRightMm, 0);
});

test('translucent colors are blended onto the paper for PDF', () => {
  assert.equal(context.window.CronoGeometry.flattenColor('#ff00001c', '#ffffff'), '#ffe3e3');
  assert.equal(context.window.CronoGeometry.flattenColor('#ff000000', '#123456'), '#123456');
  assert.equal(context.window.CronoGeometry.flattenColor('#ff0000ff', '#123456'), '#ff0000');
});

test('QR placement preserves the requested gap and rejects an insufficient buffer', () => {
    const dependencies = {
      CronoShare: { createNextYearUrl: () => 'https://example.com' },
      qrcode: () => ({ addData() {}, make() {}, getModuleCount: () => 21 })
    };
    const state = { bVisible: 42, hVisible: 30, pufferRight: 15, qrGapMm: 40 };
    const geo = calculate(state);
    const qr = context.window.CronoGeometry.createQr(state, geo, dependencies);
    assert.equal(qr.size, 50);
    assert.equal(qr.x - (geo.lTotalMm - geo.pufferRightMm), 40);
    assert.ok(qr.x + qr.size <= geo.lTotalMm);
    for (const size of [30, 75, 100]) {
      assert.equal(context.window.CronoGeometry.createQr({ ...state, qrSizeMm: size }, geo, dependencies).size, size);
    }
    for (const size of [29, 101, NaN]) {
      assert.throws(() => context.window.CronoGeometry.createQr(
        { ...state, qrSizeMm: size }, geo, dependencies), /zwischen 30 und 100/);
    }
    const denseDependencies = {
      ...dependencies,
      qrcode: () => ({ addData() {}, make() {}, getModuleCount: () => 177 })
    };
    assert.ok(context.window.CronoGeometry.createQr(state, geo, denseDependencies).moduleSize >= 0.25);
    assert.throws(() => context.window.CronoGeometry.createQr(
      { ...state, qrSizeMm: 30 }, geo, denseDependencies), /Module.*zu klein/);
    assert.throws(() => context.window.CronoGeometry.createQr(
      { ...state, pufferRight: 8, qrSizeMm: 50 }, calculate({ ...state, pufferRight: 8 }), dependencies), /zu schmal/);
    assert.throws(() => context.window.CronoGeometry.createQr(
      { ...state, qrGapMm: 149 }, geo, dependencies), /zu schmal/);
    assert.equal(context.window.CronoGeometry.createQr({ ...state, qrEnabled: false }, geo, {}), null);
});

test('double-column layout preserves the physical dimensions and maps days 1–15 / 16–31', () => {
  const single = calculate({ bVisible: 42, hVisible: 32, pufferLeft: 15, pufferRight: 15 });
  const double = calculate({
    bVisible: 42,
    hVisible: 32,
    pufferLeft: 15,
    pufferRight: 15,
    monthLayout: 'double',
    subColumns: 2
  });

  assert.equal(double.bVisible, single.bVisible);
  assert.equal(double.hVisible, single.hVisible);
  assert.equal(double.bMonth, single.bMonth);
  assert.equal(double.lTotal, single.lTotal);
  assert.equal(double.hDay, 32 / 17);
  assert.equal(double.dayColumnWidth, 7);
  assert.equal(double.subColumnWidth, 3.5);
  assert.deepEqual({ ...double.getDayPosition(1) }, { column: 0, row: 0 });
  assert.deepEqual({ ...double.getDayPosition(15) }, { column: 0, row: 14 });
  assert.deepEqual({ ...double.getDayPosition(16) }, { column: 1, row: 0 });
  assert.deepEqual({ ...double.getDayPosition(31) }, { column: 1, row: 15 });
});

test('month separators reserve space only at real boundaries for both layouts', () => {
  for (const monthLayout of ['single', 'double']) {
    const geo = calculate({
      bVisible: 42, hVisible: 32, pufferLeft: 15, pufferRight: 15,
      monthLayout, subColumns: 2,
      monthSeparators: { [monthLayout]: { enabled: true, widthMm: 20 } }
    });

    const first = geo.getMonthMetrics(0);
    const middle = geo.getMonthMetrics(1);
    const last = geo.getMonthMetrics(13);
    assert.equal(geo.bMonth, 14);
    assert.equal(geo.lTotal, 226);
    assert.equal(first.leftInset, 0);
    assert.equal(first.rightInset, 1);
    assert.equal(middle.leftInset, 1);
    assert.equal(middle.rightInset, 1);
    assert.equal(last.leftInset, 1);
    assert.equal(last.rightInset, 0);
    assert.equal(middle.contentWidth, 12);
    assert.equal(middle.dayColumnWidth, monthLayout === 'double' ? 6 : 12);
  }
});

test('a thin separator preserves its exact millimetre width', () => {
  const geo = calculate({
    bVisible: 42, monthLayout: 'single',
    monthSeparators: { single: { enabled: true, widthMm: 0.1 } }
  });

  test('A3 head zone is independent of daily rows and keeps the roll length unchanged', () => {
    assert.equal(calculate({}).hVisibleMm, 297);
    for (const monthLayout of ['single', 'double']) {
      const geo = calculate({ monthLayout, headerHeightMm: 22 });
      assert.equal(geo.bVisibleMm, 420);
      assert.equal(geo.daysTopMm, 22);
      assert.ok(Math.abs(geo.getDayTopMm(31) + geo.hDayMm - 297) < 1e-9);
      assert.equal(geo.lTotalMm, 2260);
    }
    assert.equal(calculate({ headerHeightMm: 15 }).daysTopMm, 15);
    assert.throws(() => calculate({ headerHeightMm: 9 }), /Kopfzone/);
    assert.throws(() => calculate({ headerHeightMm: 41 }), /Kopfzone/);
    assert.throws(() => calculate({ designStyle: 'notizatelier', monthLayout: 'double' }), /einspaltige/);
    assert.throws(() => calculate({ designStyle: 'fokus', subColumns: 2 }), /Zusatzspalte/);
    const legacy = calculate({ hVisible: 30 });
    assert.equal(legacy.hDayMm, 300 / 32);
    assert.equal(legacy.daysTopMm, legacy.hDayMm);
  });
  assert.equal(geo.separatorWidthMm, 0.1);
  assert.ok(Math.abs(geo.getMonthMetrics(1).contentWidthMm - 139.9) < 1e-9);
});
