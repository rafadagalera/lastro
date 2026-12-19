import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import { rolling, compound } from "./inflation";
import "./style.css";
const pct = (n) =>
  n.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + "%";
const label = (m) =>
  new Date(m + "-01T12:00:00")
    .toLocaleDateString("pt-BR", { month: "short", year: "2-digit" })
    .replace(" de ", " ");
const demo = import.meta.env.VITE_DEMO === "true";
function Dashboard({ points, fetched }) {
  const [span, range] = useState(24),
    [metric, choose] = useState("annual"),
    [amount, edit] = useState("1000");
  const series = rolling(points).slice(-span),
    last = series.at(-1),
    factor = compound(series);
  const csv =
    "mes,ipca,acumulado_12m\n" +
    series
      .map((p) => [p.month, p.rate, p.annual.toFixed(4)].join(","))
      .join("\n");
  return (
    <>
      <header>
        <strong>◒ Lastro</strong>
        <a href="https://github.com/rafadagalera/lastro">Código no GitHub ↗</a>
      </header>
      <main>
        <small>BRASIL　/　IPCA　 •　 {label(last.month)}</small>
        <h1>Inflação no Brasil</h1>
        <section>
          {[
            ["Último mês", last.rate],
            ["Últimos 12 meses", last.annual],
            ["Período · " + span + " meses", (factor - 1) * 100],
          ].map(([title, n]) => (
            <div key={title}>
              {title}
              <b>{pct(n)}</b>
            </div>
          ))}
        </section>
        <article>
          <nav>
            <select
              aria-label="Indicador"
              value={metric}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="annual">Acumulado em 12 meses</option>
              <option value="rate">Variação mensal</option>
            </select>
            <div>
              {[12, 24, 36, 60]
                .filter((n) => n <= points.length - 11)
                .map((n) => (
                  <button
                    key={n}
                    aria-pressed={n === span}
                    onClick={() => range(n)}
                  >
                    {n}m
                  </button>
                ))}
            </div>
          </nav>
          <ResponsiveContainer width="100%" height={290}>
            <AreaChart data={series} margin={{ right: 20, top: 15 }}>
              <defs>
                <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor="#008467" stopOpacity=".28" />
                  <stop offset="100%" stopColor="#008467" stopOpacity="0" />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="4 4" />
              <XAxis dataKey="month" tickFormatter={label} minTickGap={30} />
              <YAxis width={48} unit="%" />
              <ReferenceLine y={0} stroke="#80938d" />
              <Tooltip
                labelFormatter={label}
                formatter={(v) => [pct(v), "IPCA"]}
              />
              <Area
                dataKey={metric}
                stroke="#00785e"
                strokeWidth={3}
                fill="url(#fill)"
                isAnimationActive={
                  !matchMedia("(prefers-reduced-motion: reduce)").matches
                }
              />
            </AreaChart>
          </ResponsiveContainer>
          <nav>
            <span>
              {label(series[0].month)} — {label(last.month)}
            </span>
            <a
              download="lastro.csv"
              href={"data:text/csv;charset=utf-8," + encodeURIComponent(csv)}
            >
              Baixar CSV ↓
            </a>
          </nav>
        </article>
        <aside>
          <div>
            <small>PODER DE COMPRA</small>
            <h2>Quanto no fim do período?</h2>Correção pelo IPCA dos {span}{" "}
            meses selecionados, incluindo o primeiro e o último.
          </div>
          <label>
            Valor inicial (R$)
            <input
              type="number"
              min="0"
              step="0.01"
              value={amount}
              onChange={(e) => edit(e.target.value)}
            />
          </label>
          <div>
            Valor corrigido
            <b>
              {amount && +amount >= 0
                ? (+amount * factor).toLocaleString("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                  })
                : "—"}
            </b>
          </div>
        </aside>
        <footer>
          <a href="https://api.bcb.gov.br/dados/serie/bcdata.sgs.433/dados/ultimos/12?formato=json">
            IBGE via Banco Central · SGS 433 ↗
          </a>{" "}
          · {demo ? "Cópia estática" : "Última coleta"} de{" "}
          {new Date(fetched).toLocaleString("pt-BR", {
            timeZone: "America/Sao_Paulo",
          })}{" "}
          (Brasília)
        </footer>
      </main>
    </>
  );
}
const root = createRoot(document.getElementById("root"));
fetch(demo ? "./snapshot.json" : "/api/ipca")
  .then((r) => r.json())
  .then((data) => root.render(<Dashboard {...data} />))
  .catch(() =>
    root.render(
      <p>
        Série indisponível.{" "}
        <button onClick={() => location.reload()}>Tentar novamente</button>
      </p>,
    ),
  );
