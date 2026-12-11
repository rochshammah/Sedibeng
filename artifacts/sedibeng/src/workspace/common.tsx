import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link, useLocation } from 'wouter';
import { FileText, Paperclip, ShieldCheck, Trash2, X } from 'lucide-react';
import {
  customFetch, getGetDonorVerificationQueryKey, getGetMyVerificationQueryKey,
  getGetNotificationsQueryKey, useAccessVerificationDocument,
  useDeleteDonorVerificationDocument, useGetDonorVerification, useGetMyVerification,
  useGetNotifications, useMarkNotificationRead, useSubmitVerification,
} from '@workspace/api-client-react';
import { ErrorState } from '../components/site';
import { Card, Feedback, ListRows, Notice, PageHeader } from './ui';
import { useLanguage } from '../lib/language';

export function VerificationCard({ kind }: { kind: 'donor' | 'teacher' }) {
  return kind === 'donor' ? <DonorVerificationCard /> : <TeacherVerificationCard />;
}

const donorDocumentTypes = [
  { value: 'NATIONAL_ID', label: 'Omang / national ID' },
  { value: 'PASSPORT', label: 'Passport' },
  { value: 'DRIVING_LICENCE', label: 'Driving licence' },
];
const acceptedDocumentTypes = ['application/pdf', 'image/jpeg', 'image/png'];
const maxDocumentBytes = 5 * 1024 * 1024;

