"use client";
// Owner: Megan. "Need help?": send a message by topic, book a call and read
// replies. Used on /portal/help and, on desktop, beside the inbox.
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, Card, Chip, button, focusRing, heading } from "@/components/volunteer/ui";
import { ME, shortDate, type State } from "@/lib/volunteer/game";
import { bookCall, hasOpenCall, sendMessage, topics, type Topic } from "@/lib/volunteer/social";
import { saveCall, saveMessage } from "@/lib/volunteer/live-actions";
import { withPhoto } from "@/lib/volunteer/photo";
import { perform } from "@/lib/volunteer/store";

export function HelpPanel({ state }: { state: State }) {
  const asked = useSearchParams().get("topic");
  const [topic, setTopic] = useState<Topic>(asked && Object.hasOwn(topics, asked) ? (asked as Topic) : "stuck");
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const booked = hasOpenCall(state);
  const messages = state.threads.filter((t) => t.volunteer === ME).flatMap((t) => t.messages);

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Card className="border-2! border-portal-pink-strong/40!">
        <h2 className={`${heading} text-xl`}>Need help or feeling stuck?</h2>
        <div role="group" aria-label="Topic" className="flex flex-wrap gap-1.5">
          {(Object.keys(topics) as Topic[]).map((t) => (
            <Chip key={t} selected={t === topic} onClick={() => setTopic(t)}>{topics[t].label}</Chip>
          ))}
        </div>
        <label className="flex flex-col gap-1.5 text-sm font-bold">
          Your message
          <textarea
            rows={4}
            maxLength={2000}
            value={text}
            onChange={(e) => { setText(e.target.value); setSent(false); }}
            placeholder="Tell us what's going on. A photo helps a lot!"
            className={`resize-y rounded-xl border-[1.5px] border-portal-line p-3 text-base font-normal ${focusRing}`}
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <label className={`${button("secondary")} cursor-pointer focus-within:outline-2 focus-within:outline-portal-blue`}>
            {photo ? "Photo attached" : "Attach a photo"}
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
          </label>
          <Button
            className="flex-1"
            disabled={sending || !text.trim()}
            onClick={async () => {
              setSending(true);
              const ok = await perform((s) => sendMessage(s, topic, text), () => withPhoto(photo, (path) => saveMessage(topic, text, path)));
              setSending(false);
              if (ok) { setText(""); setPhoto(null); setSent(true); }
            }}
          >
            Send message
          </Button>
        </div>
        <p className="text-xs text-portal-faint">Goes to: {topics[topic].goesTo}</p>
        <p role="status" className="text-sm font-extrabold text-portal-mint-ink">{sent && "Sent! We'll reply soon."}</p>
        <div id="call" className="flex scroll-mt-4 flex-wrap gap-2 border-t border-portal-sand pt-3">
          <Button look="ghost" className="flex-1 bg-portal-butter text-portal-butter-ink!" disabled={booked} onClick={() => perform(bookCall, saveCall)}>
            {booked ? "Call requested" : "Book a 10-min call"}
          </Button>
          <Link href="/portal/community?tab=ask" className={`${button("ghost")} flex-1 bg-portal-lavender text-portal-lavender-deep!`}>Ask the community</Link>
        </div>
      </Card>

      <Card aria-labelledby="thread">
        <h2 id="thread" className={`${heading} text-lg`}>Messages with Bluemont</h2>
        {messages.length === 0 && <p className="text-sm text-portal-muted">No messages yet. We usually reply within a day.</p>}
        <ul className="flex flex-col gap-2">
          {messages.map((m, i) => (
            <li key={i} className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm break-words ${m.officer ? "self-start rounded-bl-sm bg-portal-sand" : "self-end rounded-br-sm bg-portal-blue-tint"}`}>
              {m.body}
              {m.photo && <a href={m.photo} target="_blank" rel="noreferrer" className="block text-xs font-bold underline">See photo</a>}
              <span className="mt-1 block text-[11px] text-portal-muted">
                {m.officer ? `${m.from}, Bluemont officer` : "You"} · {shortDate(m.date)}
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <Card aria-labelledby="quick">
        <h2 id="quick" className={`${heading} text-base`}>Quick answers</h2>
        <p className="text-[13px]"><b>Lost a piece of my kit?</b> Message us and we&apos;ll send a replacement.</p>
        <p className="text-[13px]"><b>Can I use a different color?</b> Yes! Any chunky chenille yarn works.</p>
        <p className="text-[13px]"><b>Where do I drop off?</b> Your chapter box, or ask for a pickup.</p>
      </Card>
    </div>
  );
}
