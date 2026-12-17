import { useState } from "react";
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpDown } from "lucide-react";
import { networkOf, type Network } from "./analytics";
import { useDashboard } from "./dashboard";
import NetworkGraph from "./NetworkGraph";
import { Choice, Disclosure, MessageID } from "./ui";
import { connectors } from "./data/blueskyData";

function Rankings({ visible }: { visible: Network }) {
  const { filters, setFilter } = useDashboard();
  const [sort, setSort] = useState<"degree" | "weight" | "out">("degree");
  const [asc, setAsc] = useState(false);
  const ranks = [...visible.ranks].sort((a, b) => (a[sort] - b[sort]) * (asc ? 1 : -1));
  const leaders = {
    degree: Math.max(...ranks.map((r) => r.degree)),
    weight: Math.max(...ranks.map((r) => r.weight)),
    out: Math.max(...ranks.map((r) => r.out)),
  };
  const keys = ["degree", "weight", "out"] as const;
  return (
    <section className="panel overflow-hidden flex flex-col">
      <h2 className="p-5">Network rankings</h2>
      <div className="h-[320px] lg:h-0 flex-auto lg:flex-1 overflow-auto">
        <table>
          <thead className="sticky top-0 z-10">
            <tr>
              <th className="px-3 text-xs">Account</th>
              {keys.map((key) => {
                const Arrow = sort !== key ? ArrowUpDown : asc ? ArrowUp : ArrowDown;
                return (
                  <th
                    key={key}
                    className="px-2 text-xs text-center"
                    aria-sort={sort !== key ? "none" : asc ? "ascending" : "descending"}
                  >
                    <button
                      className="inline-flex items-center gap-1"
                      onClick={() => {
                        setSort(key);
                        setAsc(sort === key ? !asc : false);
                      }}
                    >
                      {key === "degree" ? "In-degree" : key === "weight" ? "Weighted in" : "Out"}
                      <Arrow size={13} />
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {ranks.map((r) => (
              <tr key={r.id}>
                <td className="py-2 px-3">
                  <span className="inline-block text-muted text-xs w-7">
                    {visible.ranks.indexOf(r) + 1}
                  </span>
                  <button
                    className="link"
                    onClick={() => setFilter("account", filters.account === r.id ? "" : r.id)}
                  >
                    {r.id}
                  </button>
                </td>
                {keys.map((k) => (
                  <td className="text-center p-2" key={k}>
                    <span
                      className={
                        leaders[k] && r[k] === leaders[k]
                          ? "pill px-3 font-semibold"
                          : "inline-block py-1"
                      }
                    >
                      {r[k]}
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="sub border-t border-line p-4 text-xs">
        In-degree counts distinct senders. Weighted in-degree counts all incoming replies. Leaders
        are highlighted in blue.
      </p>
    </section>
  );
}

export default function SocialNetwork() {
  const { messages, network, filters, data } = useDashboard();
  const [choice, setChoice] = useState("");
  const options = data.members
    ? connectors.filter((id) => network.nodes.includes(id))
    : network.nodes;
  const remove = Boolean(choice) && options.includes(choice);
  const candidate = remove ? choice : (options[0] ?? network.ranks[0].id);
  const visible = remove ? networkOf(messages, candidate) : network;
  const lost = network.edges.filter((e) => e.to === candidate || e.from === candidate);
  const previous = network.components.find((group) => group.includes(candidate))!;
  const fragments = visible.components.filter((group) => group.some((id) => previous.includes(id)));
  const relevant = visible.edges.filter((e) => previous.includes(e.from));
  return (
    <div className="space-y-5">
      <section className="panel inset">
        <div className="flex flex-wrap gap-5 justify-between items-center">
          <div>
            <h2>Connector stress test</h2>
            <div className="flex items-center flex-wrap gap-4 mt-3">
              {options.length ? (
                <>
                  <Choice
                    value={remove ? candidate : "No removal"}
                    onChange={(value) => setChoice(value === "No removal" ? "" : value)}
                    label="Candidate connector account"
                    options={["No removal", ...options]}
                    className="min-w-32"
                  />
                  <button
                    role="switch"
                    aria-checked={remove}
                    onClick={() => setChoice(remove ? "" : candidate)}
                    className="flex gap-2.5 items-center text-[13px] sm:text-sm font-medium"
                  >
                    <span
                      className={`flex items-center w-10 h-[23px] p-[3px] rounded-full transition-colors ${remove ? "bg-brand" : "bg-gray-300"}`}
                    >
                      <span
                        className={`size-[17px] bg-white rounded-full shadow-sm transition-transform ${remove ? "translate-x-[17px]" : ""}`}
                      />
                    </span>
                    Remove connector {candidate}
                  </button>
                </>
              ) : (
                <span className="sub">No tested connectors match your filters.</span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-5 lg:gap-8 flex-wrap">
            <p className="sub max-w-44">Largest weakly connected component (WCC)</p>
            <div className="flex items-center gap-6 text-center" aria-live="polite">
              <div>
                <p className="sub">Before</p>
                <strong className="font-semibold text-2xl">{network.largest}</strong>
              </div>
              <ArrowRight size={19} className="text-muted" />
              <div>
                <p className="sub">After</p>
                <strong
                  key={candidate + remove}
                  className="font-semibold block text-2xl text-ocean value-change"
                >
                  {visible.largest}
                </strong>
              </div>
              <div className="border-l border-line pl-5">
                <p className="sub">Drop</p>
                <strong className="text-2xl font-semibold">
                  {network.largest - visible.largest}
                </strong>
              </div>
            </div>
          </div>
        </div>
        {remove ? (
          <div
            key={candidate}
            className="mt-4 text-[13px] rounded-lg px-4 py-2.5 bg-wash text-[#24466a] value-change"
            aria-live="polite"
          >
            Removing <b>{candidate}</b> severs {lost.length} directed edges.{" "}
            {fragments.length > 1
              ? `Component sizes: ${fragments.map((g) => g.length).join(", ")}.`
              : previous.length === 1
                ? "The account was isolated."
                : "The remaining accounts in its group stay connected."}
            {lost.length <= 3 && (
              <span className="ml-2">
                {lost.map((e) => `${e.edgeIds.join(", ")} / ${e.ids.join(", ")}`).join(" · ")}
              </span>
            )}
          </div>
        ) : (
          <p className="sub mt-4">
            Baseline: {network.components.length}{" "}
            {network.components.length === 1 ? "component" : "components"}. Choose a connector to
            simulate removal without changing the dataset.
          </p>
        )}
      </section>
      <div className="grid lg:grid-cols-[1.65fr_minmax(385px,1fr)] gap-5">
        <NetworkGraph key={JSON.stringify(filters)} visible={visible} />
        <Rankings visible={visible} />
      </div>
      <section className="panel px-5 divide-y divide-line">
        {options.length > 0 && (
          <Disclosure
            key={`${remove}${candidate}`}
            title={`${remove ? "Removed edges" : "Edges at risk"} · ${candidate} (${lost.length})`}
            open={remove}
          >
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {lost.map((e) => (
                <div className="flex items-center flex-wrap gap-1.5" key={`${e.from}:${e.to}`}>
                  <b className="text-ink mr-1">
                    {e.edgeIds.join(", ")} · {e.from} → {e.to}
                  </b>
                  {e.ids.map((id) => (
                    <MessageID id={id} key={id} />
                  ))}
                </div>
              ))}
              {!lost.length && "No incident edges."}
            </div>
            {remove && relevant.length > 0 && (
              <div className="mt-4">
                <p className="font-medium text-ink mb-1">
                  Surviving connections within the original component
                </p>
                {relevant.map((e) => `${e.edgeIds.join(", ")} ${e.from} → ${e.to}`).join(" · ")}
              </div>
            )}
          </Disclosure>
        )}
        <Disclosure title="How to read the graph">
          Arrows point from a replying account to the direct parent author (the seed for top-level
          replies). Thicker arrows mean more messages. Seeds and self-replies do not form edges.
          Node size reflects in-degree. WCCs ignore edge direction and include isolated accounts.
        </Disclosure>
      </section>
    </div>
  );
}
