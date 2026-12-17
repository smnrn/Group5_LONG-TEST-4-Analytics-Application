import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useDashboard } from "./dashboard";
import { Choice, Hint, Segments } from "./ui";
import { percent, unique } from "./analytics";
import { issues } from "./data/blueskyData";

const short: Record<string, string> = {
  [issues.corridor]: "Corridor design",
  [issues.transit]: "Transit policy",
  [issues.safety]: "Lane safety",
};
const colors = ["#1683fa", "#a4ceff", "#586477", "#cbd1db"];

export default function Comparison({
  analytics = false,
  breadth = false,
  sort,
}: {
  analytics?: boolean;
  breadth?: boolean;
  sort?: (byAuthors: boolean) => void;
}) {
  const { summary, messages, setFilter } = useDashboard();
  const [mode, setMode] = useState("By theme");
  const byThread = mode === "By thread";
  const compact = window.matchMedia("(max-width: 640px)").matches;
  const top = summary.slice(0, 2);
  const safety = summary.find((t) => t.theme === issues.safety);
  const negative = safety?.rows.filter((m) => m.sentiment === "Negative").length ?? 0;
  const labels = byThread
    ? top.flatMap(({ theme }) => [
        `${short[theme] ?? theme} · Messages`,
        `${short[theme] ?? theme} · Authors`,
      ])
    : ["Messages", "Distinct authors"];
  const sorted = breadth ? [...summary].sort((a, b) => b.authors - a.authors) : summary;
  const chart = byThread
    ? unique(messages.map((m) => m.thread))
        .sort()
        .map((name) => ({
          name,
          values: top.flatMap((t) => {
            const rows = t.rows.filter((m) => m.thread === name);
            return [rows.length, unique(rows.map((m) => m.sender)).length];
          }),
        }))
    : sorted.map((row) => ({ name: row.theme, values: [row.messages, row.authors] }));
  const max = Math.max(...chart.flatMap((d) => d.values));
  const step = Math.max(1, Math.ceil(max / 4));
  const ticks = Array.from({ length: 1 + Math.ceil(max / step) }, (_, i) => i * step);
  const domain = [0, ticks.at(-1)!];

  return (
    <section className="panel inset flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2>{analytics ? "Theme breakdown" : "Issue comparison"}</h2>
          <Hint>
            {analytics
              ? "Rank each theme by post count or distinct senders."
              : "Compare themes or see the top two issues within each thread."}{" "}
            Select a bar to filter the dashboard.
          </Hint>
        </div>
        {analytics ? (
          <Segments
            options={["Message volume", "Distinct authors"]}
            value={breadth ? "Distinct authors" : "Message volume"}
            change={(v) => sort?.(v === "Distinct authors")}
          />
        ) : (
          <Choice
            label="Compare issues by"
            className="py-1.5 px-2.5 text-xs gap-2 shadow-none"
            value={mode}
            onChange={setMode}
            options={["By theme", "By thread"]}
          />
        )}
      </div>
      <div
        className={`flex flex-wrap items-center gap-x-5 gap-y-1.5 mt-3 mb-3 text-xs text-[#515c6b] ${byThread ? "grid grid-cols-2" : ""}`}
      >
        {labels.map((label, i) => (
          <div key={label} className="flex items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-[3px]" style={{ background: colors[i] }} />
            {label}
          </div>
        ))}
      </div>
      <div className="overflow-x-auto no-scrollbar flex-1 flex flex-col">
        <div
          className={`flex-1 relative ${analytics ? "min-h-[255px]" : "min-h-[198px]"}`}
          style={{ minWidth: chart.length * (compact ? 64 : byThread ? 84 : 104) }}
        >
          <div className="absolute inset-0">
            <ResponsiveContainer
              width="100%"
              height="100%"
              minWidth={0}
              initialDimension={{ width: 460, height: 220 }}
            >
              <BarChart
                data={chart}
                barCategoryGap={analytics ? "23%" : "19%"}
                barGap={byThread ? 2 : 4}
                margin={{ top: 22, bottom: 0, left: 0, right: 0 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 4" stroke="#dfe4eb" />
                <XAxis
                  dataKey="name"
                  axisLine={{ stroke: "#dfe4eb" }}
                  height={30}
                  tickMargin={12}
                  interval={0}
                  tickLine={false}
                  tickFormatter={(v) =>
                    compact && short[v]
                      ? short[v].split(" ")[0]
                      : (short[v] ?? (v.length > 10 ? v.slice(0, 9) + "…" : v))
                  }
                  tick={{ fill: "#505a68", fontSize: compact ? 10 : 12 }}
                />
                <YAxis
                  domain={domain}
                  ticks={ticks}
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tickMargin={9}
                  width={Math.max(32, 16 + String(domain[1]).length * 8)}
                  tick={{ fill: "#798290", fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ fill: "#f5f8fc" }}
                  contentStyle={{
                    fontSize: 12,
                    border: "1px solid #e3e6eb",
                    borderRadius: 10,
                    boxShadow: "0 2px 12px #15213b0a",
                  }}
                  itemStyle={{ color: "#374151" }}
                />
                {labels.map((label, i) => (
                  <Bar
                    key={label}
                    name={label}
                    fill={colors[i]}
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={
                      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
                    }
                    animationBegin={0}
                    animationDuration={420}
                    animationEasing="ease-out"
                    dataKey={`values[${i}]`}
                    maxBarSize={analytics ? 47 : 34}
                    className="cursor-pointer"
                    onClick={(_, index) =>
                      setFilter(byThread ? "thread" : "theme", chart[index].name)
                    }
                  >
                    <LabelList
                      dataKey={`values[${i}]`}
                      position="top"
                      offset={6}
                      fontSize={byThread ? 10 : 12}
                      fontWeight={500}
                      fill="#364151"
                    />
                  </Bar>
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      {!analytics && safety && !byThread && (
        <button
          className="flex items-center gap-2 mt-4 rounded-lg bg-rose-50/80 text-left px-3 py-2.5 text-xs text-rose-800 hover:bg-rose-100"
          onClick={() => setFilter("theme", issues.safety)}
        >
          <span className="size-1.5 bg-rose-400 rounded-full shrink-0" />
          <span>
            Lane Obstruction & Safety ·{" "}
            <strong className="font-semibold">
              {percent(negative / safety.messages)} negative
            </strong>{" "}
            ({negative}/{safety.messages})
          </span>
        </button>
      )}
    </section>
  );
}
