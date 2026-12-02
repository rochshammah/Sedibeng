import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'wouter';
import { ArrowLeft, CheckCircle2, Clock3, LockKeyhole, MessageCircle, Search, ShieldCheck } from 'lucide-react';
import {
  getGetMessageThreadsQueryKey, getGetRequestQueryKey,
  useGetMessageThreads, useGetRequest,
  type MessageThread,
} from '@workspace/api-client-react';
import { HandoffConversation } from './fulfilment';
import { Avatar, Card, StatusPill, timeAgo } from './ui';

const closedStatuses = new Set(['FULFILLED', 'CANCELLED']);

function ThreadSkeleton() {
  return <div className="ws-inbox-skeleton" aria-label="Loading message threads">
    {[0, 1, 2, 3].map((item) => <div className="ws-inbox-skeleton-row" key={item}><i/><div><b/><span/><span/></div></div>)}
  </div>;
}

function RequestContext({ thread }: { thread: MessageThread }) {
  const request = useGetRequest(thread.requestId, {
    query: { enabled: true, queryKey: getGetRequestQueryKey(thread.requestId) },
  });

  if (request.isLoading) return <Card title="Request details"><div className="ws-skel"><div className="ws-skel-line w40"/><div className="ws-skel-line w80"/><div className="ws-skel-line w60"/></div></Card>;
  if (request.isError) return <Card title="Request details">
    <p className="ws-muted">Request details could not be loaded.</p>
    <button className="ws-link-btn" data-testid="button-retry-request-details" onClick={() => void request.refetch()}>Try again</button>
  </Card>;
  if (!request.data) return <Card title="Request details"><p className="ws-muted">This request is no longer available.</p></Card>;

  const detail = request.data;
  return <Card title="Linked request" hint="The school need connected to this handoff.">
    {detail.imageUrl && <img className="ws-request-detail-photo" src={detail.imageUrl} alt={detail.imageAlt || detail.title} data-testid="img-thread-request"/>}
    <dl className="ws-detail-list" data-testid={`request-details-${thread.orderId}`}>
      <div><dt>Item</dt><dd>{detail.item}</dd></div>
      <div><dt>Amount requested</dt><dd>{detail.quantity} {detail.unit}</dd></div>
      <div><dt>Category</dt><dd>{detail.category}</dd></div>
      <div><dt>Where needed</dt><dd>{detail.locationName || detail.location}</dd></div>
      <div><dt>Priority</dt><dd>{detail.priority}</dd></div>
      {detail.size && <div><dt>Size</dt><dd>{detail.size}</dd></div>}
      {detail.conditionRequirement && <div><dt>Condition</dt><dd>{detail.conditionRequirement.replaceAll('_', ' ').toLowerCase()}</dd></div>}
      {detail.requiredBy && <div><dt>Needed by</dt><dd>{new Date(detail.requiredBy).toLocaleDateString()}</dd></div>}
      <div className="ws-detail-full"><dt>Why it’s needed</dt><dd>{detail.description}</dd></div>
      {detail.specifications && <div className="ws-detail-full"><dt>More details</dt><dd>{detail.specifications}</dd></div>}
      {detail.schoolContext && <div className="ws-detail-full"><dt>School context</dt><dd>{detail.schoolContext}</dd></div>}
      <div><dt>Status</dt><dd><StatusPill status={detail.status}/></dd></div>
    </dl>
  </Card>;
}

