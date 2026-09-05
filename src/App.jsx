import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import Aura from "./pages/aura";
import Login from "./pages/Login";
import Register from "./pages/Register";
import VerifyEmail from "./pages/VerifyEmail";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Records from "./pages/Records";
import LandingPage from "./components/LandingPage/LandingPage";
import {
  AuraBoxInvestPage,
  AuraCategoriesPage,
  AuraDashboardPage,
  AuraExpensesPage,
  AuraEvolutionPage,
  AuraImportPage,
  AuraIncomePage,
  AuraInvestPage,
  AuraJointAccountPage,
  AuraRecordsPage,
  AuraStatementPage,
} from "./pages/AuraRoutePages";
import { FeedbackProvider } from "./components/Feedback/FeedbackProvider";
import { PrivacyProvider } from "./components/Privacy/PrivacyProvider";
import { ThemeProvider } from "./components/Theme/ThemeProvider";
import { PreferencesProvider } from "./components/Preferences/PreferencesProvider";
import CookieConsent from "./components/CookieConsent/CookieConsent";
import { clearAuthSession, getStoredAuthInspection } from "./lib/authToken";

const MAX_TIMEOUT_MS = 2_147_483_647;

function RequireAuth({ children }) {
  const location = useLocation();
  const [, setSessionRevision] = useState(0);
  const inspection = getStoredAuthInspection(localStorage, { clockToleranceSeconds: 0 });

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === "authToken" || event.key === null) {
        setSessionRevision((current) => current + 1);
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  useEffect(() => {
    if (!inspection.valid) {
      clearAuthSession(localStorage, { preserveEmail: true });
      return undefined;
    }

    const remaining = Math.max(0, inspection.expiresAt - Date.now());
    const timeoutId = window.setTimeout(
      () => setSessionRevision((current) => current + 1),
      Math.min(remaining + 100, MAX_TIMEOUT_MS),
    );

    return () => window.clearTimeout(timeoutId);
  }, [inspection.expiresAt, inspection.valid]);

  return inspection.valid
    ? children
    : <Navigate to="/login" replace state={{ from: location, sessionExpired: inspection.reason === "expired" }} />;
}

function App() {
  return (
    <BrowserRouter>
      <FeedbackProvider>
        <PrivacyProvider>
          <ThemeProvider>
            <PreferencesProvider>
              <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/registrar" element={<Register />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/resetpassword" element={<ResetPassword />} />
            <Route
              path="/registros"
              element={
                <RequireAuth>
                  <Records />
                </RequireAuth>
              }
            />
            <Route
              path="/aura"
              element={
                <RequireAuth>
                  <Aura />
                </RequireAuth>
              }
            >
              <Route index element={<AuraDashboardPage />} />
              <Route path="registros" element={<AuraRecordsPage />} />
              <Route path="receitas" element={<AuraIncomePage />} />
              <Route path="despesas" element={<AuraExpensesPage />} />
              <Route path="evolucao" element={<AuraEvolutionPage />} />
              <Route path="categorias" element={<AuraCategoriesPage />} />
              <Route path="extrato" element={<AuraStatementPage />} />
              <Route path="importar-extrato" element={<AuraImportPage />} />
              <Route path="invest" element={<AuraInvestPage />} />
              <Route path="boxinvest" element={<AuraBoxInvestPage />} />
              <Route path="contaconjunta" element={<AuraJointAccountPage section="overview" />} />
              <Route path="contaconjunta/membros" element={<AuraJointAccountPage section="members" />} />
              <Route path="contaconjunta/movimentacoes" element={<AuraJointAccountPage section="transactions" />} />
              <Route path="contaconjunta/investimentos" element={<AuraJointAccountPage section="investments" />} />
              <Route path="editar/:recordType/:id" element={<AuraDashboardPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              <CookieConsent />
            </PreferencesProvider>
          </ThemeProvider>
        </PrivacyProvider>
      </FeedbackProvider>
    </BrowserRouter>
  );
}

export default App;
