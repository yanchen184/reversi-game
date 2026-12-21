/** Stone designs unlocked by total stars. Colours are [highlight, base, rim]. */
export const SKINS = [
  { id: 'dawn', need: 0, name: { en: 'Dawn & Dusk', zh: '晨曦與暮色' }, sun: ['#fff3b0', '#f5a524', '#b4690e'], moon: ['#eef4ff', '#8aa4d6', '#3f5687'] },
  { id: 'ember', need: 6, name: { en: 'Ember & Ash', zh: '餘燼與灰燼' }, sun: ['#ffd6a0', '#ff6b2c', '#a3300c'], moon: ['#e9e4e0', '#7d7470', '#3b3532'] },
  { id: 'lagoon', need: 12, name: { en: 'Lagoon', zh: '潟湖' }, sun: ['#d4fff2', '#25c6a0', '#0d7a62'], moon: ['#e3e8ff', '#5662d8', '#262c80'] },
  { id: 'blossom', need: 20, name: { en: 'Blossom', zh: '花開' }, sun: ['#ffe2ef', '#f2669e', '#a1245a'], moon: ['#f4ffe6', '#8cc34b', '#466b19'] },
  { id: 'frost', need: 30, name: { en: 'Frost', zh: '霜雪' }, sun: ['#ffffff', '#cfe8ff', '#6f9ac4'], moon: ['#c9d3e6', '#36415c', '#121828'] },
  { id: 'aurora', need: 45, name: { en: 'Aurora', zh: '極光' }, sun: ['#f1ffd8', '#7bf0a8', '#1d8f6a'], moon: ['#ffd9fb', '#b05ee8', '#5a1f8a'] },
  { id: 'starlight', need: 60, name: { en: 'Starlight', zh: '星光' }, sun: ['#fffbe0', '#ffd84d', '#c78f00'], moon: ['#dde6ff', '#1f2b6b', '#070b26'] },
];

export function skinById(id) {
  return SKINS.find((s) => s.id === id) || SKINS[0];
}
