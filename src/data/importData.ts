import Papa from "papaparse";
import {
  sample,
  fromWorkbook,
  sentiments,
  type Account,
  type Dataset,
  type Message,
  type Sentiment,
  type Thread,
} from "./blueskyData.ts";
import { group5BlueskyData, sheetNames, type Group5Workbook } from "./group5BlueskyData.ts";
import { unique } from "../analytics.ts";

type Row = Record<string, unknown>;
const clean = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const normalize = (key: string) => key.toLowerCase().replace(/[ _-]/g, "");
function dateOnly(raw: unknown) {
  const date = clean(raw).slice(0, 10);
  if (!date) return undefined;
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  )
    throw new Error(`Invalid date "${date}". Use YYYY-MM-DD.`);
  return date;
}

function postLink(value: unknown) {
  const url = clean(value);
  if (!url) return undefined;
  if (!/^https:\/\/bsky\.app\/profile\/[^/?#]+\/post\/[a-z0-9]+/i.test(url))
    throw new Error("Seed URLs must be https://bsky.app/profile/…/post/… links.");
  return url;
}

export async function readWorkbook(buffer: ArrayBuffer) {
  const { default: read } = await import("read-excel-file");
  const workbook = {} as Group5Workbook;
  for (const sheet of sheetNames) {
    const rows = await read(buffer, { sheet, trim: false });
    workbook[sheet] = rows.map((row) =>
      row.map((cell) =>
        cell == null
          ? null
          : typeof cell === "object"
            ? (cell as Date).toISOString()
            : typeof cell === "function"
              ? null
              : cell,
      ),
    );
  }
  return fromWorkbook(workbook);
}
export function parseData(text: string, csv: boolean): Dataset {
  let raw;
  if (csv) {
    const parsed = Papa.parse<Row>(text, { header: true, skipEmptyLines: "greedy" });
    if (parsed.errors.length) throw new Error(`CSV: ${parsed.errors[0].message}`);
    raw = parsed.data;
  } else raw = JSON.parse(text.replace(/^\uFEFF/, ""));
  if (raw?.Messages) return fromWorkbook(raw);
  const input = Array.isArray(raw) ? { messages: raw } : raw;
  if (!Array.isArray(input?.messages) || !input.messages.length)
    throw new Error("Provide an array of messages or a dataset with a non-empty messages array.");

  const rows = input.messages.map((row: Row) =>
    Object.fromEntries(Object.entries(row).map(([k, v]) => [normalize(k), v])),
  ) as Row[];
  const ids = new Set<string>();
  const messages: Message[] = rows.map((r, i) => {
    const id = clean(r.id ?? r.messageid);
    const thread = clean(r.thread ?? r.threadid);
    const sender = clean(r.sender ?? r.senderid ?? r.authorid);
    const recipient = clean(r.recipient ?? r.recipientid).replace(/^—$/, "") || null;
    const theme = clean(r.theme ?? r.primarytheme ?? r.finalthemev2);
    const text = r.text ?? r.rawtext ?? r.textraw;
    const sentiment = sentiments.find(
      (s) => s.toLowerCase() === clean(r.sentiment ?? r.finalsentimentv2).toLowerCase(),
    );
    if (
      !/^M\d+$/.test(id) ||
      !/^T\d+$/.test(thread) ||
      !/^A\d+$/.test(sender) ||
      (recipient && !/^A\d+$/.test(recipient))
    )
      throw new Error(
        `Message ${i + 1}: use IDs like M001, T01 and A01. Leave recipient blank for a seed.`,
      );
    if (ids.has(id)) throw new Error(`Duplicate message ID: ${id}.`);
    ids.add(id);
    if (typeof text !== "string" || !text.trim() || !theme || !sentiment)
      throw new Error(
        `${id}: supply text, theme and a sentiment (Positive, Neutral, Negative or Mixed).`,
      );
    return {
      id,
      thread,
      sender,
      recipient,
      text,
      theme,
      sentiment: sentiment as Sentiment,
      date: dateOnly(r.date ?? r.postdate),
      initialTheme: clean(r.initialtheme ?? r.initialthemev1) || theme,
      initialSentiment:
        sentiments.find(
          (s) =>
            s.toLowerCase() === clean(r.initialsentiment ?? r.initialsentimentv1).toLowerCase(),
        ) ?? sentiment,
      cue: clean(r.cue ?? r.contextcue),
      edgeId: clean(r.edgeid),
      reviewer: clean(r.reviewer) || undefined,
      context: clean(r.context ?? r.contextnote) || undefined,
    };
  });

  const accounts: Account[] = unique(
    messages.flatMap((m) => (m.recipient ? [m.sender, m.recipient] : [m.sender])),
  )
    .sort()
    .map((id) => {
      const a = input.accounts?.find((item: Row) => item.id === id);
      const row = rows.find((_, i) => messages[i].sender === id);
      return {
        id,
        role: clean(a?.role ?? row?.role) || "Anonymized commuter",
        handle: clean(a?.handle ?? row?.handle) || undefined,
        distribution: clean(a?.distribution ?? row?.distribution) || undefined,
      };
    });
  const threads: Thread[] = unique(messages.map((m) => m.thread))
    .sort()
    .map((id) => {
      const t = input.threads?.find((item: Row) => item.id === id);
      const seedIndex = messages.findIndex((m) => m.thread === id && !m.recipient);
      const row = rows[seedIndex < 0 ? messages.findIndex((m) => m.thread === id) : seedIndex];
      return {
        id,
        seed: clean(t?.seed ?? row.seed) || messages[seedIndex]?.sender || "—",
        captured: dateOnly(t?.captured ?? row.captured),
        url: postLink(t?.url ?? row.url ?? row.seedurl),
      };
    });
  const exclusions = (input.exclusions ?? []).map((r: Row) => {
    if (!clean(r.reason) || !Number.isSafeInteger(r.count) || Number(r.count) < 0)
      throw new Error("Invalid exclusion reason or count.");
    return { reason: clean(r.reason), count: Number(r.count) };
  });
  return {
    messages,
    accounts,
    threads,
    exclusions,
    windowStart:
      dateOnly(input.windowStart) ?? messages.flatMap((m) => (m.date ? [m.date] : [])).sort()[0],
    windowEnd:
      dateOnly(input.windowEnd) ??
      messages
        .flatMap((m) => (m.date ? [m.date] : []))
        .sort()
        .at(-1),
    topic: clean(input.topic) || "Imported Bluesky posts",
    search: clean(input.search) || "Not provided",
    targetTheme: clean(input.targetTheme) || undefined,
  };
}

export function exampleFile(csv: boolean) {
  if (!csv) return JSON.stringify(group5BlueskyData, null, 2);
  return Papa.unparse(
    sample.messages.map((m) => {
      const thread = sample.threads.find((t) => t.id === m.thread)!;
      const account = sample.accounts.find((a) => a.id === m.sender)!;
      return {
        ...m,
        role: account.role,
        handle: account.handle,
        distribution: account.distribution,
        captured: thread.captured,
        url: thread.url,
      };
    }),
  );
}
