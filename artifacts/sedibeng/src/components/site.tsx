import { type ImgHTMLAttributes, type SyntheticEvent } from 'react';
import { Link } from 'wouter';
import { ArrowUpRight, BookOpen, HeartHandshake, Shield } from 'lucide-react';
import { useGetAuthSession } from '@workspace/api-client-react';
import { InstallAppButton } from './install-app';
import { LanguageToggle } from './language-toggle';
import { useLanguage } from '../lib/language';

const fallbackPhoto = '/images/sedibeng-community-preparation.jpg';

export function PhotoImage(props: ImgHTMLAttributes<HTMLImageElement>) {
  const handleError = (event: SyntheticEvent<HTMLImageElement>) => {
    props.onError?.(event);
    if (event.defaultPrevented) return;

    const image = event.currentTarget;
    if (image.dataset.fallbackApplied) {
      image.removeAttribute('src');
      image.classList.add('photo-image-failed');
      return;
    }

    image.dataset.fallbackApplied = 'true';
    image.src = fallbackPhoto;
  };

  return <img {...props} onError={handleError}/>;
}

export function Brand() {
  return <Link href="/" className="brand" data-testid="link-brand"><img className="brand-logo" src="/sedibeng-mark.png" alt="" /><span>Sedibeng</span></Link>;
}

export function Header() {
  const session = useGetAuthSession();
  const { t } = useLanguage();
  const user = session.data?.user;
  const workspace = user
    ? user.role === 'ADMIN'
      ? '/admin'
      : user.role === 'TEACHER'
        ? '/teacher'
        : '/donor'
    : '/sign-in';
  return <header className="site-header" data-testid="site-header">
    <Brand />
    <nav className="nav-links" aria-label="Main navigation">
      <Link href="/requests" data-testid="link-catalogue">{t('nav.requests')}</Link>
      <a href="/#how-it-works" data-testid="link-how-it-works">{t('nav.how')}</a>
      <a href="/#about-us" data-testid="link-about-us">{t('nav.about')}</a>
      <Link href={workspace} data-testid="link-account">{user ? t('nav.workspace') : t('nav.account')}</Link>
    </nav>
    <div className="nav-actions">
      <LanguageToggle />
      <InstallAppButton />
      {user ? (
        <Link href={workspace} className="button button-primary" data-testid="link-workspace">
          {t('nav.open')} <ArrowUpRight size={15}/>
        </Link>
      ) : (
        <>
          <Link href="/sign-in" className="button button-outline" data-testid="link-sign-in">{t('nav.signin')}</Link>
          <Link href="/register/donor" className="button button-primary" data-testid="link-give-goods">{t('nav.give')} <ArrowUpRight size={15}/></Link>
        </>
      )}
    </div>
  </header>;
}

export function Footer() {
  const { t } = useLanguage();
  return <footer className="footer" data-testid="site-footer"><div className="footer-inner">
    <Brand />
    <div className="footer-links">
      <Link href="/requests" data-testid="footer-catalogue">{t('nav.footer.requests')}</Link>
      <Link href="/register/teacher" data-testid="footer-teacher">{t('nav.footer.teacher')}</Link>
      <Link href="/register/donor" data-testid="footer-donor">{t('nav.footer.donor')}</Link>
      <Link href="/sign-in" data-testid="footer-signin">{t('nav.footer.signin')}</Link>
      <a href="/#about-us" data-testid="footer-about-us">{t('nav.footer.about')}</a>
      <a className="footer-developer-link" href="https://shammahmakati.vercel.app" target="_blank" rel="noopener noreferrer" data-testid="footer-developer-credit">{t('footer.developed')}</a>
    </div>
    <span>© Sedibeng · {t('footer.shared')}</span>
  </div></footer>;
}

export function DemoTag({ label = 'Development sample data' }: { label?: string }) {
  return <span className="demo-pill" data-testid="status-demonstration"><i aria-hidden="true"/>{label}</span>;
}

export function ErrorState({ onRetry }: { onRetry: () => void }) {
  return <div className="state-panel" role="alert" data-testid="state-api-error">
    <Shield size={25} strokeWidth={1.5} />
    <h3>We couldn’t load this just now</h3>
    <p>Please check your connection and try again.</p>
    <button className="button button-outline" onClick={onRetry} data-testid="button-retry">Try again</button>
  </div>;
}

export function LoadingState({ label = 'Loading content' }: { label?: string }) {
  return <div className="state-panel" role="status" data-testid="state-loading"><BookOpen size={24} strokeWidth={1.5}/><h3>{label}</h3><p>Gathering the latest information.</p></div>;
}

export function PrivacyNote() {
  return <div className="privacy-note" data-testid="notice-safeguarding"><HeartHandshake size={16} style={{display:'inline',verticalAlign:'middle',marginRight:6}}/>Learners never have accounts or contact with donors. Requests share school-level context only—never a learner’s identity or private circumstances.</div>;
}
