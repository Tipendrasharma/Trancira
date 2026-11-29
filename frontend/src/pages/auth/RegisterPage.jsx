// File: frontend/src/pages/auth/RegisterPage.jsx

import { useState, useRef, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { 
  CircleNotch, 
  Eye, 
  EyeSlash, 
  ArrowRight, 
  EnvelopeSimple, 
  ArrowLeft 
} from '@phosphor-icons/react';

import { authService } from '../../services/auth/auth.service';
import { useAuth } from '../../contexts/AuthContext';
import GoogleAuthButton from '../../components/auth/GoogleAuthButton';


export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');
  
  // Stages: 'form' | 'otp'
  const [stage, setStage] = useState('form');
  const [registeredEmail, setRegisteredEmail] = useState('');
  
  // 6-Digit OTP State
  const [otpValues, setOtpValues] = useState(['', '', '', '', '', '']);
  const [isVerifying, setIsVerifying] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(60);
  const inputRefs = useRef([]);

  const { checkAuth } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
    },
    mode: 'onTouched',
  });

  // Countdown timer for resend code
  useEffect(() => {
    let timer;
    if (stage === 'otp' && resendCooldown > 0) {
      timer = setInterval(() => setResendCooldown((prev) => prev - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [stage, resendCooldown]);

  // 1. Submit Registration Form -> Sends OTP
  const onRegisterSubmit = async (data) => {
    setServerError('');
    try {
      const payload = {
        fullName: data.fullName.trim(),
        email: data.email.trim().toLowerCase(),
        password: data.password,
      };

      const res = await authService.register(payload);
      
      // Save email and switch to OTP stage
      setRegisteredEmail(payload.email);
      setStage('otp');
      toast.success(res.message || 'Verification code sent to your email!');
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed. Please check your details.';
      setServerError(msg);
      toast.error(msg);
    }
  };

  // 2. Handle 6-Box OTP Input Logic
  const handleOtpChange = (index, value) => {
    if (isNaN(value)) return;

    const newOtp = [...otpValues];
    newOtp[index] = value.slice(-1); // Only take last character
    setOtpValues(newOtp);

    // Auto-focus next input box
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // If all 6 digits entered, auto-verify
    const completeCode = newOtp.join('');
    if (completeCode.length === 6) {
      submitOtpVerification(completeCode);
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpValues[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  // 3. Verify OTP Call
  const submitOtpVerification = async (codeToVerify) => {
    const finalOtp = codeToVerify || otpValues.join('');
    if (finalOtp.length !== 6) {
      toast.error('Please enter the complete 6-digit code');
      return;
    }

    setIsVerifying(true);
    setServerError('');

    try {
      await authService.verifyOtp({ email: registeredEmail, otp: finalOtp });
      toast.success('Email verified! Logging you in...');
      await checkAuth();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid or expired verification code.';
      setServerError(msg);
      toast.error(msg);
    } finally {
      setIsVerifying(false);
    }
  };

  // 4. Resend OTP Call
  const handleResend = async () => {
    if (resendCooldown > 0) return;
    try {
      await authService.resendOtp(registeredEmail);
      setResendCooldown(60);
      toast.success('New 6-digit code dispatched to your email!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to resend code');
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#0c0c0e] px-6 py-12 selection:bg-white selection:text-zinc-950 font-sans">
      <div className="w-full max-w-[420px] mx-auto flex flex-col items-center">
        
        {/* =============================================================== */}
        {/* STAGE 1: REGISTRATION FORM                                      */}
        {/* =============================================================== */}
        {stage === 'form' && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="w-full">
            <div className="text-center w-full mb-8">
              <h1 className="text-[32px] font-bold tracking-[-0.03em] text-white leading-tight">
                Create an account
              </h1>
              <p className="mt-2 text-[15px] text-zinc-400 font-normal">
                Already have an account?{' '}
                <Link to="/login" className="font-medium text-blue-500 hover:text-blue-400 transition-colors">
                  Log in
                </Link>
              </p>
            </div>

            {/* Error Banner */}
            <AnimatePresence>
              {serverError && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="w-full mb-5 rounded-2xl bg-red-950/40 border border-red-900/50 px-4 py-3 text-center"
                >
                  <p className="text-[14px] font-medium text-red-400">{serverError}</p>
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleSubmit(onRegisterSubmit)} className="w-full space-y-3.5" noValidate>
              {/* Full Name */}
              <div>
                <input
                  type="text"
                  placeholder="Full name"
                  className={`w-full h-[52px] px-4 rounded-xl text-[15px] outline-none bg-[#18181b] text-zinc-100 placeholder:text-zinc-500 border ${
                    errors.fullName ? 'border-red-500/80 focus:ring-1 focus:ring-red-500' : 'border-transparent focus:border-zinc-700'
                  }`}
                  {...register('fullName', {
                    required: 'Full name is required',
                    minLength: { value: 3, message: 'Minimum 3 characters required' },
                  })}
                />
                {errors.fullName && <p className="mt-1.5 ml-2 text-[12px] font-medium text-red-400">{errors.fullName.message}</p>}
              </div>

              {/* Email */}
              <div>
                <input
                  type="email"
                  placeholder="name@work.com"
                  className={`w-full h-[52px] px-4 rounded-xl text-[15px] outline-none bg-[#18181b] text-zinc-100 placeholder:text-zinc-500 border ${
                    errors.email ? 'border-red-500/80 focus:ring-1 focus:ring-red-500' : 'border-transparent focus:border-zinc-700'
                  }`}
                  {...register('email', {
                    required: 'Email is required',
                    pattern: { value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i, message: 'Enter a valid email' },
                  })}
                />
                {errors.email && <p className="mt-1.5 ml-2 text-[12px] font-medium text-red-400">{errors.email.message}</p>}
              </div>

              {/* Password */}
              <div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Password (minimum 8 characters)"
                    className={`w-full h-[52px] pl-4 pr-12 rounded-xl text-[15px] outline-none bg-[#18181b] text-zinc-100 placeholder:text-zinc-500 border ${
                      errors.password ? 'border-red-500/80 focus:ring-1 focus:ring-red-500' : 'border-transparent focus:border-zinc-700'
                    }`}
                    {...register('password', {
                      required: 'Password is required',
                      minLength: { value: 8, message: 'Password must be at least 8 characters' },
                    })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200 cursor-pointer"
                  >
                    {showPassword ? <EyeSlash  size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.password && <p className="mt-1.5 ml-2 text-[12px] font-medium text-red-400">{errors.password.message}</p>}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-[50px] rounded-full bg-white text-zinc-950 text-[15px] font-semibold transition-all hover:bg-zinc-200 active:scale-[0.99] flex items-center justify-center cursor-pointer shadow-sm disabled:opacity-50"
              >
                {isSubmitting ? <CircleNotch size={20} weight="bold" className="animate-spin text-zinc-950" /> : 'Continue with Email'}
              </button>
            </form>

            <div className="relative w-full my-6 flex items-center justify-center">
              <div className="w-full border-t border-zinc-800" />
              <span className="relative bg-[#0c0c0e] px-4 text-[11px] uppercase tracking-wider text-zinc-500 font-medium">or</span>
            </div>

            <div className="w-full flex justify-center">
              <GoogleAuthButton />
            </div>
          </motion.div>
        )}

        {/* =============================================================== */}
        {/* STAGE 2: 6-DIGIT OTP VERIFICATION SCREEN                        */}
        {/* =============================================================== */}
        {stage === 'otp' && (
          <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="w-full text-center">
            
            {/* Back Button */}
            <button
              onClick={() => { setStage('form'); setServerError(''); }}
              className="inline-flex items-center space-x-1.5 text-[13px] text-zinc-400 hover:text-white mb-6 cursor-pointer"
            >
              <ArrowLeft size={14} weight="bold" />
              <span>Back to edit details</span>
            </button>

            <div className="h-12 w-12 rounded-2xl bg-blue-950/50 border border-blue-900/60 flex items-center justify-center text-blue-400 mx-auto mb-4 shadow-inner">
              <EnvelopeSimple size={24} weight="duotone" />
            </div>

            <h1 className="text-[28px] font-bold tracking-tight text-white">Check your email</h1>
            <p className="mt-1.5 text-[14px] text-zinc-400 leading-relaxed">
              We sent a 6-digit verification code to <br />
              <span className="text-white font-medium font-mono">{registeredEmail}</span>
            </p>

            {/* Error Banner */}
            <AnimatePresence>
              {serverError && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="w-full my-4 rounded-xl bg-red-950/40 border border-red-900/50 px-4 py-2.5 text-center"
                >
                  <p className="text-[13px] font-medium text-red-400">{serverError}</p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* 6 OTP Input Boxes */}
            <div className="flex items-center justify-center gap-2.5 my-8">
              {otpValues.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => (inputRefs.current[idx] = el)}
                  type="text"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  autoFocus={idx === 0}
                  className="w-12 h-14 rounded-xl bg-[#18181b] border border-zinc-700/80 focus:border-white focus:ring-2 focus:ring-white/20 text-center text-[22px] font-bold text-white outline-none transition-all shadow-inner font-mono"
                />
              ))}
            </div>

            {/* Manual Verify Button */}
            <button
              type="button"
              onClick={() => submitOtpVerification()}
              disabled={isVerifying || otpValues.join('').length !== 6}
              className="w-full h-[50px] rounded-full bg-white text-zinc-950 text-[15px] font-semibold transition-all hover:bg-zinc-200 active:scale-[0.99] flex items-center justify-center cursor-pointer shadow-sm disabled:opacity-50"
            >
              {isVerifying ? <CircleNotch size={20} weight="bold" className="animate-spin text-zinc-950" /> : 'Verify & Continue'}
            </button>

            {/* Resend Code Option */}
            <p className="mt-6 text-[13px] text-zinc-500">
              Didn&apos;t receive code?{' '}
              {resendCooldown > 0 ? (
                <span className="font-mono text-zinc-400">Resend in {resendCooldown}s</span>
              ) : (
                <button
                  type="button"
                  onClick={handleResend}
                  className="font-medium text-blue-400 hover:underline cursor-pointer"
                >
                  Resend Code
                </button>
              )}
            </p>

          </motion.div>
        )}

      </div>
    </div>
  );
}