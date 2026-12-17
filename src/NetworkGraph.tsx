import { useMemo, useRef, useState } from "react";
import {
  forceSimulation,
  forceCollide,
  forceLink,
  forceManyBody,
  forceX,
  forceY,
  type SimulationNodeDatum,
} from "d3-force";
import { Maximize, Minus, Plus, X } from "lucide-react";
import { unique, type Edge, type Network } from "./analytics";
import { useDashboard } from "./dashboard";
import { MessageID } from "./ui";

interface Point extends SimulationNodeDatum {
  id: string;
  degree: number;
}
const width = 812,
  height = 438;

const palette = ["#087bf5", "#0c907e", "#8155c1", "#cb7417"];

// Give the four seed discussions their own space on the recording canvas.
// Preserve these coordinates across removal tests, including isolates.
function discussionLayout() {
  const positions = new Map<string, { x: number; y: number }>();
  const id = (n: number) => `A${String(n).padStart(2, "0")}`;
  function ring(
    hub: number,
    x: number,
    y: number,
    r: number,
    accounts: number[],
    angles: number[],
  ) {
    positions.set(id(hub), { x, y });
    accounts.forEach((account, i) => {
      const rad = (angles[i] * Math.PI) / 180;
      positions.set(id(account), { x: x + r * Math.cos(rad), y: y + r * Math.sin(rad) });
    });
  }
  ring(
    9,
    170,
    209,
    124,
    [16, 17, 18, 19, 21, 14, 22, 23, 24, 25, 26, 27, 28],
    Array.from({ length: 13 }, (_, i) => 15 + i * 24.5),
  );
  positions.set("A15", { x: 34, y: 344 });
  positions.set("A20", { x: 175, y: 407 });
  ring(
    1,
    446,
    160,
    108,
    [3, 4, 5, 6, 7, 8, 10, 11, 12, 13],
    [200, 230, 260, 290, 320, 350, 20, 90, 120, 145],
  );
  positions.set("A02", { x: 527, y: 301 });
  ring(33, 651, 337, 91, [35, 36], [146, 10]);
  ring(29, 698, 135, 91, [30, 31, 32, 34], [178, 241, 301, 23]);
  return positions;
}
function layout(network: Network, group5: boolean) {
  if (group5 && network.nodes.length === 36) {
    const map = discussionLayout();
    if (network.nodes.every((id) => map.has(id))) return map;
  }
  const points: Point[] = network.ranks.map(({ id, degree }) => ({ id, degree }));
  const links = network.edges.map((e) => ({ source: e.from, target: e.to }));
  const distance = new Set(points.filter((p) => p.degree >= 3).map((p) => p.id));
  const simulation = forceSimulation(points)
    .force(
      "links",
      forceLink<Point, (typeof links)[number]>(links)
        .id((p) => p.id)
        .distance((_, i) => {
          const e = network.edges[i];
          return distance.has(e.from) && distance.has(e.to) ? 215 : 99;
        }),
    )
    .force("charge", forceManyBody().strength(-520))
    .force("collide", forceCollide(36))
    .force(
      "x",
      forceX<Point>((d) => (d.index === 0 ? -140 : d.index === 1 ? 100 : 0)).strength((d) =>
        distance.has(d.id) ? 0.52 : 0.04,
      ),
    )
    .force("y", forceY(0).strength(0.15))
    .stop();
  simulation.tick(250);
  const scale = (axis: "x" | "y", size: number) => {
    const values = points.map((p) => p[axis]!);
    const min = Math.min(...values),
      max = Math.max(...values);
    return (n: number) =>
      size / 2 + (n - (max + min) / 2) * Math.min(1.45, (size - 82) / (max - min || 1));
  };
  const x = scale("x", width),
    y = scale("y", height);
  return new Map(points.map((p) => [p.id, { x: x(p.x!), y: y(p.y!) }]));
}

