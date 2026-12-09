// One fixed colour per category so a category looks the same on every screen.
const colors = {
  Food: '#eab308',
  Transport: '#3b82f6',
  Rent: '#8b5cf6',
  'Airtime/Data': '#06b6d4',
  Bills: '#ef4444',
  Health: '#10b981',
  Entertainment: '#ec4899',
  Shopping: '#f97316',
  Savings: '#84cc16',
  Other: '#94a3b8',
};

export function categoryColor(name) {
  return colors[name] || colors.Other;
}