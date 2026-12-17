import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { useDashboard } from "./dashboard";
import { sentiments } from "./data/blueskyData";
import { percent } from "./analytics";
import Comparison from "./Comparison";
import { Disclosure, MessageID, Tone, tones } from "./ui";

export default function TextAnalytics() {
  const { data, messages, summary, setFilter, navigate } = useDashboard();
  const [breadth, setBreadth] = useState(false);
  const byAuthors = [...summary].sort((a, b) => b.authors - a.authors);
  const examples = messages.filter(
    (m) => m.context && (!data.members || ["M002", "M015", "M031", "M010"].includes(m.id)),
  );
  const leaders = byAuthors.filter((t) => t.authors === byAuthors[0].authors);
  return (
    <div className="space-y-5">
      <div className="grid lg:grid-cols-[1.7fr_1fr] gap-5">
        <Comparison analytics breadth={breadth} sort={setBreadth} />
        <section className="panel inset">
          <h2>Sentiment split</h2>
          <div className="flex rounded-md overflow-hidden my-5">
            {sentiments.map((s, i) => (
              <div
                key={s}
                style={{
                  backgroundColor: ["#33a482", "#a6b3c4", "#ed7684", "#e3aa42"][i],
                  width: `${(100 * messages.filter((m) => m.sentiment === s).length) / messages.length}%`,
                }}
                className="h-3"
              />
            ))}
          </div>
          {sentiments.map((s) => {
            const count = messages.filter((m) => m.sentiment === s).length;
            return (
              <button
                key={s}
                onClick={() => setFilter("sentiment", s)}
                className="flex justify-between items-center py-2 w-full rounded hover:bg-paper px-1"
                disabled={!count}
              >
                <Tone value={s} />
                <span className="font-medium tabular-nums">
                  {count}
                  <span className="inline-block w-16 text-muted font-normal">
                    {Math.round((count / messages.length) * 100)}%
                  </span>
                </span>
              </button>
            );
          })}
          <div className="border-t border-line mt-4 pt-4 sub">
            <strong className="text-ink">{summary[0].theme}</strong> ranks first by volume (
            {summary[0].messages}). {leaders.map((t) => t.theme).join(" and ")}{" "}
            {leaders.length > 1 ? "tie for" : "leads in"} author breadth ({leaders[0].authors}).
          </div>
        </section>
      </div>
      <section className="panel overflow-hidden">
        <div className="flex items-center justify-between gap-2 p-5 flex-wrap">
          <h2>
            Theme & sentiment summary <span className="pill ml-1">Final v2</span>
          </h2>
          <button onClick={() => navigate("Validation")} className="link">
            Review validation <ArrowRight size={15} />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>Primary theme</th>
                <th>Messages</th>
                <th>Distinct authors</th>
                {sentiments.map((s) => (
                  <th key={s}>
                    <span className={`pill ${tones[s]}`}>{s}</span>
                  </th>
                ))}
                <th>% Negative</th>
              </tr>
            </thead>
            <tbody>
              {(breadth ? byAuthors : summary).map((t) => (
                <tr key={t.theme}>
                  <td>
                    <button className="link" onClick={() => setFilter("theme", t.theme)}>
                      {t.theme}
                    </button>
                  </td>
                  <td>{t.messages}</td>
                  <td>{t.authors}</td>
                  {sentiments.map((s) => (
                    <td key={s}>{t.rows.filter((m) => m.sentiment === s).length}</td>
                  ))}
                  <td className="font-medium text-rose-700">
                    {percent(t.rows.filter((m) => m.sentiment === "Negative").length / t.messages)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="panel inset">
        <h2>Label context</h2>
        <div className="grid gap-4 sm:grid-cols-2 mt-4 mb-2">
          {examples.map((m) => (
            <div key={m.id} className="rounded-lg bg-paper p-4">
              <div className="flex gap-2 items-center">
                <MessageID id={m.id} />
                <span className="font-medium">{m.cue}</span>
                <Tone value={m.sentiment} />
              </div>
              <p className="mt-3 whitespace-pre-wrap break-words">{m.text}</p>
              <p className="sub mt-2">{m.context}</p>
            </div>
          ))}
          {!examples.length && <p className="sub">No context notes for this selection.</p>}
        </div>
        <div className="divide-y divide-line mt-5">
          <h3 className="pb-3">Codebook & tie-breaking rules</h3>
          {data.codebook?.map((row) => (
            <Disclosure key={row.theme} title={`${row.priority} · ${row.theme}`}>
              <p>{row.description}</p>
              <p className="mt-2">{row.method}</p>
            </Disclosure>
          )) ?? <p className="sub">Import the complete workbook for label definitions.</p>}
        </div>
      </section>
    </div>
  );
}
