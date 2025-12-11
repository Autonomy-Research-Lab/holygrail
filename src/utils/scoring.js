const severityCost = {
  critical: 15,
  high: 10,
  medium: 5,
  low: 2,
  info: 0
};

export function computeScore(results) {
  let cost = 0;
  const breakdown = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
  for (const r of results) {
    if (!r || r.status === 'pass') continue;
    const sev = r.severity || 'info';
    const c = severityCost[sev] || 0;
    cost += c;
    breakdown[sev] = (breakdown[sev] || 0) + 1;
  }
  const score = Math.max(0, 100 - cost);
  return { score, breakdown };
}

export default { computeScore };
