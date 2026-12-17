import type { Message } from "./data/blueskyData.ts";

export const initialFilters = { thread: "", theme: "", sentiment: "", account: "" };
export type Filters = typeof initialFilters;
export const unique = <T>(values: T[]) => [...new Set(values)];

export function filterMessages(messages: Message[], filters: Filters) {
  const { thread, theme, sentiment, account } = filters;
  return messages.filter(
    (m) =>
      (!thread || m.thread === thread) &&
      (!theme || m.theme === theme) &&
      (!sentiment || m.sentiment === sentiment) &&
      (!account || m.sender === account || m.recipient === account),
  );
}

export function summarize(messages: Message[]) {
  return unique(messages.map((m) => m.theme))
    .map((theme) => {
      const rows = messages.filter((m) => m.theme === theme);
      return {
        theme,
        messages: rows.length,
        authors: unique(rows.map((m) => m.sender)).length,
        rows,
      };
    })
    .sort((a, b) => b.messages - a.messages || b.authors - a.authors);
}

export interface Edge {
  from: string;
  to: string;
  ids: string[];
  edgeIds: string[];
}

export function networkOf(messages: Message[], removed?: string) {
  // Preserve isolates when a connector disappears. Rebuilding from the
  // surviving edges alone would undercount components.
  const nodes = unique(
    messages.flatMap((m) => (m.recipient ? [m.sender, m.recipient] : [m.sender])),
  )
    .filter((id) => id !== removed)
    .sort();
  const links = new Map<string, Edge>();
  for (const { sender: from, recipient: to, id, edgeId } of messages) {
    if (!to || from === to || removed === from || removed === to) continue;
    const key = `${from}:${to}`;
    const edge = links.get(key) ?? { from, to, ids: [], edgeIds: [] };
    edge.ids.push(id);
    if (edgeId && !edge.edgeIds.includes(edgeId)) edge.edgeIds.push(edgeId);
    links.set(key, edge);
  }
  const edges = [...links.values()].sort((a, b) =>
    a.edgeIds.join().localeCompare(b.edgeIds.join()),
  );
  const ranks = nodes
    .map((id) => {
      const incoming = edges.filter((e) => e.to === id);
      const degree = incoming.length;
      const weight = incoming.reduce((sum, e) => sum + e.ids.length, 0);
      return { id, degree, weight, out: edges.filter((e) => e.from === id).length };
    })
    .sort((a, b) => b.degree - a.degree || b.weight - a.weight || b.out - a.out);

  const neighbors = new Map(nodes.map((id) => [id, new Set<string>()]));
  for (const { from, to } of edges) {
    neighbors.get(from)?.add(to);
    neighbors.get(to)?.add(from);
  }
  const unseen = new Set(nodes);
  const components: string[][] = [];
  for (const node of unseen) {
    const group = [node];
    unseen.delete(node);
    for (const current of group) {
      neighbors.get(current)?.forEach((other) => {
        if (unseen.delete(other)) group.push(other);
      });
    }
    components.push(group);
  }
  components.sort((a, b) => b.length - a.length);
  return { nodes, edges, ranks, components, largest: components[0]?.length ?? 0 };
}
export type Network = ReturnType<typeof networkOf>;

export function validateLabels(messages: Message[], target: string) {
  const rows = messages.filter((m) => m.reviewer);
  const matrix = [
    [0, 0],
    [0, 0],
  ];
  for (const row of rows) {
    matrix[(row.initialTheme ?? row.theme) === target ? 0 : 1][row.reviewer === target ? 0 : 1]++;
  }
  const [[tp, fp], [fn, tn]] = matrix;
  const disagreements = rows.filter(
    (m) => ((m.initialTheme ?? m.theme) === target) !== (m.reviewer === target),
  );
  return {
    matrix,
    rows,
    disagreements,
    precision: tp / (tp + fp),
    recall: tp / (tp + fn),
    f1: (2 * tp) / (2 * tp + fp + fn),
    accuracy: (tp + tn) / rows.length,
  };
}

export const percent = (n: number) => (Number.isFinite(n) ? `${+(100 * n).toFixed(1)}%` : "—");
export function displayDate(date?: string) {
  if (!date) return "Not provided";
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function windowLabel(date?: string, first?: string) {
  if (!date) return "Undated sample";
  const start = first ?? date;
  if (start === date) return displayDate(date);
  if (start.slice(0, 7) === date.slice(0, 7))
    return `${displayDate(start).split(",")[0]} – ${displayDate(date).slice(4)}`;
  return `${start.slice(0, 4) === date.slice(0, 4) ? displayDate(start).split(",")[0] : displayDate(start)} – ${displayDate(date)}`;
}
