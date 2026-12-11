import { useEffect, useState } from 'react';
import { Download, MoreVertical, Share2 } from 'lucide-react';
import { useLanguage } from '../lib/language';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

type InstallPlatform = 'ios' | 'android' | 'computer';

function isAppleMobileDevice() {
  return (
    /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

function isRunningInstalled() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function currentInstallPlatform(): InstallPlatform {
  if (isAppleMobileDevice()) return 'ios';
  if (/Android/i.test(navigator.userAgent)) return 'android';
  return 'computer';
}

export function InstallAppButton() {
  const { t } = useLanguage();
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [isAppleDevice, setIsAppleDevice] = useState(false);
  const [platform, setPlatform] = useState<InstallPlatform>('computer');
  const [isInstalled, setIsInstalled] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setIsAppleDevice(isAppleMobileDevice());
    setPlatform(currentInstallPlatform());
    setIsInstalled(isRunningInstalled());

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstallPrompt(null);
      setIsInstalled(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!isAppleDevice && installPrompt) {
      const prompt = installPrompt;
      try {
        await prompt.prompt();
        const choice = await prompt.userChoice;
        if (choice.outcome === 'accepted') setIsInstalled(true);
        setInstallPrompt(null);
      } catch {
        setInstallPrompt(null);
        setIsOpen(true);
      }
      return;
    }
    setIsOpen(true);
  };

  if (isInstalled) return null;

  return (
    <>
      <button
        type="button"
        className="install-app-button"
        onClick={() => void handleInstall()}
        aria-label={t('install.button')}
      >
        <Download size={16} aria-hidden="true" />
        <span className="install-app-label">{t('install.button')}</span>
      </button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="install-dialog">
          <DialogHeader>
            <DialogTitle>{t('install.title')}</DialogTitle>
            <DialogDescription className="install-dialog-description">
              {t('install.description')}
            </DialogDescription>
          </DialogHeader>

          <div className="install-platform-grid install-platform-grid-single">
            {platform === 'ios' && (
              <section className="install-platform-card install-platform-ios">
                <h3><Share2 size={18} aria-hidden="true" /> {t('install.ios.title')}</h3>
                <p className="install-platform-note">{t('install.ios.note')}</p>
                <ol className="install-steps">
                  <li>Open <strong>sedibeng.vercel.app</strong> in Safari.</li>
                  <li>Tap the <strong>Share</strong> button at the bottom of Safari.</li>
                  <li>Choose <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.</li>
                  <li>Open Sedibeng from its new Home Screen icon.</li>
                </ol>
              </section>
            )}

            {platform === 'android' && (
              <section className="install-platform-card">
                <h3><MoreVertical size={18} aria-hidden="true" /> {t('install.android.title')}</h3>
                <p className="install-platform-note">{t('install.android.note')}</p>
                <ol className="install-steps">
                  <li>Open Sedibeng in <strong>Chrome</strong>.</li>
                  <li>Tap Chrome’s <strong>⋮</strong> menu.</li>
                  <li>Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
                </ol>
              </section>
            )}

            {platform === 'computer' && (
              <section className="install-platform-card">
                <h3><Download size={18} aria-hidden="true" /> {t('install.computer.title')}</h3>
                <p className="install-platform-note">{t('install.computer.note')}</p>
                <ol className="install-steps">
                  <li>Open Sedibeng in <strong>Chrome or Edge</strong>.</li>
                  <li>Choose <strong>Install Sedibeng</strong> from the address-bar icon or browser menu.</li>
                </ol>
              </section>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
