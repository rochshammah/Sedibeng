import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type Language = 'en' | 'tn';

type Dictionary = Record<string, { en: string; tn: string }>;

const dictionary: Dictionary = {
  'nav.requests': { en: 'Browse requests', tn: 'Batla dikopo' },
  'nav.how': { en: 'How it works', tn: 'E dira jang' },
  'nav.about': { en: 'About us', tn: 'Ka ga rona' },
  'nav.account': { en: 'Your account', tn: 'Akhaonto ya gago' },
  'nav.workspace': { en: 'Your workspace', tn: 'Lefelo la gago la tiro' },
  'nav.signin': { en: 'Sign in', tn: 'Tsena' },
  'nav.give': { en: 'Give goods', tn: 'Naya dilwana' },
  'nav.open': { en: 'Open workspace', tn: 'Bula lefelo la tiro' },
  'nav.footer.requests': { en: 'Requests', tn: 'Dikopo' },
  'nav.footer.teacher': { en: 'For teachers', tn: 'Bakatisi' },
  'nav.footer.donor': { en: 'For donors', tn: 'Badiri ba seatla' },
  'nav.footer.signin': { en: 'Sign in', tn: 'Tsena' },
  'nav.footer.about': { en: 'About us', tn: 'Ka ga rona' },
  'nav.language': { en: 'Language', tn: 'Puo' },
  'nav.english': { en: 'English', tn: 'Sekgoa' },
  'nav.setswana': { en: 'Setswana', tn: 'Setswana' },
  'footer.developed': { en: 'Developed by Shammah Makati', tn: 'E tlhamiwe ke Shammah Makati' },
  'footer.shared': { en: 'Shared with care', tn: 'E abelanwe ka tlhokomelo' },
  'install.title': { en: 'Get Sedibeng on your device', tn: 'Tsaya Sedibeng mo lefelong la gago' },
  'install.description': { en: 'Add Sedibeng to your Home Screen for quick access.', tn: 'Tsenya Sedibeng mo Home Screen ya gago gore o kgone go e fitlhelela ka bonako.' },
  'install.button': { en: 'Install app', tn: 'Tsenya sediriswa' },
  'install.ios.title': { en: 'iPhone or iPad', tn: 'iPhone kgotsa iPad' },
  'install.ios.note': { en: 'Use Safari for these steps.', tn: 'Dirisa Safari mo dikgakololong tse.' },
  'install.android.title': { en: 'Android', tn: 'Android' },
  'install.android.note': { en: 'Use Chrome for the quickest install.', tn: 'Dirisa Chrome gore o tsenye ka bonako.' },
  'install.computer.title': { en: 'Computer', tn: 'Khomputara' },
  'install.computer.note': { en: 'Chrome and Edge support app installation.', tn: 'Chrome le Edge di tshegetsa go tsenya sediriswa.' },
  'hero.eyebrow': { en: 'School essentials, shared with care', tn: 'Didiriswa tsa sekolo, di abelanwe ka tlhokomelo' },
  'hero.title1': { en: 'A little help.', tn: 'Thuso e nnye.' },
  'hero.title2': { en: 'A fuller desk.', tn: 'Setafole se se tletseng.' },
  'hero.copy': { en: 'Sedibeng brings teachers’ requests for physical school goods together with people ready to help—quietly, thoughtfully, with learners’ dignity at the centre.', tn: 'Sedibeng e kopanya dikopo tsa barutisi tsa dilwana tsa sekolo le batho ba ba ikemiseditseng go thusa—ka tidimalo, ka kelotlhoko, ka seriti sa baithuti mo gare.' },
  'hero.browse': { en: 'Browse school needs', tn: 'Batla ditlhoko tsa sekolo' },
  'hero.teacher': { en: 'I’m a teacher', tn: 'Ke morutisi' },
  'hero.workspace': { en: 'Teacher workspace', tn: 'Lefelo la tiro la morutisi' },
  'hero.physical': { en: 'Physical goods only', tn: 'Dilwana tse di bonalang fela' },
  'hero.nomoney': { en: 'No money transfers', tn: 'Ga go na madi a a fetisediwang' },
  'hero.private': { en: 'Learners stay private', tn: 'Baithuti ba nna mo sephiring' },
  'hero.next': { en: 'For the next school day', tn: 'Tirong ya letsatsi le le latelang la sekolo' },
  'home.care': { en: 'A careful exchange', tn: 'Pheto e e tlhokometseng' },
  'home.section.title': { en: 'Support that stays close to what a school needs.', tn: 'Thuso e e tsamaelanang le se sekolo se se tlhokang.' },
  'home.section.copy': { en: 'Teachers describe school-level needs. Donors offer useful physical goods. Every step keeps learner privacy in view.', tn: 'Barutisi ba tlhalosa ditlhoko tsa sekolo. Badiri ba seatla ba aba dilwana tse di thusang. Kgato nngwe le nngwe e tshireletsa sephiri sa baithuti.' },
  'home.step1': { en: 'Share the school need', tn: 'Abela sekolo se se tlhokang' },
  'home.step2': { en: 'Choose goods to give', tn: 'Tlhopha dilwana tse o tla di nayang' },
  'home.step3': { en: 'Keep dignity in view', tn: 'Tshola seriti mo mogopolong' },
  'about.eyebrow': { en: 'About us', tn: 'Ka ga rona' },
  'about.title': { en: 'Our Mission: Empowering Potential, Preserving Dignity', tn: 'Maikaelelo a Rona: Go Dira Gore Bokgoni Bo Holelele, Go Tshola Seriti' },
  'about.copy': { en: 'Building a Botswana where every student has the opportunity to learn, grow, and thrive.', tn: 'Go aga Botswana kwa moithuti mongwe le mongwe a nang le tšhono ya go ithuta, go gola le go atlega.' },
  'workspace.notifications': { en: 'Notifications', tn: 'Dikitso' },
  'workspace.post': { en: 'Post a need', tn: 'Kwala tlhokego' },
  'workspace.visit': { en: 'Visit the website', tn: 'Etela webosaete' },
  'workspace.signout': { en: 'Sign out', tn: 'Tswala akhaonto' },
  'workspace.signingout': { en: 'Signing out…', tn: 'O a tswa…' },
  'workspace.home': { en: 'Home', tn: 'Teng gawe' },
  'workspace.saved': { en: 'Saved', tn: 'Di bolokilwe' },
  'workspace.goods': { en: 'My goods', tn: 'Dilwana tsa me' },
  'workspace.activity': { en: 'Activity', tn: 'Ditiro' },
  'workspace.messages': { en: 'Messages', tn: 'Melaetsa' },
  'workspace.me': { en: 'Me', tn: 'Nna' },
  'workspace.requests': { en: 'Requests', tn: 'Dikopo' },
  'workspace.offers': { en: 'Offers', tn: 'Ditlhahiso' },
  'workspace.handoffs': { en: 'Handoffs', tn: 'Go neela dilwana' },
  'workspace.verify': { en: 'Verify', tn: 'Netefatsa' },
  'workspace.moderate': { en: 'Moderate', tn: 'Laola' },
  'workspace.people': { en: 'People', tn: 'Batho' },
  'workspace.reports': { en: 'Reports', tn: 'Dipego' },
  'auth.signin.title': { en: 'Welcome back.', tn: 'O amogelesegile gape.' },
  'auth.signin.copy': { en: 'Sign in to continue your work with Sedibeng.', tn: 'Tsena go tswelela ka tiro ya gago le Sedibeng.' },
  'auth.signin.submit': { en: 'Sign in', tn: 'Tsena' },
  'auth.donor.title': { en: 'Give something useful.', tn: 'Naya sengwe se se thusang.' },
  'auth.donor.copy': { en: 'Create a donor account to offer physical school goods.', tn: 'Itlhamela akhaonto ya mosadi/mosebeletsi gore o neele dilwana tsa sekolo.' },
  'auth.donor.submit': { en: 'Create donor account', tn: 'Tlhamela akhaonto ya moroba' },
  'auth.teacher.title': { en: 'Start with the school need.', tn: 'Simolola ka tlhoko ya sekolo.' },
  'auth.teacher.copy': { en: 'Create a teacher account to share school-level requests.', tn: 'Itlhamela akhaonto ya morutisi go abela dikopo tsa sekolo.' },
  'auth.teacher.submit': { en: 'Create teacher account', tn: 'Tlhamela akhaonto ya morutisi' },
  'auth.forgot.title': { en: 'A fresh start.', tn: 'Tshimologo e ntšhwa.' },
  'auth.reset.title': { en: 'Choose a new password.', tn: 'Tlhopha lephata le leswa.' },
  'auth.verify.title': { en: 'Verify your email.', tn: 'Netefatsa email ya gago.' },
  'auth.account': { en: 'Your Sedibeng account', tn: 'Akhaonto ya gago ya Sedibeng' },
  'requests.title': { en: 'Requests, with care.', tn: 'Dikopo, ka tlhokomelo.' },
  'requests.copy': { en: 'Published school needs for physical goods. Personal learner details are never included.', tn: 'Ditlhoko tsa sekolo tse di anametseng tsa dilwana tse di bonalang. Tshedimosetso ya baithuti ga e tsenngwe.' },
  'requests.search': { en: 'Search items, schools or categories', tn: 'Batla dilwana, dikolo kgotsa ditlhopha' },
};

type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: string) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('sedibeng-language');
    return saved === 'tn' ? 'tn' : 'en';
  });

  useEffect(() => {
    localStorage.setItem('sedibeng-language', language);
    document.documentElement.lang = language === 'tn' ? 'tn' : 'en';
  }, [language]);

  const value = useMemo(() => ({
    language,
    setLanguage: (next: Language) => setLanguageState(next),
    t: (key: string) => dictionary[key]?.[language] ?? dictionary[key]?.en ?? key,
  }), [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error('useLanguage must be used inside LanguageProvider');
  return value;
}
