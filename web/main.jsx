import Lab from "./Lab";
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
import "@fontsource/newsreader/latin-500.css";
import "./style.css";
function Icon({ download = false }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden="true"
    >
      <path
        d={
          download
            ? "M10 2v11m-5-5 5 5 5-5M3 13v4h14v-4"
            : "M4 16 16 4M5 4h11v11"
        }
      />
    </svg>
  );
}
function Engraving() {
  return (
    <svg
      className="engraving"
      viewBox="0 0 360 100"
      aria-hidden="true"
      preserveAspectRatio="none"
    >
      {Array.from({ length: 35 }, (_, i) => (
        <path
          key={i}
          d={`M-5 ${i * 2 + 30} C120 ${-100 + i * 6} 210 ${185 - i * 5} 365 ${i * 2 + 5}`}
        />
      ))}
    </svg>
  );
}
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
  React.useEffect(() => {
    if (location.hash === "#simulador")
      document.getElementById("simulador")?.scrollIntoView();
  }, []);
  const [span, range] = useState(points.length >= 35 ? 24 : 12),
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
        <strong>
          <svg
            width="32"
            height="32"
            viewBox="0 0 32 32"
            aria-hidden="true"
            fill="currentColor"
          >
            <path d="M2 2h8v20h20v8H2zM13 2h7v10h10v7H13zM23 2h7v7h-7z" />
          </svg>
          Lastro
        </strong>
        <a href="#simulador">Simulador</a>
        <a href="https://github.com/rafadagalera/lastro">
          GitHub <Icon />
        </a>
      </header>
      <main>
        <small>
          IPCA ·{" "}
          {new Date(last.month + "-01T12:00:00").toLocaleDateString("pt-BR", {
            month: "long",
            year: "numeric",
          })}
        </small>
        <h1>Inflação no Brasil</h1>
        <section aria-label="Resumo do IPCA">
          {[
            ["No mês", last.rate],
            ["Em 12 meses", last.annual],
            ["Em " + span + " meses", (factor - 1) * 100],
          ]
            .slice(0, span === 12 ? 2 : 3)
            .map(([title, n]) => (
              <div key={title}>
                {title}
                <b>{pct(n)}</b>
              </div>
            ))}
        </section>
        <div className="workspace">
          <article>
            <h2>Histórico do IPCA</h2>
            <nav aria-label="Indicador e período">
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
                      aria-label={n + "m, " + n + " meses"}
                      aria-pressed={n === span}
                      onClick={() => range(n)}
                    >
                      {n}m
                    </button>
                  ))}
              </div>
            </nav>
            <ResponsiveContainer width="100%" height={254}>
              <AreaChart data={series} margin={{ right: 20, top: 15 }}>
                <defs>
                  <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                    <stop stopColor="#008467" stopOpacity=".28" />
                    <stop offset="100%" stopColor="#008467" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#dce6df" />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tickMargin={9}
                  tickFormatter={label}
                  minTickGap={26}
                />
                <YAxis
                  width={50}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(n) => n.toLocaleString("pt-BR") + "%"}
                />
                <ReferenceLine y={0} stroke="#80938d" />
                <Tooltip
                  labelFormatter={label}
                  formatter={(v) => [pct(v), "IPCA"]}
                />
                <Area
                  dataKey={metric}
                  stroke="#00785e"
                  strokeWidth={2.6}
                  fill="url(#fill)"
                  isAnimationActive={
                    !matchMedia("(prefers-reduced-motion: reduce)").matches
                  }
                />
              </AreaChart>
            </ResponsiveContainer>
            <nav aria-label="Exportação do histórico">
              <span>
                {label(series[0].month)} — {label(last.month)}
              </span>
              <a
                download="lastro.csv"
                href={"data:text/csv;charset=utf-8," + encodeURIComponent(csv)}
              >
                <Icon download /> Baixar CSV
              </a>
            </nav>
          </article>
          <aside>
            <h2>Poder de compra</h2>
            <p>
              Valor necessário para manter o poder de compra de{" "}
              {label(series[0].month)} até {label(last.month)}, incluindo os
              dois meses.
            </p>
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
            <div className="result">
              Valor corrigido em {span} meses
              <b aria-live="polite">
                {amount && +amount >= 0 && Number.isFinite(+amount * factor)
                  ? (+amount * factor).toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })
                  : "—"}
              </b>
            </div>
            <Engraving />
          </aside>
        </div>
        <Lab points={points} />
        <footer>
          <a href="https://api.bcb.gov.br/dados/serie/bcdata.sgs.433/dados/ultimos/12?formato=json">
            IBGE via Banco Central · SGS 433 <Icon />
          </a>{" "}
          <span>
            {demo ? "Cópia estática de" : "Coleta de"}{" "}
            {new Date(fetched).toLocaleString("pt-BR", {
              timeZone: "America/Sao_Paulo",
            })}{" "}
            (Brasília)
          </span>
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
