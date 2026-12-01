const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { jsPDF } = require('jspdf');

const root = path.resolve(__dirname, '..');
const context = { window: {}, atob };
vm.createContext(context);
for (const file of ['geometry', 'holidays', 'embeddedFonts', 'fontManager', 'designPresets', 'builtInPresets']) {
  vm.runInContext(fs.readFileSync(path.join(root, 'js', `${file}.js`), 'utf8'), context);
}
const { CronoGeometry: geometry, CronoDesigns: designs, CronoFonts: fonts,
  CronoHolidays: holidays, CronoEmbeddedFonts: embedded, CronoBuiltInPresets: catalog } = context.window;
const output = path.join(root, 'druckprobe');
fs.mkdirSync(output, { recursive: true });
const selections = [
  ['Atelier Notizbuch', 'atelier-zweispaltig'],
  ['Meisterwerkstatt', 'meisterwerkstatt'],
  ['Projekt-Matrix', 'gantt-vier-spuren'],
  ['Gantt Duo', 'gantt-duo'],
  ['Wochenagenda', 'wochenagenda'],
  ['Notizatelier', 'notizatelier'],
  ['Fokus-Checkliste', 'fokus-checkliste']
];
const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [420, 297], compress: true });
doc.setProperties({
  title: 'ChronoScroll – A3-Druckprobe, 100 %',
  subject: selections.map(([, slug], i) => `${i + 1}: ${slug}`).join('; '),
  creator: 'ChronoScroll'
});
const font = fonts.registerPdfFont(doc, 'sans');
const fontCss = ['normal', 'bold'].map(style =>
  `@font-face{font-family:"${embedded.sans.family}";font-weight:${style === 'bold' ? 700 : 400};src:url(data:font/ttf;base64,${embedded.sans.styles[style]}) format("truetype")}`).join('');
for (let page = 0; page < selections.length; page++) {
  const [prefix, slug] = selections[page];
  const preset = catalog.find(preset => preset.name.startsWith(prefix));
  if (!preset) throw new Error(`Druckvorlage fehlt: ${prefix}`);
  const state = { ...preset.state, year: 2028 };
  const geo = geometry.calculate(state);
  const events = [
    { title: 'Langer deutscher Feiertagsname / Projektbesprechung', start: '2028-09-04', end: '2028-09-04', color: state.categoryColors.public, type: 'public' },
    { title: 'Weiterer Termin & Gäste', start: '2028-09-04', end: '2028-09-04', color: state.categoryColors.custom, type: 'custom' }
  ];
  const months = holidays.get14MonthsData(state.year, events, state).slice(9, 12);
  const commands = months.flatMap((month, index) => designs.monthCommands(state, geo, month, 9 + index, index * geo.bMonthMm));
  if (geo.separatorWidthMm) {
    const separator = state.monthSeparators[geo.monthLayout];
    for (let index = 1; index < 3; index++) commands.push({
      type: 'rect', x: index * 140 - geo.separatorWidthMm / 2, y: separator.header ? 0 : geo.daysTopMm,
      w: geo.separatorWidthMm, h: 297 - (separator.header ? 0 : geo.daysTopMm),
      fill: true, fillColor: separator.colorMode === 'paper' ? state.paperColor : separator.color, width: 0
    });
  }
  if (page) doc.addPage([420, 297], 'landscape');
  designs.drawPdf(doc, commands, font, '#ffffff');
  const content = `<style>${fontCss}</style><rect width="420" height="297" fill="#ffffff"/>${designs.svgCommands(commands, embedded.sans.family).join('')}`;
  const svg = (width, height) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}mm" height="${height}mm" viewBox="0 0 ${width} ${height}">${content}</svg>\n`;
  fs.writeFileSync(path.join(output, `${slug}.svg`), svg(420, 297));
  fs.writeFileSync(path.join(output, `ausschnitt-${slug}.svg`), svg(140, 80));
}
doc.save(path.join(output, 'a3-druckprobe.pdf'));
console.log(`Druckprobe: ${selections.length} A3-Seiten (420 × 297 mm), SVG-Seiten und 140 × 80-mm-Ausschnitte in druckprobe/. Ohne Seitenanpassung bei 100 % drucken.`);