export function MessagesPage() {
  const [path, navigate] = useLocation();
  const role = path.startsWith('/donor') ? 'donor' : 'teacher';
  const base = role === 'donor' ? '/donor/messages' : '/teacher/messages';
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(() => new URLSearchParams(window.location.search).get('order') || '');
  const threads = useGetMessageThreads({ query: { queryKey: getGetMessageThreadsQueryKey(), refetchInterval: 30_000 } });
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('order') || '';
    setSelectedId(requested);
  }, [path]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase();
    return (threads.data ?? []).filter((thread) => !needle || `${thread.requestTitle} ${thread.partnerName}`.toLocaleLowerCase().includes(needle));
  }, [threads.data, search]);
  const selected = (threads.data ?? []).find((thread) => thread.orderId === selectedId);

  const chooseThread = (thread: MessageThread) => {
    setSelectedId(thread.orderId);
    navigate(`${base}?order=${encodeURIComponent(thread.orderId)}`);
  };
  const clearSelected = () => {
    setSelectedId('');
    navigate(base);
  };
  return <section className="ws-inbox-page" data-testid="messages-inbox">
    <header className="ws-inbox-title">
      <div className="ws-inbox-eyebrow"><span><MessageCircle size={14}/> PRIVATE HANDOFF SPACE</span><span className="ws-inbox-live"><i/> Updates every 30 seconds</span></div>
      <h1>Messages</h1>
      <p>Practical coordination between verified donors and school staff.</p>
    </header>

    <div className={`ws-inbox-layout ${selected ? 'has-selection' : ''}`}>
      <aside className={`ws-thread-panel ${selected ? 'is-hidden-mobile' : ''}`} aria-label="Handoff conversations">
        <div className="ws-thread-panel-head">
          <div><strong>Your conversations</strong><span>{threads.data?.length ?? 0} eligible handoffs</span></div>
          <span className="ws-private-mark" aria-label="Private"><LockKeyhole size={15}/></span>
        </div>
        <label className="ws-inbox-search">
          <Search size={17}/>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a request or person" aria-label="Search conversations" data-testid="input-search-message-threads"/>
          {search && <button type="button" onClick={() => setSearch('')} aria-label="Clear search" data-testid="button-clear-message-search">Clear</button>}
        </label>

        {threads.isLoading ? <ThreadSkeleton/> : threads.isError ? (
          <div className="ws-inbox-state" role="alert" data-testid="message-threads-error">
            <span className="ws-inbox-state-icon"><MessageCircle size={22}/></span><h2>Inbox unavailable</h2>
            <p>We couldn’t load your conversations just now.</p>
            <button className="ws-btn ws-btn-primary ws-btn-sm" onClick={() => void threads.refetch()} data-testid="button-retry-message-threads">Try again</button>
          </div>
        ) : !threads.data?.length ? (
          <div className="ws-inbox-state" data-testid="message-threads-empty">
            <span className="ws-inbox-state-icon"><MessageCircle size={22}/></span><h2>No conversations yet</h2>
            <p>Once a handoff is ready for coordination, your private conversation will appear here.</p>
          </div>
        ) : !filtered.length ? (
          <div className="ws-inbox-state ws-inbox-no-results" data-testid="message-search-empty"><h2>No matches</h2><p>Try a request title or participant name.</p></div>
        ) : (
          <div className="ws-thread-list" data-testid="message-thread-list">
            {filtered.map((thread) => {
              const active = thread.orderId === selectedId;
              return <button type="button" className={`ws-thread-row ${active ? 'is-selected' : ''}`} key={thread.orderId} onClick={() => chooseThread(thread)} aria-current={active ? 'true' : undefined} data-testid={`button-message-thread-${thread.orderId}`}>
                <Avatar name={thread.partnerName} size={42}/>
                <span className="ws-thread-copy">
                  <span className="ws-thread-row-top"><b>{thread.partnerName}</b><time dateTime={thread.lastActivityAt}>{timeAgo(thread.lastActivityAt)}</time></span>
                  <strong>{thread.requestTitle}</strong>
                  <span className="ws-thread-preview">{thread.lastMessage?.body || `${thread.quantity} ${thread.unit} · ${thread.status.replaceAll('_', ' ').toLowerCase()}`}</span>
                  <span className="ws-thread-meta"><StatusPill status={thread.status}/><span>{thread.quantity} {thread.unit}</span></span>
                </span>
              </button>;
            })}
          </div>
        )}
        {!threads.isLoading && !threads.isError && !!threads.data?.length && <p className="ws-inbox-list-foot"><ShieldCheck size={14}/> Conversations are limited to eligible handoffs.</p>}
      </aside>

      <main className={`ws-inbox-detail ${selected ? '' : 'is-empty'}`}>
        {selected ? <>
          <button type="button" className="ws-inbox-back" onClick={clearSelected} data-testid="button-back-to-message-list"><ArrowLeft size={16}/> All conversations</button>
          <section className="ws-thread-overview" data-testid={`selected-message-thread-${selected.orderId}`}>
            <Avatar name={selected.partnerName} size={48}/>
            <div className="ws-thread-overview-copy"><span>Conversation with</span><h2>{selected.partnerName}</h2><p>{selected.requestTitle}</p></div>
            <StatusPill status={selected.status}/>
          </section>
          <div className="ws-thread-quantity"><span><CheckCircle2 size={16}/>{selected.quantity} {selected.unit} in this handoff</span><span><Clock3 size={15}/> Active {timeAgo(selected.lastActivityAt)}</span></div>
          <div className="ws-inbox-content">
            <Card title="Handoff conversation" hint="Coordinate practical next steps with your partner.">
              <HandoffConversation orderId={selected.orderId} closed={closedStatuses.has(selected.status)}/>
            </Card>
            <RequestContext key={selected.requestId} thread={selected}/>
          </div>
        </> : (
          <div className="ws-inbox-welcome" data-testid="message-thread-unselected">
            <div className="ws-inbox-welcome-art"><MessageCircle size={34}/><i/><i/></div>
            <p className="ws-inbox-kicker">A clear next step</p><h2>Select a conversation</h2>
            <p>Choose a handoff to read the conversation and review the request details alongside it.</p>
            <span><LockKeyhole size={14}/> Private to the donor and school</span>
          </div>
        )}
      </main>
    </div>
  </section>;
}
