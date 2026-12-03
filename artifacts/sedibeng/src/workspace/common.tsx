import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link, useLocation } from 'wouter';
import { ShieldCheck } from 'lucide-react';
import {
  getGetMyVerificationQueryKey, getGetNotificationsQueryKey,
  useGetMyVerification, useGetNotifications, useMarkNotificationRead, useSubmitVerification,
} from '@workspace/api-client-react';
import { ErrorState } from '../components/site';
import { Card, Feedback, ListRows, Notice, PageHeader } from './ui';

export function VerificationCard({ kind }: { kind: 'donor' | 'teacher' }) {
  const client = useQueryClient();
  const verification = useGetMyVerification();
  const submit = useSubmitVerification();
  const form = useForm<{ note: string }>({ defaultValues: { note: '' } });
  const [feedback, setFeedback] = useState<{ ok?: string; error?: unknown }>({});
  const record = verification.data?.[0];
  const status = record?.status;
  const canCompleteLegacyDonorRequest = kind === 'donor' && status === 'PENDING' && !record?.applicantNote?.trim() && !record?.documentProvided;
  const locked = submit.isPending || (status === 'PENDING' && !canCompleteLegacyDonorRequest) || status === 'VERIFIED';
  return (
    <Card title={kind === 'donor' ? 'Donor verification' : 'Verification'} hint={kind === 'donor' ? 'This review is separate from email confirmation. Share a little about yourself or your organisation so schools can trust your offers.' : 'A quick check of your school affiliation.'}>
      {status === 'VERIFIED' ? <Notice tone="good"><ShieldCheck size={16} /> You’re verified. Thank you!</Notice> : status === 'PENDING' && !canCompleteLegacyDonorRequest ? <Notice>We’re reviewing your submitted details. We’ll notify you as soon as it’s done.</Notice> : (
        <form className="ws-form" onSubmit={form.handleSubmit((v) => { setFeedback({}); submit.mutate({ data: v }, { onSuccess: () => { setFeedback({ ok: 'Sent for review.' }); void client.invalidateQueries({ queryKey: getGetMyVerificationQueryKey() }); }, onError: (error) => setFeedback({ error }) }); })}>
          {status === 'REJECTED' && <Notice tone="warn">Your last submission wasn’t approved. Add more context and try again.</Notice>}
          <label className="ws-field">Tell us a little about {kind === 'donor' ? 'yourself or your organisation' : 'your role at the school'}
            <textarea className="ws-input" rows={3} maxLength={500} {...form.register('note', { required: true })} data-testid={`input-${kind}-verification-note`} />
          </label>
          <button className="ws-btn ws-btn-primary" disabled={locked} data-testid={`button-submit-${kind}-verification`}>Submit for verification</button>
        </form>
      )}
      <Feedback error={feedback.error} success={feedback.ok} />
    </Card>
  );
}

export function NotificationsPage() {
  const client = useQueryClient();
  const [path] = useLocation();
  const notifications = useGetNotifications();
  const mark = useMarkNotificationRead();
  const unreadMessages = (notifications.data ?? []).filter((notification) => notification.type === 'ORDER_MESSAGE' && !notification.readAt).length;
  const messagesHref = path.startsWith('/donor') ? '/donor/messages' : '/teacher/messages';
  return (
    <div className="ws-col ws-col-wide">
      <PageHeader title="Notifications" subtitle="New handoff messages and updates about your offers, requests and account." />
      <Card>
        {notifications.isError && <ErrorState onRetry={() => void notifications.refetch()} />}
        {unreadMessages > 0 && <div className="ws-unread-message-banner" role="status">
          <div><strong>{unreadMessages} new handoff {unreadMessages === 1 ? 'message' : 'messages'}</strong><p>Open your inbox to catch up on the conversation.</p></div>
          <Link className="ws-btn ws-btn-primary ws-btn-sm" href={messagesHref}>Open Messages</Link>
        </div>}
        <ListRows empty={notifications.isLoading ? 'Loading…' : 'You’re all caught up 🌱'}
          items={(notifications.data ?? []).map((n) => ({
            id: n.id, title: n.title, detail: n.body, status: n.readAt ? 'Read' : n.type === 'ORDER_MESSAGE' ? 'New message' : 'New',
            right: <>
              {n.targetPath && <Link className="ws-btn ws-btn-soft ws-btn-sm" href={n.targetPath}>Open</Link>}
              {!n.readAt && <button className="ws-btn ws-btn-ghost ws-btn-sm" onClick={() => mark.mutate({ id: n.id }, { onSuccess: () => void client.invalidateQueries({ queryKey: getGetNotificationsQueryKey() }) })} data-testid={`button-read-notification-${n.id}`}>Mark read</button>}
            </>,
          }))} />
      </Card>
    </div>
  );
}
