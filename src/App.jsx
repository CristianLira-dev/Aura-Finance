import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Aura from "./pages/aura";
import Login from "./pages/Login";
import Register from "./pages/Register";
import { FeedbackProvider } from "./components/Feedback/FeedbackProvider";
import { PrivacyProvider } from "./components/Privacy/PrivacyProvider";

function RequireAuth({ children }) {
  const token = localStorage.getItem("authToken");
  return token ? children : <Navigate to="/login" replace />;
}

function App() {
  return (
    <BrowserRouter>
      <FeedbackProvider>
        <PrivacyProvider>
          <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/"
            element={
              <RequireAuth>
                <Aura />
              </RequireAuth>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </PrivacyProvider>
      </FeedbackProvider>
    </BrowserRouter>
  );
}

export default App;
