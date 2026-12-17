import { useState } from "react";
import { CircleCheck } from "lucide-react";
import { useDashboard } from "./dashboard";
import { unique, validateLabels } from "./analytics";
import { Choice, Disclosure, MessageID } from "./ui";

export default function Validation() {
  const { data, messages } = useDashboard();
  const [target, setTarget] = useState(data.targetTheme || data.messages[0].theme);
  const { matrix, rows, disagreements, precision, recall, f1, accuracy } = validateLabels(
    messages,
    target,
  );
  const options = unique([
    target,
    ...data.messages.flatMap((m) => [m.theme, m.reviewer || m.theme]),
  ]);
  const labels = [target, "All other themes"];
  const [cell, setCell] = useState<number>();
  const filtered = rows.filter(
    (m) =>
      cell === undefined ||
      ((m.initialTheme ?? m.theme) === target ? 0 : 2) + (m.reviewer === target ? 0 : 1) === cell,
  );
  return (
    <div className="space-y-5">
      <section className="panel inset">
        <div className="flex flex-wrap gap-3 justify-between items-center">
          <div>
            <h2>Independent blind validation</h2>
            <p className="sub mt-1">
              {rows.length} of {data.messages.filter((m) => m.reviewer).length} holdout messages in
              this selection
            </p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <span className="pill">
              <CircleCheck size={14} />
              Final summaries · Reconciled Version 2 (v2)
            </span>
            <Choice
              value={target}
              onChange={(v) => {
                setTarget(v);
                setCell(undefined);
              }}
              label="Target theme"
              options={options}
            />
          </div>
        </div>
        {!rows.length ? (
          <div className="mt-6 rounded-xl bg-paper text-muted p-5">
            No independently reviewed posts in this selection. Clear filters or supply a reviewer
            theme for each holdout post.
          </div>
        ) : (
          <div className="grid lg:grid-cols-[1.65fr_1fr] gap-8 border-t border-line mt-5 pt-6">
            <div>
              <h3>Confusion matrix · Initial v1 vs. reviewer 2</h3>
              <div className="grid grid-cols-[1fr_1.3fr_1.3fr] items-center gap-1.5 text-xs sm:text-sm mt-3 text-center">
                <div />
                <div className="col-span-2 text-muted">Independent reviewer</div>
                <div className="text-left text-muted">Predicted</div>
                {labels.map((label) => (
                  <span className="font-medium break-words" key={label}>
                    {label}
                  </span>
                ))}
                {matrix.map((row, i) => (
                  <div className="contents" key={i}>
                    <div className="text-left font-medium break-words">{labels[i]}</div>
                    {row.map((value, j) => {
                      const id = i * 2 + j;
                      return (
                        <button
                          className={`py-4 rounded-lg hover:ring-1 ring-brand ${cell === id ? "ring-2" : ""} ${i === j ? "text-ocean bg-[#e6f2ff]" : "text-gray-600 bg-paper"}`}
                          key={j}
                          aria-pressed={cell === id}
                          onClick={() => setCell(cell === id ? undefined : id)}
                        >
                          <span className="text-2xl font-semibold block">{value}</span>
                          <span className="text-xs">
                            {
                              [
                                "True positive",
                                "False positive",
                                "False negative",
                                "True negative",
                              ][id]
                            }
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 className="mb-3">Holdout scores</h3>
              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    ["Precision", precision, "TP / (TP + FP)"],
                    ["Recall", recall, "TP / (TP + FN)"],
                    ["F1-score", f1, "2TP / (2TP + FP + FN)"],
                    ["Accuracy", accuracy, "(TP + TN) / Total"],
                  ] as const
                ).map(([name, score, formula]) => (
                  <div key={name} className="panel p-3">
                    <span className="font-medium">
                      {name}
                      <span className="block sub text-xs">{formula}</span>
                    </span>
                    <strong className="block mt-1 text-2xl font-semibold tracking-tight">
                      {Number.isFinite(score) ? `${(score * 100).toFixed(1)}%` : "—"}
                    </strong>
                  </div>
                ))}
              </div>
              <p className="sub mt-3">Select a matrix cell to inspect its holdout messages.</p>
            </div>
          </div>
        )}
      </section>
      <div className="panel px-5">
        <Disclosure
          title={`Disagreement / difficult judgment analysis (${disagreements.length})`}
          open
        >
          {disagreements.map((m) => (
            <div key={m.id} className="py-2">
              <MessageID id={m.id} />{" "}
              <span className="ml-1 text-ink font-medium">
                {(m.initialTheme ?? m.theme) === target ? "FP" : "FN"} · {m.initialTheme ?? m.theme}{" "}
                vs. {m.reviewer}
              </span>
              <p className="mt-1">
                {data.members && m.id === "M018"
                  ? "The v1 rule matched “bike lane” as street design. The reviewer prioritized active parking and unsafe lane changes as an immediate hazard."
                  : data.members && ["M003", "M027"].includes(m.id)
                    ? `Without explicit street-design terms, v1 defaulted to Other. ${m.context}`
                    : m.context ||
                      `The two labels differ on whether “${target}” is primary. Review the full thread before relabeling.`}
              </p>
            </div>
          ))}
          {!disagreements.length &&
            (rows.length
              ? "All binary judgments agree for this selection."
              : "No comparisons available.")}
        </Disclosure>
      </div>
      <section className="panel overflow-hidden">
        <div className="p-5 flex gap-2 items-center justify-between">
          <h2>Holdout messages ({filtered.length})</h2>
          {cell !== undefined && (
            <button className="link" onClick={() => setCell(undefined)}>
              Clear cell filter
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>Message ID</th>
                <th>Initial v1</th>
                <th>Independent reviewer</th>
                <th>Binary judgment</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((m) => (
                <tr key={m.id}>
                  <td>
                    <MessageID id={m.id} />
                  </td>
                  <td>{m.initialTheme ?? m.theme}</td>
                  <td>{m.reviewer}</td>
                  <td>{disagreements.includes(m) ? "Disagree" : "Agree"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
