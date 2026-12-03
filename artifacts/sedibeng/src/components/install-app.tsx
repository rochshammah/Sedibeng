import { useEffect, useState } from 'react';
import { Download, MoreVertical, Share2 } from 'lucide-react';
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

export function InstallAppButton() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [isAppleDevice, setIsAppleDevice] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setIsAppleDevice(isAppleMobileDevice());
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
      setInstallPrompt(null);
      try {
        await prompt.prompt();
        const choice = await prompt.userChoice;
        if (choice.outcome === 'accepted') setIsInstalled(true);
      } catch {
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
        aria-label="Install the Sedibeng app"
      >
        <Download size={16} aria-hidden="true" />
        <span className="install-app-label">Install app</span>
      </button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="install-dialog">
          <DialogHeader>
            <DialogTitle>Get Sedibeng on your device</DialogTitle>
            <DialogDescription className="install-dialog-description">
              Add Sedibeng to your Home Screen for quick access.
            </DialogDescription>
          </DialogHeader>

          <div className="install-platform-grid">
            <section className="install-platform-card install-platform-ios">
              <h3><Share2 size={18} aria-hidden="true" /> iPhone or iPad</h3>
              <p className="install-platform-note">Use Safari for these steps.</p>
              <ol className="install-steps">
                <li>Open <strong>sedibeng.vercel.app</strong> in Safari. If it opened in another app, choose “Open in Safari”.</li>
                <li>Tap the <strong>Share</strong> button — the square with an arrow pointing up.</li>
                <li>Scroll the menu and tap <strong>Add to Home Screen</strong>. If it is missing, scroll to “Edit Actions” and add it.</li>
                <li>If you see <strong>Open as Web App</strong>, turn it on, then tap <strong>Add</strong>.</li>
                <li>Open Sedibeng from its new icon on your Home Screen.</li>
              </ol>
            </section>

            <section className="install-platform-card">
              <h3><MoreVertical size={18} aria-hidden="true" /> Android</h3>
              <p className="install-platform-note">Chrome gives the smoothest install.</p>
              <ol className="install-steps">
                <li>Open Sedibeng in <strong>Chrome</strong>.</li>
                <li>Tap <strong>Install app</strong> on this page, or open Chrome’s <strong>⋮</strong> menu.</li>
                <li>Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>, then confirm.</li>
              </ol>
            </section>

            <section className="install-platform-card">
              <h3><Download size={18} aria-hidden="true" /> Computer</h3>
              <p className="install-platform-note">Chrome and Edge support installation.</p>
              <ol className="install-steps">
                <li>Open Sedibeng in Chrome or Edge.</li>
                <li>Choose <strong>Install Sedibeng</strong> from the browser menu or address bar.</li>
              </ol>
            </section>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
