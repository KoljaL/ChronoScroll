window.CronoThemes = (function() {
  'use strict';

  const themes = {
    wood: {
      name: 'Holz & Leder (Sepia)',
      label: 'Holz & Sepia',
      description: 'Warme Messinglinien auf Weiß',
      paperColor: '#ffffff',
      colorHeaderBg: '#ffffff',
      colorHeaderText: '#78350f',
      colorGrid: '#b5a28b',
      colorText: '#292524',
      colorSaturdayBg: '#a162071c',
      colorSaturdayText: '#44403c',
      colorSundayBg: '#b91c1c1c',
      colorSundayText: '#b91c1c',
      colorWeekendBg: '#a162071c',
      colorWeekendText: '#44403c',
      fontFamily: 'sans'
    },
    minimal: {
      name: 'Skandinavisch Minimal',
      label: 'Minimalist',
      description: 'Schwarz/Weiß, dezent',
      paperColor: '#ffffff',
      colorHeaderBg: '#ffffff',
      colorHeaderText: '#0f172a',
      colorGrid: '#e2e8f0',
      colorText: '#0f172a',
      colorSaturdayBg: '#64748b0d',
      colorSaturdayText: '#334155',
      colorSundayBg: '#47556914',
      colorSundayText: '#0f172a',
      colorWeekendBg: '#64748b0d',
      colorWeekendText: '#334155',
      fontFamily: 'sans'
    },
    architect: {
      name: 'Architektur & Blueprint',
      label: 'Blueprint',
      description: 'Technisch, gedecktes Blau auf Weiß',
      paperColor: '#ffffff',
      colorHeaderBg: '#ffffff',
      colorHeaderText: '#0369a1',
      colorGrid: '#cbd5e1',
      colorText: '#0f172a',
      colorSaturdayBg: '#0369a112',
      colorSaturdayText: '#075985',
      colorSundayBg: '#0369a11c',
      colorSundayText: '#075985',
      colorWeekendBg: '#0369a112',
      colorWeekendText: '#075985',
      fontFamily: 'sans'
    },
    sage: {
      name: 'Wald & Salbei (Natur)',
      label: 'Wald & Salbei',
      description: 'Dezentes Salbeigrün auf Weiß',
      paperColor: '#ffffff',
      colorHeaderBg: '#ffffff',
      colorHeaderText: '#166534',
      colorGrid: '#d1d5db',
      colorText: '#1f2937',
      colorSaturdayBg: '#3f621212',
      colorSaturdayText: '#3f6212',
      colorSundayBg: '#1665341c',
      colorSundayText: '#166534',
      colorWeekendBg: '#3f621212',
      colorWeekendText: '#3f6212',
      fontFamily: 'sans'
    },
    modern: {
      name: 'Modern Neutral',
      label: 'Modern Neutral',
      description: 'Klar, urban, dezente Kontraste',
      paperColor: '#ffffff',
      colorHeaderBg: '#ffffff',
      colorHeaderText: '#111827',
      colorGrid: '#d1d5db',
      colorText: '#111827',
      colorSaturdayBg: '#4b556313',
      colorSaturdayText: '#374151',
      colorSundayBg: '#3741511c',
      colorSundayText: '#1f2937',
      colorWeekendBg: '#4b556313',
      colorWeekendText: '#374151',
      fontFamily: 'sans'
    },
    coastal: {
      name: 'Küstenblau',
      label: 'Küstenblau',
      description: 'Frisch, hell, druckfreundlich',
      paperColor: '#ffffff',
      colorHeaderBg: '#ffffff',
      colorHeaderText: '#1e3a8a',
      colorGrid: '#cbd5e1',
      colorText: '#1e293b',
      colorSaturdayBg: '#1d4ed814',
      colorSaturdayText: '#1d4ed8',
      colorSundayBg: '#0369a11c',
      colorSundayText: '#075985',
      colorWeekendBg: '#1d4ed814',
      colorWeekendText: '#1d4ed8',
      fontFamily: 'sans'
    },
    warm: {
      name: 'Warm Klassisch',
      label: 'Warm Klassisch',
      description: 'Warme Grautöne und helle Akzente auf Weiß',
      paperColor: '#ffffff',
      colorHeaderBg: '#ffffff',
      colorHeaderText: '#78350f',
      colorGrid: '#d6d3d1',
      colorText: '#292524',
      colorSaturdayBg: '#a1620714',
      colorSaturdayText: '#44403c',
      colorSundayBg: '#991b1b1c',
      colorSundayText: '#991b1b',
      colorWeekendBg: '#a1620714',
      colorWeekendText: '#44403c',
      fontFamily: 'sans'
    }
  };
  const keys = Object.keys(themes);

  function isValidKey(key) {
    return keys.includes(key);
  }

  function apply(state, key) {
    if (!isValidKey(key)) return false;
    const values = { ...themes[key] };
    delete values.name;
    delete values.label;
    delete values.description;
    Object.assign(state, values, { themeKey: key, monthHeaderTextColor: values.colorHeaderText });
    return true;
  }

  function colorRoles(state) {
    const text = state.colorText || '#000000';
    const weekendText = state.colorWeekendText || text;
    return {
      paper: state.paperColor || '#ffffff',
      grid: state.colorGrid || '#000000',
      text,
      header: {
        background: state.colorHeaderBg || state.paperColor || '#ffffff',
        text: state.colorHeaderText || text
      },
      saturday: {
        background: state.colorSaturdayBg || state.colorWeekendBg || state.paperColor || '#ffffff',
        text: state.colorSaturdayText || weekendText
      },
      sunday: {
        background: state.colorSundayBg || state.colorWeekendBg || state.paperColor || '#ffffff',
        text: state.colorSundayText || weekendText
      },
      highlight: state.colorSundayText || state.colorHeaderText || text
    };
  }

  return { themes, keys, isValidKey, apply, colorRoles };
})();