function DonorVerificationCard() {
  const client = useQueryClient();
  const verification = useGetDonorVerification({ query: { queryKey: getGetDonorVerificationQueryKey() } });
  const submit = useSubmitVerification();
  const remove = useDeleteDonorVerificationDocument();
  const access = useAccessVerificationDocument();
  const form = useForm<{ note: string }>({ defaultValues: { note: '' } });
  const [feedback, setFeedback] = useState<{ ok?: string; error?: unknown }>({});
  const [documentType, setDocumentType] = useState(donorDocumentTypes[0].value);
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement | null>(null);
  const record = verification.data?.records[0];
  const status = record?.status;
  const documents = verification.data?.documents ?? [];
  const drafts = documents.filter((document) => !document.submitted);
  const hasEvidenceForLatest = documents.some((document) => document.recordId === record?.id);
  const underReview = status === 'PENDING' && hasEvidenceForLatest;
  const storageConfigured = verification.data?.storageConfigured === true;
  const canUpload = storageConfigured && status !== 'VERIFIED' && !underReview && !uploading;
  const canSubmit = drafts.length > 0 && canUpload && !submit.isPending;

  const refresh = () => {
    void client.invalidateQueries({ queryKey: getGetDonorVerificationQueryKey() });
    void client.invalidateQueries({ queryKey: getGetMyVerificationQueryKey() });
  };

  const pickFile = async (file: File | undefined) => {
    if (!file) return;
    setFeedback({});
    if (!acceptedDocumentTypes.includes(file.type)) {
      setFeedback({ error: new Error('Please choose a PDF, JPEG or PNG file.') });
      if (fileInput.current) fileInput.current.value = '';
      return;
    }
    if (file.size > maxDocumentBytes) {
      setFeedback({ error: new Error('That file is too large. The limit is 5 MB.') });
      if (fileInput.current) fileInput.current.value = '';
      return;
    }
    setUploading(true);
    try {
      const params = new URLSearchParams({ documentType, filename: file.name });
      await customFetch(`/api/v1/donor/verification/documents?${params.toString()}`, {
        method: 'POST',
        body: file,
        headers: { 'content-type': file.type },
        responseType: 'json',
      });
      setFeedback({ ok: 'Document added. Submit it when you’re ready.' });
      refresh();
    } catch (error) {
      setFeedback({ error });
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const openDocument = (id: string) => {
    const tab = window.open('about:blank', '_blank');
    if (tab) tab.opener = null;
    access.mutate({ id }, {
      onSuccess: (result) => { if (tab) tab.location.href = result.url; },
      onError: (error) => { tab?.close(); setFeedback({ error }); },
    });
  };

  const send = form.handleSubmit((values) => {
    setFeedback({});
    submit.mutate({ data: { note: values.note.trim() || null } }, {
      onSuccess: () => {
        form.reset({ note: '' });
        setFeedback({ ok: 'Sent for review. We’ll let you know the outcome.' });
        refresh();
      },
      onError: (error) => setFeedback({ error }),
    });
  });

  return (
    <Card title="Donor verification" hint="This identity check is separate from email confirmation. Add an Omang/national ID, passport or driving licence so administrators can review your offers.">
      {verification.isLoading ? <p className="ws-muted">Loading your verification…</p> : null}
      {verification.isError && <ErrorState onRetry={() => void verification.refetch()} />}
      {status === 'VERIFIED' && <Notice tone="good"><ShieldCheck size={16} /> You’re verified. Thank you!</Notice>}
      {underReview && <Notice>We’re reviewing your identity document. We’ll notify you as soon as it’s done.</Notice>}
      {status === 'PENDING' && !hasEvidenceForLatest && <Notice tone="warn">Your earlier request is still waiting for identity evidence. Add a document below to complete the same request.</Notice>}
      {status === 'REJECTED' && <Notice tone="warn">Your last submission wasn’t approved. Add new identity evidence and submit it for review.</Notice>}
      {!verification.isLoading && !verification.isError && status !== 'VERIFIED' && !underReview && (
        <>
          {!storageConfigured
            ? <Notice tone="warn">Private document uploads are temporarily unavailable. You can’t submit donor verification until secure storage is available. Your goods and offers stay unavailable meanwhile.</Notice>
            : (
              <form className="ws-form" onSubmit={send}>
                <label className="ws-field">Identity document type
                  <select className="ws-input" value={documentType} onChange={(event) => setDocumentType(event.target.value)} data-testid="select-donor-document-type">
                    {donorDocumentTypes.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                </label>
                <label className="ws-btn ws-btn-soft ws-upload-btn">
                  <Paperclip size={15} />{uploading ? 'Uploading…' : 'Choose identity document'}
                  <input ref={fileInput} type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" hidden disabled={!canUpload} onChange={(event) => void pickFile(event.target.files?.[0])} data-testid="input-donor-verification-file" />
                </label>
                <small className="ws-muted">PDF, JPEG or PNG, up to 5 MB each. Only you and authorized administrators can open submitted documents.</small>
                <label className="ws-field">Note for the reviewer <span className="ws-muted">(optional)</span>
                  <textarea className="ws-input" rows={3} maxLength={500} {...form.register('note')} data-testid="input-donor-verification-note" />
                </label>
                <button className="ws-btn ws-btn-primary" disabled={!canSubmit} data-testid="button-submit-donor-verification">
                  {submit.isPending ? 'Sending…' : status === 'PENDING' ? 'Complete my request' : status === 'REJECTED' ? 'Submit new evidence' : 'Submit for review'}
                </button>
                {drafts.length === 0 && <small className="ws-muted">Attach at least one identity document before you can submit.</small>}
              </form>
            )}
        </>
      )}
      {documents.length > 0 && (
        <ul className="ws-docs">
          {documents.map((document) => (
            <li key={document.id}>
              <FileText size={16} />
              <span>
                <b>{donorDocumentTypes.find((item) => item.value === document.documentType)?.label ?? document.documentType}</b>
                <small>{document.originalFilename} · {document.sizeBytes < 1024 * 1024 ? `${Math.max(1, Math.round(document.sizeBytes / 1024))} KB` : `${(document.sizeBytes / 1024 / 1024).toFixed(1)} MB`} · {document.submitted ? 'submitted' : 'not submitted yet'}</small>
              </span>
              <button className="ws-btn ws-btn-ghost ws-btn-sm" onClick={() => openDocument(document.id)} disabled={access.isPending}>View</button>
              {!document.submitted && <button className="ws-icon-btn" aria-label={`Remove ${document.originalFilename}`} onClick={() => remove.mutate({ id: document.id }, { onSuccess: refresh, onError: (error) => setFeedback({ error }) })} disabled={remove.isPending}><Trash2 size={16} /></button>}
            </li>
          ))}
        </ul>
      )}
      <Feedback error={feedback.error} success={feedback.ok} />
    </Card>
  );
}

function TeacherVerificationCard() {
  const client = useQueryClient();
  const verification = useGetMyVerification();
  const submit = useSubmitVerification();
  const form = useForm<{ note: string }>({ defaultValues: { note: '' } });
  const [feedback, setFeedback] = useState<{ ok?: string; error?: unknown }>({});
  const record = verification.data?.[0];
  const status = record?.status;
  const locked = submit.isPending || status === 'PENDING' || status === 'VERIFIED';
  return (
    <Card title="Verification" hint="A quick check of your school affiliation.">
      {status === 'VERIFIED' ? <Notice tone="good"><ShieldCheck size={16} /> You’re verified. Thank you!</Notice> : status === 'PENDING' ? <Notice>We’re reviewing your submitted details. We’ll notify you as soon as it’s done.</Notice> : (
        <form className="ws-form" onSubmit={form.handleSubmit((v) => { setFeedback({}); submit.mutate({ data: v }, { onSuccess: () => { setFeedback({ ok: 'Sent for review.' }); void client.invalidateQueries({ queryKey: getGetMyVerificationQueryKey() }); }, onError: (error) => setFeedback({ error }) }); })}>
          <label className="ws-field">Tell us about your role at the school
            <textarea className="ws-input" rows={3} maxLength={500} {...form.register('note', { required: true })} data-testid="input-teacher-verification-note" />
          </label>
          <button className="ws-btn ws-btn-primary" disabled={locked} data-testid="button-submit-teacher-verification">Submit for verification</button>
        </form>
      )}
      <Feedback error={feedback.error} success={feedback.ok} />
    </Card>
  );
}

export function NotificationsPage() {
  const client = useQueryClient();
  const { t, language } = useLanguage();
  const [path, navigate] = useLocation();
  const notifications = useGetNotifications();
  const mark = useMarkNotificationRead();
  const unreadMessages = (notifications.data ?? []).filter((notification) => notification.type === 'ORDER_MESSAGE' && !notification.readAt).length;
  const messagesHref = path.startsWith('/donor') ? '/donor/messages' : '/teacher/messages';
  const homeHref = path.startsWith('/donor') ? '/donor' : path.startsWith('/teacher') ? '/teacher' : '/admin';
  const openUnreadMessageNotifications = () => {
    (notifications.data ?? [])
      .filter((notification) => notification.type === 'ORDER_MESSAGE' && !notification.readAt)
      .forEach((notification) => {
        mark.mutate({ id: notification.id }, {
          onSuccess: () => void client.invalidateQueries({ queryKey: getGetNotificationsQueryKey() }),
        });
      });
  };
  const openNotification = (notification: { id: string; readAt: string | null }) => {
    if (!notification.readAt) {
      mark.mutate({ id: notification.id }, {
        onSuccess: () => void client.invalidateQueries({ queryKey: getGetNotificationsQueryKey() }),
      });
    }
  };
  return (
    <div className="ws-col ws-col-wide">
      <PageHeader
        title={t('workspace.notifications')}
        subtitle="New handoff messages and updates about your offers, requests and account."
        action={<button type="button" className="ws-btn ws-btn-ghost ws-btn-sm" onClick={() => navigate(homeHref)} aria-label={language === 'tn' ? 'Tswala dikitso' : 'Close notifications'} data-testid="button-close-notifications"><X size={15} />{language === 'tn' ? 'Tswala' : 'Close'}</button>}
      />
      <Card>
        {notifications.isError && <ErrorState onRetry={() => void notifications.refetch()} />}
        {unreadMessages > 0 && <div className="ws-unread-message-banner" role="status">
          <div><strong>{unreadMessages} new handoff {unreadMessages === 1 ? 'message' : 'messages'}</strong><p>Open your inbox to catch up on the conversation.</p></div>
          <Link className="ws-btn ws-btn-primary ws-btn-sm" href={messagesHref} onClick={openUnreadMessageNotifications}>{language === 'tn' ? 'Bula melaetsa' : 'Open Messages'}</Link>
        </div>}
        <ListRows empty={notifications.isLoading ? 'Loading…' : 'You’re all caught up 🌱'}
          items={(notifications.data ?? []).map((n) => ({
            id: n.id, title: n.title, detail: n.body, status: n.readAt ? 'Read' : n.type === 'ORDER_MESSAGE' ? 'New message' : 'New',
            right: <>
              {n.targetPath && <Link className="ws-btn ws-btn-soft ws-btn-sm" href={n.targetPath} onClick={() => openNotification(n)}>Open</Link>}
              {!n.readAt && <button className="ws-btn ws-btn-ghost ws-btn-sm" onClick={() => mark.mutate({ id: n.id }, { onSuccess: () => void client.invalidateQueries({ queryKey: getGetNotificationsQueryKey() }) })} data-testid={`button-read-notification-${n.id}`}>Mark read</button>}
            </>,
          }))} />
      </Card>
    </div>
  );
}