const home = { x: 0, y: 0, k: 1 };
const radius = (degree: number) => 18 + Math.min(12, degree * 2);
export default function NetworkGraph({ visible }: { visible: Network }) {
  const { network, setFilter, filters, data } = useDashboard();
  const positions = useMemo(() => layout(network, !!data.members), [network, data]);
  const [view, setView] = useState(home);
  const [hover, setHover] = useState<Edge>();
  const [pin, setPin] = useState<Edge>();
  const drag = useRef<{ x: number; y: number } | null>(null);
  const selected = hover || pin;
  const active = visible.edges.find((e) => e.from === selected?.from && e.to === selected?.to);
  const zoom = (factor: number) =>
    setView((v) => ({ ...v, k: Math.min(4, Math.max(0.5, v.k * factor)) }));
  function center(id: string) {
    const { x, y } = positions.get(id)!;
    const degree = visible.ranks.find((r) => r.id === id)?.degree ?? 0;
    return { x, y, r: radius(degree), degree };
  }
  function point(svg: SVGSVGElement, event: React.PointerEvent) {
    return new DOMPoint(event.clientX, event.clientY).matrixTransform(
      svg.getScreenCTM()!.inverse(),
    );
  }
  return (
    <section className="panel flex flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 p-5 border-b border-line">
        <h2>Reply network</h2>
        <span className="sub">
          {visible.nodes.length} accounts · {visible.edges.length} edges ·{" "}
          {visible.edges.reduce((s, e) => s + e.ids.length, 0)} replies
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 pt-3 pb-1 text-xs text-muted">
        {data.threads.map((t, i) => (
          <button
            key={t.id}
            onClick={() => setFilter("thread", filters.thread === t.id ? "" : t.id)}
            title={t.topic}
            className="inline-flex items-center gap-1.5 hover:text-ink"
          >
            <span
              className="size-2.5 rounded-full"
              style={{ background: palette[i % palette.length] }}
            />
            {t.id}
          </button>
        ))}
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded-full border-2 border-dashed border-slate-700" />
          Cross-thread bridge
        </span>
      </div>
      <div
        className="relative flex-1"
        style={{
          backgroundImage: "radial-gradient(#e3eaf5 0.8px,transparent 0.8px)",
          backgroundSize: "17px 17px",
        }}
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-full min-h-[300px] touch-none cursor-grab active:cursor-grabbing select-none"
          aria-label="Directed reply graph. Select an account to filter or an arrow to inspect messages."
          onPointerDown={(event) => {
            drag.current = point(event.currentTarget, event);
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
          onPointerMove={(event) => {
            if (!drag.current) return;
            const last = drag.current;
            const current = point(event.currentTarget, event);
            setView((v) => ({ ...v, x: v.x + current.x - last.x, y: v.y + current.y - last.y }));
            drag.current = current;
          }}
        >
          <defs>
            {["#92afcf", "#087bf5"].map((color, i) => (
              <marker
                key={color}
                id={`arrow${i}`}
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="10"
                markerHeight="10"
                orient="auto"
                markerUnits="userSpaceOnUse"
              >
                <path d="M0 0L10 5L0 10Z" fill={color} />
              </marker>
            ))}
          </defs>
          <g
            transform={`translate(${view.x + width / 2},${view.y + height / 2}) scale(${view.k}) translate(${-width / 2},${-height / 2})`}
          >
            {network.edges.map((edge) => {
              const { from, to, ids } = edge;
              const a = center(from),
                b = center(to);
              const dx = b.x - a.x,
                dy = b.y - a.y;
              const length = Math.hypot(dx, dy) || 1;
              const offset = visible.edges.some((e) => e.to === from && e.from === to) ? 21 : 0;
              const cx = (a.x + b.x) / 2 - (dy / length) * offset,
                cy = (a.y + b.y) / 2 + (dx / length) * offset;
              const scale = (b.r + 3) / (Math.hypot(b.x - cx, b.y - cy) || 1);
              const d = `M${a.x},${a.y} Q${cx},${cy} ${b.x + (cx - b.x) * scale},${b.y + (cy - b.y) * scale}`;
              const present = visible.edges.some((e) => e.from === from && e.to === to);
              const on = active?.from === from && active.to === to;
              return (
                <g
                  key={`${from}-${to}`}
                  role="button"
                  tabIndex={present ? 0 : -1}
                  aria-hidden={!present}
                  className={`cursor-pointer network-item ${present ? "" : "removed"}`}
                  aria-label={`${edge.edgeIds.join(", ")} ${from} to ${to}: ${ids.join(", ")}`}
                  onPointerDown={(e) => e.stopPropagation()}
                  onMouseEnter={() => setHover(edge)}
                  onMouseLeave={() => setHover(undefined)}
                  onFocus={() => setHover(edge)}
                  onBlur={() => setHover(undefined)}
                  onClick={() => setPin(edge)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") setPin(edge);
                  }}
                >
                  <path
                    d={d}
                    fill="none"
                    stroke={on ? "#087bf5" : "#92afcf"}
                    strokeWidth={Math.min(7, 1 + ids.length * 1.2)}
                    markerEnd={`url(#arrow${on ? 1 : 0})`}
                  />
                  <path d={d} fill="none" stroke="transparent" strokeWidth={17} />
                </g>
              );
            })}
            {network.nodes.map((id) => {
              const { x, y, r, degree } = center(id);
              const present = visible.nodes.includes(id);
              const threads = unique(
                data.messages.filter((m) => m.sender === id).map((m) => m.thread),
              );
              const main = data.threads.find((t) => t.seed === id)?.id ?? threads[0];
              const color =
                palette[
                  Math.max(
                    0,
                    data.threads.findIndex((t) => t.id === main),
                  ) % palette.length
                ];
              const primary = degree >= 3 || filters.account === id;
              const on = active?.to === id || active?.from === id;
              const choose = () => setFilter("account", filters.account === id ? "" : id);
              return (
                <g
                  role="button"
                  aria-label={`Filter by ${id}`}
                  key={id}
                  tabIndex={present ? 0 : -1}
                  aria-hidden={!present}
                  transform={`translate(${x},${y})`}
                  className="group cursor-pointer"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={choose}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") choose();
                  }}
                >
                  <title>
                    {id} · {threads.join(" ↔ ")} · {data.accounts.find((a) => a.id === id)?.role}
                  </title>
                  <g className={`network-item node ${present ? "" : "removed"}`}>
                    {threads.length > 1 && (
                      <circle
                        r={r + 5}
                        stroke="#344257"
                        strokeDasharray="3 3"
                        fill="none"
                        strokeWidth={1.8}
                      />
                    )}
                    <circle
                      r={r + 4}
                      fill="#1683fa"
                      opacity={on ? 0.18 : 0}
                      className="group-hover:opacity-20"
                    />
                    <circle
                      r={r}
                      fill={primary ? color : "white"}
                      stroke={color}
                      strokeWidth={on ? 2.5 : 1.5}
                    />
                    <text
                      dy="0.34em"
                      textAnchor="middle"
                      fill={primary ? "white" : "#233447"}
                      fontWeight="600"
                      fontSize={primary ? 14 : 12}
                    >
                      {id}
                    </text>
                  </g>
                </g>
              );
            })}
          </g>
        </svg>
        <div className="absolute right-3 bottom-3 flex bg-white shadow-sm border border-line rounded-lg">
          <button className="icon-button" aria-label="Zoom out" onClick={() => zoom(0.8)}>
            <Minus size={16} />
          </button>
          <button className="icon-button" aria-label="Zoom in" onClick={() => zoom(1.25)}>
            <Plus size={16} />
          </button>
          <button
            className="icon-button"
            aria-label="Reset zoom and pan"
            onClick={() => setView(home)}
          >
            <Maximize size={15} />
          </button>
        </div>
      </div>
      <div className="border-t border-line flex items-center flex-wrap gap-2 text-[13px] text-muted px-5 min-h-[58px] py-2">
        {active ? (
          <>
            <strong className="text-ink">
              {active.edgeIds.join(", ")} · {active.from} → {active.to}
            </strong>{" "}
            · {active.ids.length} {active.ids.length === 1 ? "reply" : "replies"}
            {active.ids.map((id) => (
              <MessageID key={id} id={id} />
            ))}
            {pin && (
              <button
                className="icon-button ml-auto"
                onClick={() => {
                  setPin(undefined);
                  setHover(undefined);
                }}
                aria-label="Clear edge"
              >
                <X size={16} />
              </button>
            )}
          </>
        ) : (
          "Select an account to filter, or an arrow to see replies. Drag to pan."
        )}
      </div>
    </section>
  );
}
