// Santa reviews a parsed program's manners. 50 or more is nice.
export function judge({ stats }) {
  const reasons = [];
  let score = 50;
  const note = (points, reason) => {
    score += points;
    reasons.push({ points, reason });
  };

  const manners = stats.pleases / Math.max(1, stats.statements);
  if (stats.pleases === 0) note(-20, 'You never said please.');
  else if (manners > 0.5) note(-10, `You said please ${stats.pleases} times. Santa can tell when he's being buttered up.`);
  else note(20, 'You said please.');

  if (stats.comments) note(10, 'You left a P.S. for whoever reads this next.');
  if (stats.catches) note(10, 'You planned for Krampus.');

  for (const { name, line } of stats.wrapped) {
    if (!stats.used.has(name)) note(-15, `You wrapped "${name}" on line ${line} and nobody ever opened it.`);
  }

  score = Math.max(0, Math.min(100, score));
  return { nice: score >= 50, score, reasons };
}
