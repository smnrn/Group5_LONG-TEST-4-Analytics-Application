import {
  group5BlueskyData,
  sheetNames,
  type Cell,
  type Group5Workbook,
} from "./group5BlueskyData.ts";

export const sentiments = ["Positive", "Neutral", "Negative", "Mixed"] as const;
export type Sentiment = (typeof sentiments)[number];
export const issues = {
  corridor: "Corridor & Pedestrian Design",
  transit: "Transit Service, Governance & Funding",
  safety: "Lane Obstruction & Safety",
  other: "Other",
};
export const connectors = ["A02", "A09", "A33", "A01", "A29"];
export interface Account {
  id: string;
  role: string;
  handle?: string;
  distribution?: string;
}
export interface Thread {
  id: string;
  seed: string;
  url?: string;
  captured?: string;
  topic?: string;
  first?: string;
}
export interface Message {
  id: string;
  thread: string;
  sender: string;
  recipient: string | null;
  text: string;
  theme: string;
  sentiment: Sentiment;
  date?: string;
  initialTheme?: string;
  initialSentiment?: Sentiment;
  reviewer?: string;
  cue?: string;
  context?: string;
  edgeId?: string;
}
export interface Dataset {
  messages: Message[];
  accounts: Account[];
  threads: Thread[];
  topic: string;
  search: string;
  windowEnd?: string;
  windowStart?: string;
  targetTheme?: string;
  rationale?: string;
  members?: string;
  exclusions: { reason: string; count: number }[];
  codebook?: { theme: string; priority: string; description: string; method: string }[];
  kpis?: { name: string; formula: string; target: string }[];
}
const value = (cell: Cell) => String(cell ?? "").trim();
function tone(cell: Cell, id: string) {
  const result = sentiments.find((s) => s.toLowerCase() === value(cell).toLowerCase());
  if (!result) throw new Error(`Invalid sentiment for ${id}.`);
  return result;
}
function date(cell: Cell) {
  const day = value(cell).slice(0, 10);
  if (!/^\d{4}-\d\d-\d\d$/.test(day) || !Number.isFinite(Date.parse(day)))
    throw new Error("Use ISO dates or Excel date cells.");
  return day;
}

// The four tabular sections have different header offsets. Locate columns by
// their workbook names rather than relying on the position of a helper column.
function records(rows: Cell[][], key: string, pattern: RegExp) {
  const start = rows.findIndex((row) => row[0] === key);
  if (start < 0) throw new Error(`Missing workbook header: ${key}`);
  return rows
    .slice(start + 1)
    .filter((row) => pattern.test(value(row[0])))
    .map(
      (row) =>
        Object.fromEntries(rows[start].map((name, i) => [value(name), row[i]])) as Record<
          string,
          Cell
        >,
    );
}
export function fromWorkbook(book: Group5Workbook): Dataset {
  for (const sheet of sheetNames) {
    const rows = book[sheet];
    if (
      !Array.isArray(rows) ||
      !rows.length ||
      !rows.every(
        (row) =>
          Array.isArray(row) &&
          row.every((v) => v == null || ["string", "number", "boolean"].includes(typeof v)),
      )
    )
      throw new Error(`Missing or invalid sheet: ${sheet}`);
  }
  const scope = book.Scope_and_Source_Log;
  const metadata = (field: string) =>
    value(scope.find((row) => value(row[0]).startsWith(field))?.[1] ?? null);
  const sources = records(scope, "thread_id", /^T\d+$/);
  const threads = sources.map((t) => {
    const url = value(t.seed_post_url);
    if (!/^https:\/\/bsky\.app\/profile\/[^/]+\/post\/[a-z0-9]+$/i.test(url))
      throw new Error(`Invalid Bluesky seed URL: ${t.thread_id}`);
    return {
      id: value(t.thread_id),
      seed: value(t.seed_account_id),
      url,
      captured: date(t.capture_date),
      first: date(t.first_post_utc),
      topic: value(t.topic_summary),
    };
  });
  const accounts = records(book.Accounts, "account_id", /^A\d+$/).map((a) => ({
    id: value(a.account_id),
    role: value(a.role_category),
  }));
  const reviews = new Map(
    records(book.Validation_10, "message_id", /^M\d+$/).map((v) => [
      value(v.message_id),
      value(v.reviewer2_theme),
    ]),
  );
  const edges = new Map<string, string>();
  for (const e of records(book.Network_Edges, "edge_id", /^E\d+$/)) {
    for (const id of value(e.message_ids).match(/M\d+/g) ?? []) edges.set(id, value(e.edge_id));
  }
  const messages = records(book.Messages, "message_id", /^M\d+$/).map((m): Message => {
    const id = value(m.message_id),
      thread = value(m.thread_id),
      sender = value(m.author_id);
    const recipient = value(m.recipient_id).replace(/^—$/, "") || null;
    if (
      !threads.some((t) => t.id === thread) ||
      !accounts.some((a) => a.id === sender) ||
      (recipient && !accounts.some((a) => a.id === recipient))
    )
      throw new Error(`Unknown account or thread in ${id}.`);
    if (
      typeof m.text_raw !== "string" ||
      !m.text_raw.trim() ||
      !value(m.final_theme_v2) ||
      !value(m.initial_theme_v1)
    )
      throw new Error(`Missing post or labels for ${id}.`);
    return {
      id,
      thread,
      sender,
      recipient,
      text: m.text_raw,
      date: date(m.post_date),
      theme: value(m.final_theme_v2),
      sentiment: tone(m.final_sentiment_v2, id),
      initialTheme: value(m.initial_theme_v1),
      initialSentiment: tone(m.initial_sentiment_v1, id),
      reviewer: reviews.get(id),
      cue: value(m.context_cue),
      context: value(m.context_note),
      edgeId: edges.get(id),
    };
  });
  for (const list of [messages, accounts, threads])
    if (!list.length || new Set(list.map((row) => row.id)).size !== list.length)
      throw new Error("Check the workbook for duplicate IDs or empty tables.");
  const dates = messages.map((m) => m.date!).sort();
  const windowDates = metadata("Observation Window").match(/\d{4}-\d\d-\d\d/g);
  const codebook = book.Text_Analytics.filter((r) => /^(Priority |Fallback)/.test(value(r[1]))).map(
    (r) => ({
      theme: value(r[0]),
      priority: value(r[1]),
      description: value(r[2]),
      method: value(r[3]),
    }),
  );
  const kpis = book.Network_Rankings_WCC.slice(-3).map((row) => ({
    name: value(row[0]),
    formula: value(row[1]),
    target: value(row[5]),
  }));
  return {
    threads,
    accounts,
    messages,
    codebook,
    kpis,
    members: metadata("Group Members"),
    targetTheme: issues.corridor,
    topic: metadata("Chosen Topic"),
    search: metadata("Search Terms"),
    rationale: metadata("Philippine Check"),
    windowStart: windowDates?.[0] ?? dates[0],
    windowEnd: windowDates?.[1] ?? dates.at(-1),
    exclusions: sources
      .filter((r) => Number(r.exclusions_count) > 0)
      .map((r) => ({ reason: value(r.exclusion_note), count: Number(r.exclusions_count) })),
  };
}
export const sample = fromWorkbook(group5BlueskyData);
