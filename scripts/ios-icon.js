#!/usr/bin/env node
// Wstawia do projektu Xcode ikonę aplikacji w dwóch wersjach: zwykłej (assets/icon-only.png) i dla ciemnego trybu iOS 18+ (assets/icon-dark.png, samo logo bez tła).
// Użycie: node scripts/ios-icon.js <folder projektu gen/apple>
const fs = require('fs');
const path = require('path');
const assets = path.join(__dirname, '../assets');
const set = path.join(process.argv[2], 'Assets.xcassets/AppIcon.appiconset');
if (!fs.existsSync(set)) throw new Error('Brak zestawu ikon: ' + set);
for (const f of fs.readdirSync(set)) fs.unlinkSync(path.join(set, f));
fs.copyFileSync(path.join(assets, 'icon-only.png'), path.join(set, 'AppIcon.png'));
fs.copyFileSync(path.join(assets, 'icon-dark.png'), path.join(set, 'AppIcon-Dark.png'));
const base = { idiom: 'universal', platform: 'ios', size: '1024x1024' };
const images = [
  { ...base, filename: 'AppIcon.png' },
  { ...base, filename: 'AppIcon-Dark.png', appearances: [{ appearance: 'luminosity', value: 'dark' }] },
];
fs.writeFileSync(path.join(set, 'Contents.json'), JSON.stringify({ images, info: { version: 1, author: 'xcode' } }, null, 2) + '\n');
console.log('Ikona iOS: zwykła i ciemna');
