export function compound(points) {
  return points.reduce((factor, { rate }) => factor * (1 + rate / 100), 1);
}
export function rolling(points) {
  return points.map((p, i) => ({
    ...p,
    annual: i < 11 ? null : (compound(points.slice(i - 11, i + 1)) - 1) * 100,
  }));
}
