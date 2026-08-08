import { HashRouter, Routes, Route } from "react-router-dom";
import { LanguageProvider } from "./i18n/LanguageContext";
import { CollaboratorsProvider } from "./context/CollaboratorsContext";
import { AuthProvider } from "./context/AuthContext";
import { ProfileProvider } from "./context/ProfileContext";
import RequireAuth from "./components/RequireAuth";
import AppLayout from "./layouts/AppLayout";
import Welcome from "./pages/Welcome";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import Workspace from "./pages/Workspace";
import TeamSpace from "./pages/TeamSpace";
import Explore from "./pages/Explore";
import Settings from "./pages/Settings";
import OptimizationSuggestion from "./pages/OptimizationSuggestion";

export default function App() {
  return (
    <AuthProvider>
      <ProfileProvider>
      <LanguageProvider>
        <CollaboratorsProvider>
          <HashRouter>
            <Routes>
              <Route path="/" element={<Welcome />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />

              {/* Every real feature is gated behind RequireAuth: no account + login, no access.
                  Sidebar is mounted once inside AppLayout and persists across all of these. */}
              <Route
                element={
                  <RequireAuth>
                    <AppLayout />
                  </RequireAuth>
                }
              >
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/workspace" element={<Workspace />} />
                <Route path="/workspace/suggestion" element={<OptimizationSuggestion />} />
                <Route path="/team" element={<TeamSpace />} />
                <Route path="/explore" element={<Explore />} />
                <Route path="/settings" element={<Settings />} />
              </Route>
            </Routes>
          </HashRouter>
        </CollaboratorsProvider>
      </LanguageProvider>
      </ProfileProvider>
    </AuthProvider>
  );
}