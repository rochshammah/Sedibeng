import { LockKeyhole, MessageCircle, ArrowUpRight } from "lucide-react";
import "./_group.css";

const messages = [
  {
    id: "current-1",
    sender: "Donor",
    time: "2:14 PM",
    body: "I can bring the shoes to the school on Friday afternoon.",
  },
  {
    id: "current-2",
    sender: "School",
    time: "2:18 PM",
    body: "Thank you. Friday works well. Please let us know when you are on your way.",
  },
  {
    id: "current-3",
    sender: "Donor",
    time: "2:22 PM",
    body: "Will do. I will send a message before I leave.",
  },
];

export function Current() {
  return (
    <main className="mock-chat-stage">
      <section className="mock-chat-card">
        <header className="mock-chat-card-head">
          <h2>Handoff conversation</h2>
          <p>Coordinate practical next steps with your partner.</p>
        </header>

        <section className="ws-conversation" aria-label="Handoff conversation">
          <header className="ws-conversation-head">
            <span className="ws-conversation-icon"><MessageCircle size={18} /></span>
            <div>
              <h4>Messages</h4>
              <p>Private to the donor and school</p>
            </div>
            <span className="ws-live-label"><i />Updates automatically</span>
          </header>

          <div className="ws-privacy-reminder" role="note">
            <LockKeyhole size={15} />
            <p>Keep messages to practical handoff arrangements. Do not share learner names, photos, addresses, or other identifying details.</p>
          </div>

          <div className="ws-message-list" role="log" aria-label="Conversation messages">
            {messages.map((message) => (
              <article className={`ws-message ws-message-${message.sender.toLowerCase()}`} key={message.id}>
                <div><strong>{message.sender}</strong><time>{message.time}</time></div>
                <p>{message.body}</p>
              </article>
            ))}
          </div>

          <form className="ws-message-form" onSubmit={(event) => event.preventDefault()}>
            <label htmlFor="current-message">Write a message</label>
            <textarea id="current-message" className="ws-input" rows={2} placeholder="Share practical handoff details…" />
            <div className="ws-message-form-foot">
              <span>0/1200</span>
              <button className="ws-btn" type="submit">Send message <ArrowUpRight size={14} /></button>
            </div>
          </form>
        </section>
      </section>
    </main>
  );
}
