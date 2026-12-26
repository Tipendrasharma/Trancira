import { Routes, Route } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { Toaster } from 'react-hot-toast';
import ProtectedRoute from './routes/ProtectedRoute';
import { useEffect } from 'react';

// Context Providers
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';

// Public Pages
import LandingPage from './pages/public/LandingPage';
import PricingPage from './pages/public/PricingPage';
import ContactPage from './pages/public/ContactPage';
import NotFoundPage from './pages/public/NotFoundPage';

// Auth Pages (Google OAuth Integrated)
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import PrivacyPolicy from './pages/policy/PrivacyPolicy';
import TermsOfService from './pages/policy/Terms';


// Protected Dashboard Workspace
import DashboardLayout from './layouts/DashboardLayout';
import GenerateTranscript from './pages/transcript/GenerateTranscript';
import TranscriptHistory from './pages/transcript/TranscriptHistory';
import TranscriptDetails from './pages/transcript/TranscriptDetails';
import DashboardPricing from './pages/dashboard/DashboardPricing';
import DashboardOverview from './pages/dashboard/DashboardOverview';
import SettingsPage from './pages/settings/SettingsPage';

const VITE_GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

// Toasts read the same CSS variables as the rest of the app, so they follow the theme instantly.
const toastOptions = {
  duration: 3500,
  style: {
    background: 'rgb(var(--bg-popover))',
    color: 'rgb(var(--text-primary))',
    boxShadow: 'var(--shadow-pop)',
    borderRadius: '12px',
    fontSize: '13px',
  },
  success: { iconTheme: { primary: 'rgb(var(--success))', secondary: 'rgb(var(--bg-popover))' } },
  error: { iconTheme: { primary: 'rgb(var(--danger))', secondary: 'rgb(var(--bg-popover))' } },
};

export default function App() {
  useEffect(() => {
    const wakeUpBackend = async () => {
      try {
        // Aapka backend URL (vite env se ya direct fallback)
        const apiUrl = import.meta.env.API_BASE_URL || 'http://localhost:5000/api';
        const baseUrl = apiUrl.replace(/\/api\/?$/, ''); // '/api' hata kar base URL banayega

        // Background me silent ping (User ko koi error ya loader nahi dikhega)
        await fetch(`${baseUrl}/health`, { 
          method: 'GET',
          headers: { 'Cache-Control': 'no-cache' }
        });
        console.log('[Trancira] Backend warm-up ping sent successfully');
      } catch (e) {
        // Agar Render cold start me 30-40s le raha hai, tab bhi frontend crash nahi hoga
        console.log('[Trancira] Backend is spinning up in background...');
      }
    };

    wakeUpBackend();
  }, []); // [] = sirf pehli baar website open hone par chalega

  return (
    <GoogleOAuthProvider clientId={VITE_GOOGLE_CLIENT_ID}>
      <ThemeProvider>
        <AuthProvider>
          <Toaster position="top-right" toastOptions={toastOptions} />

          <Routes>
            {/* Public */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/contact" element={<ContactPage standalone />} />

            {/* Auth */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<TermsOfService />} />
           
            {/* Protected dashboard */}
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<DashboardLayout />}>
                <Route index element={<GenerateTranscript />} />
                <Route path="overview" element={<DashboardOverview />} />
                <Route path="history" element={<TranscriptHistory />} />
                <Route path="transcript/:id" element={<TranscriptDetails />} />
                <Route path="pricing" element={<DashboardPricing />} />
                <Route path="contact" element={<ContactPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>
            </Route>

            {/* 404 */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AuthProvider>
      </ThemeProvider>
    </GoogleOAuthProvider>
  );
}