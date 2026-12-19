import React, { useState, useMemo } from "react";
import {
  LineChart,
  Line,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
  ResponsiveContainer,
} from "recharts";
import { plan, stress } from "./finance";
import "./lab.css";

const fields = [
  ["initial", "Saldo inicial (R$)", 20000, 0, 1e9],
  ["deposit", "Aporte mensal (R$)", 800, 0, 1e7],
  ["years", "Anos de aportes", 20, 1, 50],
  ["nominal", "Retorno nominal (% a.a.)", 9, -10, 30],
  ["inflation", "Inflação (% a.a.)", 4, -5, 20],
  ["income", "Renda mensal desejada (R$)", 4000, 0, 1e7],
  ["duration", "Anos de retiradas", 25, 1, 50],
];
const money = (n) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const compact = (n) =>
  n.toLocaleString("pt-BR", { notation: "compact", maximumFractionDigits: 1 });
const initialValues = Object.fromEntries(
  fields.map(([k, , v]) => [k, String(v)]),
);
export default function Lab({ points }) {
  const [values, set] = useState(initialValues);
  const [history, toggle] = useState(false);
  const invalid = fields.find(
    ([k, , v, min, max]) =>
      values[k] === "" ||
      +values[k] < min ||
      +values[k] > max ||
      (["years", "duration"].includes(k) && !Number.isInteger(+values[k])),
  );
  return (
    <section className="lab" id="simulador">
      <h2>Do aporte à renda</h2>
      <p>Simule quanto acumular e quanto retirar por mês, em reais de hoje.</p>
      <div className="labgrid">
        <form onSubmit={(e) => e.preventDefault()}>
          {fields.map(([key, name, , min, max]) => (
            <label key={key}>
              {name}
              <input
                type="number"
                step={["years", "duration"].includes(key) ? 1 : "any"}
                min={min}
                max={max}
                value={values[key]}
                aria-invalid={invalid?.[0] === key}
                onChange={(e) => set({ ...values, [key]: e.target.value })}
              />
            </label>
          ))}
          <button type="button" onClick={() => set(initialValues)}>
            Restaurar exemplo
          </button>
        </form>
        {invalid ? (
          <p role="alert">
            {invalid[1]} deve ficar entre {invalid[3]} e {invalid[4]}
            {["years", "duration"].includes(invalid[0])
              ? " em anos inteiros"
              : ""}
            .
          </p>
        ) : (
          <Results
            params={Object.fromEntries(
              Object.entries(values).map(([k, v]) => [k, +v]),
            )}
            points={points}
            history={history}
            toggle={toggle}
          />
        )}
      </div>
    </section>
  );
}
function Results({ params, points, history, toggle }) {
  const r = plan(params);
  const scenarios = useMemo(
    () => (history ? stress(params, points) : []),
    [
      history,
      points,
      params.initial,
      params.deposit,
      params.nominal,
      params.years,
    ],
  );
  const rows = history ? scenarios : r.curve;
  const lines = history
    ? [
        ["low", "P10", "#a44c18"],
        ["median", "Mediana", "#00785e"],
        ["high", "P90", "#50529a"],
      ]
    : [
        ["balance", "Saldo real", "#00785e"],
        ["paid", "Total investido", "#50529a"],
      ];
  const csv = [
    "ano," + lines.map((l) => l[1]).join(","),
    ...rows.map((row) =>
      [row.year, ...lines.map(([key]) => row[key].toFixed(2))].join(","),
    ),
  ].join("\n");
  return (
    <article>
      <nav aria-label="Modo de simulação">
        {["Projeção", "Cenários de inflação"].map((name, i) => (
          <button
            key={name}
            aria-pressed={history === !!i}
            onClick={() => toggle(!!i)}
          >
            {name}
          </button>
        ))}
      </nav>
      <div aria-live="polite" className="total">
        {history ? "Saldo mediano" : "Patrimônio real"} em {params.years} anos
        <b>{money(history ? rows.at(-1).median : r.end)}</b>
      </div>
      <div className="keys">
        {lines.map(([key, name, color]) => (
          <span key={key} style={{ color }}>
            {name}
          </span>
        ))}
      </div>
      <ResponsiveContainer width="100%" height={215}>
        <LineChart data={rows} margin={{ right: 15 }}>
          <CartesianGrid vertical={false} stroke="#dce6df" />
          <XAxis
            dataKey="year"
            minTickGap={22}
            tickFormatter={(v) => "Ano " + v}
          />
          <YAxis tickFormatter={compact} width={65} />
          <Tooltip labelFormatter={(v) => "Ano " + v} formatter={money} />
          {lines.map(([key, name, color], i) => (
            <Line
              key={key}
              name={name}
              dataKey={key}
              stroke={color}
              strokeDasharray={i === Number(history) ? undefined : "5 3"}
              strokeWidth={2.5}
              dot={rows.length < 3}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
      <dl>
        {(history
          ? [
              ["Percentil 10", money(rows.at(-1).low)],
              ["Percentil 90", money(rows.at(-1).high)],
            ]
          : [
              [
                "Juros reais ao ano",
                r.real.toLocaleString("pt-BR", {
                  style: "percent",
                  minimumFractionDigits: 2,
                }),
              ],
              ["Saldo nominal futuro", money(r.future)],
              [
                "Renda mensal por " + params.duration + " anos",
                money(r.monthlyIncome),
              ],
              ["Capital para a renda desejada", money(r.target)],
              ["Aporte mensal necessário", money(r.required)],
            ]
        ).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <p>
        {history
          ? "Mil trajetórias sorteiam blocos de 12 meses do IPCA de " +
            points[0].month +
            " a " +
            points.at(-1).month +
            ", com reposição. O retorno nominal fica fixo. A inflação digitada e a meta de renda não entram neste cálculo. P10 a P90 delimitam os 80% centrais da simulação. O histórico curto limita os cenários."
          : "Aportes e retiradas no fim do mês, reajustados pela inflação. A mesma taxa real vale nas duas fases. O cálculo da renda esgota o saldo na última retirada."}{" "}
        Sem impostos ou taxas. Simulação educativa, sem garantia de resultado.
      </p>
      <a
        download="lastro-simulacao.csv"
        href={"data:text/csv;charset=utf-8," + encodeURIComponent(csv)}
      >
        Exportar simulação em CSV
      </a>
    </article>
  );
}
