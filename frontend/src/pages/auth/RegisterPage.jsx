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
  EnvelopeSimple, 
  ArrowLeft 
} from '@phosphor-icons/react';

import { authService } from '../../services/auth/auth.service';
import { useAuth } from '../../contexts/AuthContext';
import GoogleAuthButton from '../../components/auth/GoogleAuthButton';

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');
  
  const [stage, setStage] = useState('form');
  const [registeredEmail, setRegisteredEmail] = useState('');
  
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

  useEffect(() => {
    let timer;
    if (stage === 'otp' && resendCooldown > 0) {
      timer = setInterval(() => setResendCooldown((prev) => prev - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [stage, resendCooldown]);

  const onRegisterSubmit = async (data) => {
    setServerError('');
    try {
      const payload = {
        fullName: data.fullName.trim(),
        email: data.email.trim().toLowerCase(),
        password: data.password,
      };

      const res = await authService.register(payload);
      
      setRegisteredEmail(payload.email);
      setStage('otp');
      toast.success(res.message || 'Verification code sent to your email!');
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed. Please check your details.';
      setServerError(msg);
      toast.error(msg);
    }
  };

  const handleOtpChange = (index, value) => {
    if (isNaN(value)) return;

    const newOtp = [...otpValues];
    newOtp[index] = value.slice(-1);
    setOtpValues(newOtp);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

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
    <div className="h-screen w-screen bg-[#09090b] text-zinc-100 font-sans selection:bg-white selection:text-zinc-950 flex flex-col lg:flex-row overflow-hidden">
      
      {/* ========================================================================= */}
      {/* LEFT 50%: RUNWAY FULL-BLEED VIDEO (EDGE-TO-EDGE, NO PADDING)              */}
      {/* ========================================================================= */}
      <div className="hidden lg:block lg:w-1/2 h-full relative overflow-hidden bg-black select-none border-r border-zinc-800/80 shrink-0">
        
        {/* Original Bright Video */}
        <video
          src="/auth-showcase.mp4"
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover"
        />

        {/* Dark Shade ONLY Behind Text at the Bottom */}
        <div className="absolute inset-x-0 bottom-0 pt-32 pb-12 px-12 bg-gradient-to-t from-black/95 via-black/60 to-transparent flex flex-col justify-end text-left">
          <div className="space-y-3 max-w-lg">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[11px] font-mono text-zinc-200">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-400 animate-pulse" />
              <span>Trancira Neural Engine</span>
            </div>

            <h2 className="text-[32px] sm:text-[38px] font-bold tracking-[-0.035em] text-white leading-[1.08]">
              Transform spoken media into structured intelligence.
            </h2>

            <p className="text-[14px] text-zinc-400 leading-relaxed">
              Start free with automated language detection, high-speed subtitle syncing, and broadcast exports.
            </p>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* RIGHT 50%: AUTHENTICATION / OTP DESK                                      */}
      {/* ========================================================================= */}
      <div className="w-full lg:w-1/2 h-full flex items-center justify-center p-6 sm:p-12 overflow-y-auto bg-[#09090b]">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[380px] mx-auto flex flex-col items-center my-auto"
        >
          {/* STAGE 1: FORM */}
          {stage === 'form' && (
            <div className="w-full">
              <div className="text-center w-full mb-8">
                <h1 className="text-[32px] font-bold tracking-[-0.03em] text-white leading-tight">
                  Create an account
                </h1>
                <p className="mt-2 text-[14px] text-zinc-400 font-normal">
                  Already have an account?{' '}
                  <Link to="/login" className="font-medium text-blue-500 hover:text-blue-400 transition-colors">
                    Log in
                  </Link>
                </p>
              </div>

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
                <div>
                  <input
                    type="text"
                    placeholder="Full name"
                    className={`w-full h-12 px-4 rounded-xl text-[14px] outline-none bg-[#14141a] text-zinc-100 placeholder:text-zinc-500 border transition-all ${
                      errors.fullName ? 'border-red-500/80 focus:ring-1 focus:ring-red-500' : 'border-zinc-800 hover:border-zinc-700 focus:border-zinc-600'
                    }`}
                    {...register('fullName', {
                      required: 'Full name is required',
                      minLength: { value: 3, message: 'Minimum 3 characters required' },
                    })}
                  />
                  {errors.fullName && <p className="mt-1.5 ml-2 text-[12px] font-medium text-red-400">{errors.fullName.message}</p>}
                </div>

                <div>
                  <input
                    type="email"
                    placeholder="name@work.com"
                    className={`w-full h-12 px-4 rounded-xl text-[14px] outline-none bg-[#14141a] text-zinc-100 placeholder:text-zinc-500 border transition-all ${
                      errors.email ? 'border-red-500/80 focus:ring-1 focus:ring-red-500' : 'border-zinc-800 hover:border-zinc-700 focus:border-zinc-600'
                    }`}
                    {...register('email', {
                      required: 'Email is required',
                      pattern: { value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i, message: 'Enter a valid email' },
                    })}
                  />
                  {errors.email && <p className="mt-1.5 ml-2 text-[12px] font-medium text-red-400">{errors.email.message}</p>}
                </div>

                <div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Password (minimum 8 characters)"
                      className={`w-full h-12 pl-4 pr-12 rounded-xl text-[14px] outline-none bg-[#14141a] text-zinc-100 placeholder:text-zinc-500 border transition-all ${
                        errors.password ? 'border-red-500/80 focus:ring-1 focus:ring-red-500' : 'border-zinc-800 hover:border-zinc-700 focus:border-zinc-600'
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
                      {showPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {errors.password && <p className="mt-1.5 ml-2 text-[12px] font-medium text-red-400">{errors.password.message}</p>}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-12 rounded-full bg-white text-zinc-950 text-[14px] font-semibold transition-all hover:bg-zinc-200 active:scale-[0.99] flex items-center justify-center cursor-pointer shadow-sm disabled:opacity-50"
                >
                  {isSubmitting ? <CircleNotch size={18} weight="bold" className="animate-spin text-zinc-950" /> : 'Continue with Email'}
                </button>
              </form>

              <div className="relative w-full my-6 flex items-center justify-center">
                <div className="w-full border-t border-zinc-800" />
                <span className="relative bg-[#09090b] px-4 text-[11px] uppercase tracking-wider text-zinc-500 font-medium">or</span>
              </div>

              <div className="w-full flex justify-center">
                <GoogleAuthButton />
              </div>
            </div>
          )}

          {/* STAGE 2: 6-DIGIT OTP VERIFICATION */}
          {stage === 'otp' && (
            <div className="w-full text-center">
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
                We sent a 6-digit code to <br />
                <span className="text-white font-medium font-mono">{registeredEmail}</span>
              </p>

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
                    className="w-11 h-13 rounded-xl bg-[#14141a] border border-zinc-700/80 focus:border-white focus:ring-1 focus:ring-white/20 text-center text-[20px] font-bold text-white outline-none transition-all font-mono"
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => submitOtpVerification()}
                disabled={isVerifying || otpValues.join('').length !== 6}
                className="w-full h-12 rounded-full bg-white text-zinc-950 text-[14px] font-semibold transition-all hover:bg-zinc-200 active:scale-[0.99] flex items-center justify-center cursor-pointer shadow-sm disabled:opacity-50"
              >
                {isVerifying ? <CircleNotch size={18} weight="bold" className="animate-spin text-zinc-950" /> : 'Verify & Continue'}
              </button>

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
            </div>
          )}

        </motion.div>
      </div>

    </div>
  );
}