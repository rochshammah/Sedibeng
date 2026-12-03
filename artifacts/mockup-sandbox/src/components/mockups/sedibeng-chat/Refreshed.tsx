import { LockKeyhole, Send } from "lucide-react";
import "./_group.css";
import "./Refreshed.css";

const messages = [
  { id: "fresh-1", sender: "School", time: "2:14 PM", body: "Friday afternoon works for the school. We can meet at the front office." },
  { id: "fresh-2", sender: "You", time: "2:18 PM", body: "Great, I can bring the shoes around 3:30. I’ll message before I leave." },
  { id: "fresh-3", sender: "School", time: "2:22 PM", body: "Thank you. We’ll have someone ready to receive them." },
  { id: "fresh-4", sender: "You", time: "2:24 PM", body: "Perfect. I’ll confirm when I’m on my way." },
];

export function Refreshed() {
  return (
    <main className="fresh-chat-stage">
      <section className="fresh-chat" aria-label="Handoff conversation preview">
        <header className="fresh-header">
          <div className="fresh-avatar" aria-hidden="true">GS</div>
          <div className="fresh-header-copy">
            <p>Private handoff conversation</p>
            <h2>Gaborone School</h2>
            <span>School staff · School shoes</span>
          </div>
          <span className="fresh-status">Ready for handoff</span>
        </header>

        <div className="fresh-context">
          <span aria-hidden="true">↗</span>
          <span><strong>Linked request</strong> · Children’s school shoes · 12 pairs</span>
        </div>

        <section className="fresh-feed" role="log" aria-label="Conversation messages">
          <span className="fresh-day">Today</span>
          {messages.map((message) => {
            const own = message.sender === "You";
            return (
              <article className={`fresh-bubble ${own ? "fresh-bubble-own" : ""}`} key={message.id}>
                <div className="fresh-bubble-meta">
                  <strong>{message.sender}</strong>
                  <time>{message.time}</time>
                </div>
                <p>{message.body}</p>
              </article>
            );
          })}
        </section>

        <div className="fresh-privacy">
          <LockKeyhole size={14} />
          <span>Keep this conversation to practical handoff details. Do not share learner names or identifying information.</span>
        </div>

        <form className="fresh-composer" onSubmit={(event) => event.preventDefault()}>
          <textarea aria-label="Write a message" placeholder="Write a message…" />
          <button className="fresh-send" aria-label="Send message" type="submit"><Send size={18} /></button>
        </form>
      </section>
    </main>
  );
}
