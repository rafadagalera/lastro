// All cash flows are in today's reais and occur at month end.
export function annuity(rate, months) {
  return rate === 0 ? months : Math.expm1(months * Math.log1p(rate)) / rate;
}
export function plan({
  initial,
  deposit,
  years,
  nominal,
  inflation,
  income,
  duration,
}) {
  const real = (nominal - inflation) / (100 + inflation);
  const monthly = Math.expm1(Math.log1p(real) / 12);
  const payout = -annuity(monthly, -duration * 12);
  const target = income * payout;
  const growth = annuity(monthly, years * 12);
  const required = Math.max(
    0,
    (target - initial * (1 + real) ** years) / growth,
  );
  const curve = Array.from({ length: years + 1 }, (_, year) => {
    const balance =
      initial * (1 + real) ** year + deposit * annuity(monthly, year * 12);
    return { year, balance, paid: initial + deposit * 12 * year };
  });
  const end = curve.at(-1).balance;
  return {
    real,
    target,
    required,
    curve,
    end,
    monthlyIncome: end / payout,
    future: end * (1 + inflation / 100) ** years,
  };
}

// Resample contiguous calendar blocks. Each path uses the same fixed nominal return.
export function stress(params, points, count = 1000) {
  const nominalFactor = (1 + params.nominal / 100) ** (1 / 12);
  const blocks = points.slice(11).map((_, i) => {
    let growth = 1,
      deposits = 0;
    for (const { rate } of points.slice(i, i + 12)) {
      const factor = nominalFactor / (1 + rate / 100);
      growth *= factor;
      deposits = deposits * factor + params.deposit;
    }
    return { growth, deposits };
  });
  if (!blocks.length) throw new RangeError("Missing inflation history");
  let seed = 433;
  function draw() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return blocks[Math.floor((seed / 4294967296) * blocks.length)];
  }
  const paths = Array(count).fill(params.initial);
  const annual = Array.from({ length: params.years }, (_, index) => {
    for (let i = 0; i < count; i++) {
      const { growth, deposits } = draw();
      paths[i] = paths[i] * growth + deposits;
    }
    const sorted = paths.slice().sort((a, b) => a - b);
    const q = (p) => sorted[Math.floor((count - 1) * p)];
    return { year: index + 1, low: q(0.1), median: q(0.5), high: q(0.9) };
  });
  return annual;
}
