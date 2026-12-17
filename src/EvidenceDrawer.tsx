import { SiBluesky } from "@icons-pack/react-simple-icons";
import { ArrowRight, ExternalLink } from "lucide-react";
import { Dialog, Tone } from "./ui";
import { useDashboard } from "./dashboard";
import { displayDate, networkOf, unique } from "./analytics";

export default function EvidenceDrawer({ id, close }: { id: string; close: () => void }) {
  const { data, showPost, navigate, setFilter } = useDashboard();
  const post = data.messages.find((m) => m.id === id)!;
  const author = data.accounts.find((a) => a.id === post.sender)!;
  const net = networkOf(data.messages);
  const active = unique(data.messages.filter((m) => m.sender === post.sender).map((m) => m.thread));
  const rank = net.ranks.find((r) => r.id === author.id)!;
  const role =
    rank.degree && rank.degree === net.ranks[0].degree
      ? "Top recipient"
      : rank.degree
        ? "Reply recipient"
        : "Contributor";
  const thread = data.messages.filter((m) => m.thread === post.thread);
  const url = data.threads.find((t) => t.id === post.thread)?.url;
  return (
    <Dialog drawer title={`Message ${post.id}`} close={close}>
      <div className="panel p-5">
        <div className="flex gap-2 items-center">
          <SiBluesky color="#1185fe" size={19} />
          <b>{author.id}</b>
          <span className="text-muted text-[13px]">{author.handle || author.role}</span>
        </div>
        <p className="text-[17px] mt-4 leading-relaxed whitespace-pre-wrap break-words">
          {post.text}
        </p>
        <div className="sub mt-3">
          {displayDate(post.date)} ·{" "}
          {post.recipient === post.sender
            ? "Self-reply · excluded from network"
            : post.recipient
              ? `Reply to ${post.recipient}`
              : "Thread seed"}{" "}
          {post.edgeId && `· ${post.edgeId}`}
        </div>
        <div className="flex flex-wrap gap-2 mt-4">
          <span className="pill">{post.theme}</span>
          <Tone value={post.sentiment} />
        </div>
      </div>
      <div className="my-6">
        <h3>Network role · {author.id}</h3>
        <p className="mt-2">
          {rank.degree > 2 ? `Hub #${net.ranks.indexOf(rank) + 1}` : author.distribution || role} ·{" "}
          {author.role}
        </p>
        {active.length > 1 && (
          <span className="pill my-1">Cross-thread bridge · {active.join(" ↔ ")}</span>
        )}
        <p className="sub">
          {rank.degree} distinct senders · {rank.weight} replies received · {rank.out} recipients
        </p>
      </div>
      {post.context && (
        <div className="p-4 bg-wash rounded-lg sub mb-6">
          <b className="text-ink">
            Label context {post.cue && post.cue !== "—" ? `· ${post.cue}` : ""}
          </b>
          {post.initialTheme && (
            <p className="my-2">
              Initial v1: {post.initialTheme} · {post.initialSentiment}
              <br />
              Final v2: {post.theme} · {post.sentiment}
            </p>
          )}
          <br />
          {post.context}
        </div>
      )}
      <div className="flex justify-between items-center border-t border-line pt-5 mb-4">
        <h3>Thread context · {post.thread}</h3>
        <button
          className="link"
          onClick={() => {
            setFilter("thread", post.thread);
            navigate("Data & Sources", 2);
            close();
          }}
        >
          Filter thread <ArrowRight size={14} />
        </button>
      </div>
      {url && (
        <a className="link mb-3" href={url} target="_blank" rel="noreferrer">
          Bluesky seed post <ExternalLink size={14} />
        </a>
      )}
      <div className="space-y-1">
        {thread.map((m) => (
          <button
            key={m.id}
            className={`text-left w-full text-[13px] p-3 rounded-lg ${m.id === id ? "bg-wash ring-1 ring-blue-200" : "hover:bg-paper"}`}
            onClick={() => showPost(m.id)}
          >
            <span className="font-semibold">
              {m.id} · {m.sender}
            </span>
            <span className="block truncate text-muted mt-1">{m.text}</span>
          </button>
        ))}
      </div>
    </Dialog>
  );
}
