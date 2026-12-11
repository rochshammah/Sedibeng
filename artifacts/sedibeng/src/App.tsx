import { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Redirect, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { getCsrfToken, setCsrfTokenGetter } from '@workspace/api-client-react';
import { AuthPage, HomePage, NotFoundPage, RequestDetailPage, RequestsPage } from './pages/pages';
import { Workspace, areaForPath } from './workspace';
import { Footer, Header } from './components/site';
import { LanguageProvider } from './lib/language';

const queryClient = new QueryClient();
let csrfToken: string | null = null;
let csrfTokenPromise: Promise<string | null> | null = null;
let csrfTokenExpiresAt = 0;

async function getLazyCsrfToken() {
  if (csrfToken && Date.now() < csrfTokenExpiresAt) return csrfToken;
  csrfToken = null;
  if (!csrfTokenPromise) {
    csrfTokenPromise = getCsrfToken()
      .then((result) => {
        csrfToken = result.csrfToken;
        csrfTokenExpiresAt = Date.now() + 10 * 60 * 1000;
        return csrfToken;
      })
      .catch(() => null)
      .finally(() => {
        csrfTokenPromise = null;
      });
  }
  return csrfTokenPromise;
}

function Bootstrap() {
  useEffect(() => {
    setCsrfTokenGetter(getLazyCsrfToken);
    return () => setCsrfTokenGetter(null);
  }, []);
  return <Router/>;
}

function Router() {
  const [path] = useLocation();
  const area = areaForPath(path);
  // Signed-in workspaces get their own app-style shell, without the marketing header and footer.
  if (area) return <ErrorBoundary><Workspace area={area}/></ErrorBoundary>;
  return <ErrorBoundary><div className="site-shell"><Header/><Switch>
    <Route path="/" component={HomePage}/>
    <Route path="/requests" component={RequestsPage}/>
    <Route path="/requests/:id">{() => <RequestDetailPage/>}</Route>
    <Route path="/sign-in">{() => <AuthPage kind="signin"/>}</Route>
    <Route path="/register/donor">{() => <AuthPage kind="donor"/>}</Route>
    <Route path="/register/teacher">{() => <AuthPage kind="teacher"/>}</Route>
    <Route path="/forgot-password">{() => <AuthPage kind="forgot"/>}</Route>
    <Route path="/reset-password">{() => <AuthPage kind="reset"/>}</Route>
    <Route path="/verify-email">{() => <AuthPage kind="verify"/>}</Route>
    <Route path="/dashboard/donor">{() => <Redirect to="/donor" replace/>}</Route>
    <Route path="/dashboard/teacher">{() => <Redirect to="/teacher" replace/>}</Route>
    <Route path="/dashboard/admin">{() => <Redirect to="/admin" replace/>}</Route>
    <Route component={NotFoundPage}/>
  </Switch><Footer/></div></ErrorBoundary>;
}

function App() {
  return <LanguageProvider><QueryClientProvider client={queryClient}><TooltipProvider><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}><Bootstrap/></WouterRouter><Toaster/></TooltipProvider></QueryClientProvider></LanguageProvider>;
}
export default App;
