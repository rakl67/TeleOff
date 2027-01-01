'use strict';
// Генерирует engine/catalog.json из catalog.js — его читает лёгкая оболочка на C#.
const fs = require('fs');
const path = require('path');
const { SECTIONS, ITEMS } = require('./catalog.js');

const out = {
  sections: SECTIONS,
  items: ITEMS.map((it) => ({
    id: it.id,
    section: it.section,
    title: it.title,
    what: it.what,
    stops: it.stops || '',
    risk: it.risk || 'safe',
    gpu: it.gpu || null,
    reboot: !!it.reboot,
    checks: it.checks,
  })),
};
const dst = path.join(__dirname, 'catalog.json');
fs.writeFileSync(dst, JSON.stringify(out), 'utf8');
console.log('catalog.json:', out.items.length, 'items,', out.sections.length, 'sections,', fs.statSync(dst).size, 'bytes');
