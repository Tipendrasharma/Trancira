// File: frontend/src/components/auth/GoogleAuthButton.jsx

import { GoogleLogin } from '@react-oauth/google';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';


export default function GoogleAuthButton() {
  const { loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/dashboard';

  // Google account choose karne ke baad ye call hoga
  const handleSuccess = async (credentialResponse) => {
    console.log('✅ Google Credential Received:', credentialResponse);

    try {
      toast.loading('Authenticating with Google...', { id: 'google-auth' });

      // Backend ko Google ID token bhejo (POST /api/auth/google)
      await loginWithGoogle({ credential: credentialResponse.credential });

      toast.success('Logged in successfully!', { id: 'google-auth' });
     navigate('/dashboard', { replace: true });
    } catch (err) {
      console.error('❌ Google Auth Error:', err);
      toast.error(
        err.response?.data?.message || 'Google authentication failed on backend',
        { id: 'google-auth' }
      );
    }
  };

  return (
    <div
  style={{
    colorScheme: "light",
    overflow: "hidden",
    borderRadius: "9999px",
    display: "inline-block",
  }}
>    <GoogleLogin
        onSuccess={handleSuccess}
        onError={() => {
          console.error('❌ Google Login Failed or Closed');
          toast.error('Google Sign-In was cancelled or failed.');
        }}
         theme="filled_black"
        shape="pill"
        size="large"
        width="380"
        text="continue_with"
      />
    </div>
  );
}