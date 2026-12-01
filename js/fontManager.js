/**
 * CRONOSCROLL — FONT LOADING AND PDF EMBEDDING
 * Bundled TTF fonts and local user uploads for preview and plotter PDFs.
 */

window.CronoFonts = (function() {
  'use strict';

  const styles = {
    normal: { weight: '400', style: 'normal' },
    bold: { weight: '700', style: 'normal' },
    italic: { weight: '400', style: 'italic' }
  };
  const customFamily = 'CronoScroll Custom';
  let customFont = null;
  let standardFontsLoaded = false;

  function getStandardFontKey(fontKey) {
    if (fontKey === 'serif' || fontKey === 'times') return 'serif';
    if (fontKey === 'mono' || fontKey === 'courier') return 'mono';
    return 'sans';
  }

  function decodeBase64(data) {
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  function encodeBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    const chunkSize = 0x8000;
    for (let offset = 0; offset < bytes.length; offset += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
    }
    return btoa(binary);
  }

  async function loadFamilyFaces(family, fontStyles) {
    const faces = await Promise.all(Object.entries(styles).map(async ([styleName, descriptors]) => {
      const face = new FontFace(family, decodeBase64(fontStyles[styleName]), descriptors);
      await face.load();
      return face;
    }));
    faces.forEach(face => document.fonts.add(face));
  }

  async function loadStandardFonts() {
    if (standardFontsLoaded) return;
    const fonts = window.CronoEmbeddedFonts;
    if (!fonts) throw new Error('Die eingebetteten Standardschriften sind nicht geladen.');
    await Promise.all(Object.values(fonts).map(font => loadFamilyFaces(font.family, font.styles)));
    standardFontsLoaded = true;
  }

  function getCustomStyles(base64) {
    return { normal: base64, bold: base64, italic: base64 };
  }

  function hasOversizedKerning(buffer) {
    const view = new DataView(buffer);
    if (view.byteLength < 12) return false;
    const tableCount = view.getUint16(4);
    if (tableCount > Math.floor((view.byteLength - 12) / 16)) return false;

    for (let i = 0; i < tableCount; i++) {
      const entry = 12 + i * 16;
      if (view.getUint32(entry) !== 0x6b65726e) continue;
      const offset = view.getUint32(entry + 8);
      const length = view.getUint32(entry + 12);
      if (offset > view.byteLength || length > view.byteLength - offset || length < 4) return false;
      if (view.getUint16(offset) !== 0) return false;

      const subtableCount = view.getUint16(offset + 2);
      const end = offset + length;
      let subtable = offset + 4;
      for (let j = 0; j < subtableCount; j++) {
        if (end - subtable < 6) return false;
        const subtableLength = view.getUint16(subtable + 2);
        const format = view.getUint16(subtable + 4) >> 8;
        if (format === 0 && end - subtable >= 14) {
          const pairCount = view.getUint16(subtable + 6);
          if (14 + pairCount * 6 > 0xffff && end - subtable >= 14 + pairCount * 6) return true;
        }
        if (subtableLength < 6 || subtableLength > end - subtable) return false;
        subtable += subtableLength;
      }
      return false;
    }
    return false;
  }

  async function loadCustomFont(file) {
    if (!/\.ttf$/i.test(file.name)) {
      throw new Error('Bitte eine TrueType-Datei mit der Endung .ttf auswählen.');
    }

    const buffer = await file.arrayBuffer();
    const signature = String.fromCharCode(...new Uint8Array(buffer, 0, Math.min(4, buffer.byteLength)));
    if (signature !== '\u0000\u0001\u0000\u0000' && signature !== 'true') {
      throw new Error('Die Datei ist keine unterstützte TTF-Schrift.');
    }

    const hasOversizedKernTable = hasOversizedKerning(buffer);
    const base64 = encodeBase64(buffer);
    const probe = new window.jspdf.jsPDF();
    probe.addFileToVFS('CronoScrollCustomProbe.ttf', base64);
    probe.addFont('CronoScrollCustomProbe.ttf', 'CronoScrollCustomProbe', 'normal');

    const fontStyles = getCustomStyles(base64);
    const faces = await Promise.all(Object.entries(styles).map(async ([styleName, descriptors]) => {
      const face = new FontFace(customFamily, decodeBase64(fontStyles[styleName]), descriptors);
      await face.load();
      return face;
    }));

    document.fonts.forEach(face => {
      if (face.family === customFamily) document.fonts.delete(face);
    });
    faces.forEach(face => document.fonts.add(face));
    customFont = {
      family: customFamily,
      pdfName: 'CronoScrollCustom',
      styles: fontStyles,
      fileName: file.name
    };
    return { fileName: file.name, hasOversizedKernTable };
  }

  function getCanvasFamily(fontKey) {
    if (fontKey === 'custom') return customFont ? `"${customFamily}"` : null;
    if (!standardFontsLoaded) return null;
    const font = window.CronoEmbeddedFonts[getStandardFontKey(fontKey)];
    return font ? `"${font.family}"` : null;
  }

  function getFontData(fontKey) {
    const font = fontKey === 'custom'
      ? customFont
      : window.CronoEmbeddedFonts[getStandardFontKey(fontKey)];
    if (!font) throw new Error('Die ausgewählte Schrift ist nicht verfügbar. Bitte erneut auswählen.');
    return font;
  }

  function registerPdfFont(doc, fontKey) {
    const font = getFontData(fontKey);
    if (!doc || typeof doc.addFileToVFS !== 'function' || typeof doc.addFont !== 'function') {
      throw new Error('Die PDF-Schrift kann in dieser Exportumgebung nicht registriert werden.');
    }
    Object.keys(styles).forEach((styleName) => {
      const fontData = font.styles[styleName];
      if (typeof fontData !== 'string' || !fontData) {
        throw new Error(`Der Schriftschnitt „${styleName}“ ist nicht verfügbar.`);
      }
      const fileName = `${font.pdfName}-${styleName}.ttf`;
      doc.addFileToVFS(fileName, fontData);
      doc.addFont(fileName, font.pdfName, styleName);
    });
    if (typeof doc.getFontList === 'function') {
      const registered = doc.getFontList();
      const familyStyles = registered && registered[font.pdfName];
      if (!familyStyles || Object.keys(styles).some(style => !familyStyles.includes(style))) {
        throw new Error('Nicht alle Schriftschnitte konnten in die PDF eingebettet werden.');
      }
    }
    return font.pdfName;
  }

  function hasCustomFont() {
    return customFont !== null;
  }

  function getCustomFontName() {
    return customFont ? customFont.fileName : '';
  }

  const metricCache = new Map();

  function measureTextMm(value, size, fontKey = 'sans', bold = false) {
    const font = getFontData(fontKey);
    const data = font.styles[bold ? 'bold' : 'normal'];
    let metric = metricCache.get(data);
    if (!metric) {
      const bytes = decodeBase64(data);
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const tables = {};
      for (let i = 0; i < view.getUint16(4); i++) {
        const p = 12 + i * 16;
        const tag = String.fromCharCode(...bytes.subarray(p, p + 4));
        tables[tag] = view.getUint32(p + 8);
      }
      const units = view.getUint16(tables.head + 18);
      const longLoca = view.getInt16(tables.head + 50) === 1;
      const advances = view.getUint16(tables.hhea + 34);
      let cmap, cmap12;
      for (let i = 0; i < view.getUint16(tables.cmap + 2); i++) {
        const p = tables.cmap + 4 + i * 8;
        const subtable = tables.cmap + view.getUint32(p + 4);
        if (view.getUint16(subtable) === 12) cmap12 = subtable;
        if (view.getUint16(subtable) === 4) {
          cmap = subtable;
          if (view.getUint16(p) === 3) break;
        }
      }
      cmap = cmap ?? cmap12;
      if (cmap === undefined) throw new Error('Die Schrift benötigt eine Unicode-Zeichentabelle (Format 4 oder 12).');
      const format12 = view.getUint16(cmap) === 12;
      const segments = format12 ? 0 : view.getUint16(cmap + 6) / 2;
      const ends = cmap + 14;
      const starts = ends + segments * 2 + 2;
      const deltas = starts + segments * 2;
      const offsets = deltas + segments * 2;
      const glyph = code => {
        if (format12) {
          for (let i = 0; i < view.getUint32(cmap + 12); i++) {
            const p = cmap + 16 + i * 12;
            if (code >= view.getUint32(p) && code <= view.getUint32(p + 4)) {
              return view.getUint32(p + 8) + code - view.getUint32(p);
            }
          }
          return 0;
        }
        for (let i = 0; i < segments; i++) {
          if (code > view.getUint16(ends + i * 2)) continue;
          if (code < view.getUint16(starts + i * 2)) return 0;
          const delta = view.getInt16(deltas + i * 2);
          const offset = view.getUint16(offsets + i * 2);
          if (!offset) return (code + delta) & 0xffff;
          const id = view.getUint16(offsets + i * 2 + offset + 2 * (code - view.getUint16(starts + i * 2)));
          return id ? (id + delta) & 0xffff : 0;
        }
        return 0;
      };
      metric = { view, tables, units, longLoca, advances, glyph };
      metricCache.set(data, metric);
    }
    const { view, tables, units, longLoca, advances, glyph } = metric;
    let width = 0, ascent = 0, descent = 0;
    for (const char of String(value)) {
      const id = glyph(char.codePointAt(0));
      width += view.getUint16(tables.hmtx + Math.min(id, advances - 1) * 4);
      const loca = index => longLoca
        ? view.getUint32(tables.loca + index * 4) : view.getUint16(tables.loca + index * 2) * 2;
      const offset = loca(id);
      if (loca(id + 1) > offset) {
        const p = tables.glyf + offset;
        ascent = Math.max(ascent, view.getInt16(p + 8));
        descent = Math.max(descent, -view.getInt16(p + 4));
      }
    }
    return { width: width / units * size, ascent: ascent / units * size, descent: descent / units * size };
  }

  return {
    loadStandardFonts,
    loadCustomFont,
    getCanvasFamily,
    registerPdfFont,
    hasCustomFont,
    getCustomFontName,
    measureTextMm,
    getFontData
  };
})();
