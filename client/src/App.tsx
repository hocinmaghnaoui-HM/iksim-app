import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import AuthPage from "@/pages/AuthPage";
import Home from "@/pages/Home";
import ProfilePage from "@/pages/ProfilePage";
import WalletPage from "@/pages/WalletPage";
import TreasuryPage from "@/pages/TreasuryPage";
import AwakeningPage from "@/pages/AwakeningPage";
import ExplorationPage from "@/pages/ExplorationPage";
import WorldMapPage from "@/pages/WorldMapPage";
import WorldDetailPage from "@/pages/WorldDetailPage";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";

function Router() {
  return <Switch>
    <Route path="/" component={Home} />
    <Route path="/login">{() => <AuthPage mode="login" />}</Route>
    <Route path="/register">{() => <AuthPage mode="register" />}</Route>
    <Route path="/profile" component={ProfilePage} />
    <Route path="/wallet" component={WalletPage} />
    <Route path="/treasury" component={TreasuryPage} />
    <Route path="/awakening" component={AwakeningPage} />
    <Route path="/exploration" component={ExplorationPage} />
    <Route path="/world-map" component={WorldMapPage} />
    <Route path="/world/:worldKey" component={WorldDetailPage} />
    <Route path="/404" component={NotFound} />
    <Route component={NotFound} />
  </Switch>;
}

export default function App() {
  return <ErrorBoundary><ThemeProvider defaultTheme="dark"><TooltipProvider><Toaster /><Router /></TooltipProvider></ThemeProvider></ErrorBoundary>;
}
