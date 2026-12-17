import { CircleMinus, Layers3, MessageSquareText, UsersRound } from "lucide-react";
import { useDashboard } from "./dashboard";
import { percent, unique } from "./analytics";

function Trend({ values, name, rose }: { values: number[]; name: string; rose: boolean }) {
  const max = Math.max(...values, 1);
  const path = values
    .map((v, i) => {
      const x = (110 * i) / (values.length - 1);
      const y = 36 - (v / max) * 32;
      return i ? `S ${x - 3},${y} ${x},${y}` : `M 0,${y}`;
    })
    .join(" ");
  const color = rose ? "#f0687a" : "#1585ff";
  return (
    <svg className="overflow-visible" viewBox="0 0 110 42" aria-hidden="true">
      <defs>
        <linearGradient id={name} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor={color} stopOpacity=".19" />
          <stop offset="1" stopColor={color} stopOpacity=".01" />
        </linearGradient>
      </defs>
      <path d={`${path} V42 H0Z`} fill={`url(#${name})`} />
      <path
        pathLength="1"
        className="spark-line"
        d={path}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Metrics() {
  const { messages, data, navigate, filters, setFilter } = useDashboard();
  const threads = unique(messages.map((m) => m.thread)).sort();
  const counts = threads.map((t) => messages.filter((m) => m.thread === t).length);
  const dated = messages.filter((m) => m.date);
  const days = unique(data.messages.flatMap((m) => (m.date ? [m.date] : []))).sort();
  const trend = days.map((day) => dated.filter((m) => m.date === day));
  const negative = (items: typeof messages) =>
    items.filter((m) => m.sentiment === "Negative").length;
  const authors = (items: typeof messages) => unique(items.map((m) => m.sender)).length;
  const metrics = [
    {
      name: "Messages",
      value: messages.length,
      icon: MessageSquareText,
      values: trend.map((m) => m.length),
    },
    {
      name: "Unique authors",
      value: authors(messages),
      icon: UsersRound,
      values: trend.map(authors),
    },
    { name: "Threads", value: threads.length, icon: Layers3, values: counts },
    {
      name: "Negative sentiment",
      value: percent(negative(messages) / messages.length),
      icon: CircleMinus,
      values: trend.map((m) => negative(m) / (m.length || 1)),
    },
  ];
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {metrics.map(({ name, value, icon: Icon, values }, i) => (
        <button
          className={`metric panel text-left px-3.5 py-4 sm:px-5 sm:py-[18px] xl:px-[22px] ${i === 3 && filters.sentiment === "Negative" ? "border-rose-300" : ""}`}
          key={name}
          aria-label={`${name}: ${value}. ${["View messages", "View accounts", "View source log", "Toggle negative sentiment filter"][i]}`}
          onClick={() =>
            i === 3
              ? setFilter("sentiment", filters.sentiment === "Negative" ? "" : "Negative")
              : navigate("Data & Sources", 2 - i)
          }
        >
          <div className="text-[#555f70] flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-medium">
            <Icon size={17} className="hidden sm:block" />
            {name}
          </div>
          <div className="flex items-end justify-between gap-1 mt-2.5">
            <span
              key={value}
              className="value-change text-[26px] sm:text-[32px] font-semibold tracking-[-0.045em] leading-[1.13]"
            >
              {value}
            </span>
            <div
              className="w-[42%] max-w-[112px] min-w-0"
              title={
                i === 2
                  ? threads.map((id, j) => `${id}: ${counts[j]} messages`).join("\n")
                  : days
                      .map((d, j) => `${d}: ${i === 3 ? percent(values[j]) : values[j]}`)
                      .join("\n")
              }
            >
              {i === 2 ? (
                <div className="flex items-end gap-[6%] justify-end h-[30px] sm:h-[39px]">
                  {counts.map((n, j) => (
                    <span
                      key={threads[j]}
                      className="bg-[#63acff] rounded-t-[3px] w-[13%]"
                      style={{
                        height: `${(n / Math.max(...counts)) * 100}%`,
                        backgroundColor: n === Math.max(...counts) ? "#1683fa" : undefined,
                      }}
                    />
                  ))}
                </div>
              ) : (
                dated.length > 0 &&
                days.length > 1 && (
                  <Trend key={values.join()} values={values} name={`trend-${i}`} rose={i === 3} />
                )
              )}
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}
