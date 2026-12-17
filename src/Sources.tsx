import { useState } from "react";
import { ArrowRight, ExternalLink, Search, CircleCheckBig } from "lucide-react";
import { useDashboard } from "./dashboard";
import { displayDate, unique, windowLabel } from "./analytics";
import { Disclosure, MessageID, Tone } from "./ui";

const tabs = ["Source log", "Accounts", "Messages"];
const columns = [
  ["Thread ID", "Topic", "Seed author", "First post", "Captured", "Messages", "Bluesky seed post"],
  ["Account ID", "Role category", "Seed", "Active threads", "Posts", "In-degree", "Out-degree"],
  [
    "Message ID",
    "Thread",
    "Author → Recipient",
    "Raw post",
    "Initial v1",
    "Final v2",
    "Context cue",
  ],
];

export default function Sources() {
  const { data, messages, network, filters, showPost, setFilter, sourceTab } = useDashboard();
  const [tab, setTab] = useState(sourceTab ?? (Object.values(filters).some(Boolean) ? 2 : 0));
  const [query, setQuery] = useState("");
  const excluded = data.exclusions.reduce((n, e) => n + e.count, 0);
  const dates = unique(data.threads.map((t) => displayDate(t.captured)));
  const days =
    data.windowEnd && data.windowStart
      ? Math.round((Date.parse(data.windowEnd) - Date.parse(data.windowStart)) / 86400000)
      : null;
  const seeds = data.messages.filter((m) => !m.recipient);
  const seedAccounts = unique(seeds.map((m) => m.sender));
  const self = data.messages.filter((m) => m.sender === m.recipient).length;
  const replies = data.messages.length - seeds.length - self;
  const verified =
    data.messages.length >= 30 &&
    data.messages.length <= 50 &&
    data.threads.length >= 3 &&
    seedAccounts.length >= 2 &&
    replies >= 15 &&
    data.accounts.length >= 10 &&
    days !== null &&
    days >= 0 &&
    days < 30;
  const matches = (fields: (string | undefined | null)[]) =>
    fields.join(" ").toLowerCase().includes(query.toLowerCase().trim());
  const threads = data.threads.filter(
    (t) =>
      messages.some((m) => m.thread === t.id) &&
      matches([t.id, t.seed, t.captured, t.url, t.topic, t.first]),
  );
  const accounts = data.accounts.filter(
    (a) =>
      network.nodes.includes(a.id) &&
      matches([
        a.id,
        a.handle,
        a.role,
        a.distribution,
        ...messages.filter((m) => m.sender === a.id).map((m) => m.thread),
        seedAccounts.includes(a.id) ? "Seed" : "",
      ]),
  );
  const posts = messages.filter((m) =>
    matches([
      m.id,
      m.thread,
      m.sender,
      m.recipient,
      m.text,
      m.theme,
      m.sentiment,
      m.initialTheme,
      m.initialSentiment,
      m.cue,
      m.context,
    ]),
  );
  const count = [threads.length, accounts.length, posts.length][tab];
  function switchTo(n: number) {
    setTab(n);
    setQuery("");
  }

  return (
    <div className="space-y-5">
      <section className="panel inset pb-0 xl:pb-0">
        <div className="flex flex-wrap gap-4 items-center justify-between mb-5">
          <h2>Study scope & audit</h2>
          <div className="flex items-center gap-3">
            <span className="text-muted">
              <b className="text-ink mr-1">{data.messages.length + excluded}</b> collected
            </span>
            <ArrowRight size={17} className="text-muted" />
            <span className="text-ocean">
              <b className="mr-1">{data.messages.length}</b> retained
            </span>
            {data.members && !excluded && <span className="text-muted">· 0 duplicates</span>}
          </div>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr] gap-5 pb-5">
          {[
            ["Topic", data.topic.split(":")[0]],
            ["Capture date", dates.join(" · ")],
            [
              days ? `${days}-day window` : "Observation window",
              windowLabel(data.windowEnd, data.windowStart),
            ],
          ].map(([label, value]) => (
            <div key={label}>
              <div className="sub mb-1">{label}</div>
              <p>{value}</p>
            </div>
          ))}
        </div>
        <div
          className={`flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 text-[13px] rounded-lg ${verified ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}
        >
          <b className="inline-flex items-center gap-2 font-semibold">
            {verified && <CircleCheckBig size={16} />}
            {verified ? "Rubric Minimums Verified" : "Review rubric minimums"}
          </b>
          {[
            `${data.messages.length} usable messages`,
            `${data.threads.length} threads`,
            `${seedAccounts.length} seed accounts`,
            `${replies} valid replies`,
            `${data.accounts.length} distinct accounts`,
          ].map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
        {data.rationale && (
          <p className="sub mt-4">
            <strong className="text-ink font-medium">Philippine check:</strong>{" "}
            {data.rationale.split(". ")[0]}.
          </p>
        )}
        <Disclosure title="Search terms, selection rationale & exclusion log">
          <p className="mb-3">{data.rationale}</p>
          <p className="mb-3">{data.search}</p>
          <p>
            Network only: {self} self-interactions and {seeds.length} seed posts excluded. These
            posts remain in the text analysis.
          </p>
          {days !== null && (
            <p>
              {days} elapsed days · {days + 1} calendar dates including both endpoints.
            </p>
          )}
          {data.members && (
            <p className="my-3">
              <b>Group 5:</b> {data.members}
            </p>
          )}
          {data.exclusions.map(({ reason, count }, i) => (
            <p key={i} className="flex justify-between py-1 max-w-lg">
              {reason} <b>{count}</b>
            </p>
          ))}
          {!excluded && "No messages excluded."}
        </Disclosure>
      </section>
      <section className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4">
          <div className="flex gap-4 sm:gap-7">
            {tabs.map((t, i) => (
              <button
                key={t}
                aria-pressed={tab === i}
                className={`text-[13px] sm:text-sm font-medium leading-8 border-b-2 ${i === tab ? "border-brand text-ocean" : "border-transparent text-muted hover:text-ink"}`}
                onClick={() => switchTo(i)}
              >
                {t}
              </button>
            ))}
          </div>
          <label className="action shadow-none focus-within:ring-1 ring-brand">
            <Search size={16} className="text-muted" />
            <input
              type="search"
              className="outline-none font-normal"
              placeholder={`Search ${tabs[tab].toLowerCase()}`}
              aria-label="Search table"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        </div>
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                {columns[tab].map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tab === 0 &&
                threads.map((t) => (
                  <tr
                    key={t.id}
                    className="cursor-pointer"
                    onClick={() => {
                      setFilter("thread", t.id);
                      switchTo(2);
                    }}
                  >
                    <td>
                      <button className="link">{t.id}</button>
                    </td>
                    <td className="min-w-56 max-w-xs">{t.topic}</td>
                    <td>{t.seed}</td>
                    <td>{displayDate(t.first)}</td>
                    <td>{displayDate(t.captured)}</td>
                    <td>{messages.filter((m) => m.thread === t.id).length}</td>
                    <td>
                      {t.url ? (
                        <a
                          href={t.url}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="link max-w-full"
                        >
                          <span className="truncate max-w-72">{t.url.slice(8)}</span>
                          <ExternalLink size={14} />
                        </a>
                      ) : (
                        "Not provided"
                      )}
                    </td>
                  </tr>
                ))}
              {tab === 1 &&
                accounts.map((a) => {
                  const sent = messages.filter((m) => m.sender === a.id);
                  return (
                    <tr
                      key={a.id}
                      className="cursor-pointer"
                      onClick={() => {
                        setFilter("account", a.id);
                        switchTo(2);
                      }}
                    >
                      <td>
                        <button className="link">{a.id}</button>
                      </td>
                      <td>{[a.handle, a.role].filter(Boolean).join(" · ")}</td>
                      <td>
                        {data.threads
                          .filter((t) => t.seed === a.id)
                          .map((t) => t.id)
                          .join(", ") || "No"}
                      </td>
                      <td>{unique(sent.map((m) => m.thread)).join(" · ") || "—"}</td>
                      <td>{sent.length}</td>
                      <td>{network.ranks.find((r) => r.id === a.id)?.degree}</td>
                      <td>{network.ranks.find((r) => r.id === a.id)?.out}</td>
                    </tr>
                  );
                })}
              {tab === 2 &&
                posts.map((m) => (
                  <tr key={m.id} className="cursor-pointer" onClick={() => showPost(m.id)}>
                    <td>
                      <MessageID id={m.id} />
                    </td>
                    <td>{m.thread}</td>
                    <td>
                      {m.sender} → {m.recipient ?? "Seed"}
                    </td>
                    <td className="min-w-72 whitespace-pre-wrap break-words leading-relaxed max-w-md">
                      {m.text}
                    </td>
                    <td className="min-w-40">
                      <p className="mb-1">{m.initialTheme ?? "—"}</p>
                      {m.initialSentiment && <Tone value={m.initialSentiment} />}
                    </td>
                    <td className="min-w-40">
                      <p className="mb-1">{m.theme}</p>
                      <Tone value={m.sentiment} />
                    </td>
                    <td className="min-w-40">{m.cue || "—"}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <div className="border-t border-line p-4 sm:px-6 sub flex flex-wrap justify-between gap-2">
          <span>
            {count
              ? `${count} ${count === 1 ? "record" : "records"}`
              : "No results. Try a different search."}
          </span>
          {tab === 0 && <span>Choose a thread to inspect its messages.</span>}
        </div>
      </section>
    </div>
  );
}
