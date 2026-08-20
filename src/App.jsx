import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import Aura from "./pages/aura";
import Login from "./pages/Login";
import Register from "./pages/Register";
import VerifyEmail from "./pages/VerifyEmail";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Records from "./pages/Records";
import LandingPage from "./components/LandingPage/LandingPage";
<<<<<<< HEAD
=======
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
>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da
import { FeedbackProvider } from "./components/Feedback/FeedbackProvider";
import { PrivacyProvider } from "./components/Privacy/PrivacyProvider";
import { ThemeProvider } from "./components/Theme/ThemeProvider";
import { PreferencesProvider } from "./components/Preferences/PreferencesProvider";
<<<<<<< HEAD
=======
import CookieConsent from "./components/CookieConsent/CookieConsent";
>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da

function RequireAuth({ children }) {
  const token = localStorage.getItem("authToken");
  const location = useLocation();
  return token ? children : <Navigate to="/login" replace state={{ from: location }} />;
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
<<<<<<< HEAD
            />
            <Route
              path="/aura/editar/:recordType/:id"
              element={
                <RequireAuth>
                  <Aura />
                </RequireAuth>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
=======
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
>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da
            </PreferencesProvider>
          </ThemeProvider>
        </PrivacyProvider>
      </FeedbackProvider>
    </BrowserRouter>
  );
}

export default App;
