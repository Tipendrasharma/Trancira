import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { Loader2, Eye, EyeOff } from 'lucide-react';

import { useAuth } from '../../contexts/AuthContext';
import GoogleAuthButton from '../../components/auth/GoogleAuthButton';


export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/dashboard';

  const {register, handleSubmit, formState: { errors, isSubmitting },} = useForm({
    defaultValues: {
      email: '',
      password: '',
    },
    mode: 'onTouched',
  });

  const onSubmit = async (data) => {
    setServerError('');
    try {
      await login({
        email: data.email.trim().toLowerCase(),
        password: data.password,
      });
      toast.success('Welcome back!');
      navigate(from, { replace: true });
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.response?.data?.errors?.[0]?.msg ||
        'Wrong username/password combination.';
      setServerError(message);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#0c0c0e] px-6 py-12 selection:bg-white selection:text-zinc-950 font-sans">
      <div className="w-full max-w-[420px] mx-auto flex flex-col items-center">
        
        {/* Header Block */}
        <div className="text-center w-full mb-8">
          <h1 className="text-[32px] font-bold tracking-[-0.03em] text-white leading-tight">
            Welcome back
          </h1>
          <p className="mt-2 text-[15px] text-zinc-400 font-normal">
            Don’t have an account?{' '}
            <Link
              to="/register"
              className="font-medium text-blue-500 hover:text-blue-400 transition-colors"
            >
              Sign up for free
            </Link>
          </p>
        </div>

        {/* Soft Error Banner */}
        <AnimatePresence>
          {serverError && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="w-full mb-5 rounded-2xl bg-red-950/40 border border-red-900/50 px-4 py-3 text-center"
            >
              <p className="text-[14px] font-medium text-red-400">
                {serverError}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="w-full space-y-3.5" noValidate>
          
          {/* Email */}
          <div>
            <input
              type="email"
              placeholder="name@work.com"
              aria-label="Email address"
              aria-invalid={!!errors.email}
              className={`w-full h-[52px] px-4 rounded-xl text-[15px] transition-all outline-none bg-[#18181b] text-zinc-100 placeholder:text-zinc-500 border ${
                errors.email
                  ? 'border-red-500/80 focus:ring-1 focus:ring-red-500'
                  : 'border-transparent focus:border-zinc-700 focus:bg-[#141416]'
              }`}
              {...register('email', {
                required: 'Email is required',
                pattern: {
                  value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                  message: 'Enter a valid email address',
                },
              })}
            />
            {errors.email && (
              <p className="mt-1.5 ml-2 text-[12px] font-medium text-red-400">
                {errors.email.message}
              </p>
            )}
          </div>

          {/* Password with Show/Hide Toggle */}
          <div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Password"
                aria-label="Password"
                aria-invalid={!!errors.password}
                className={`w-full h-[52px] pl-4 pr-12 rounded-xl text-[15px] transition-all outline-none bg-[#18181b] text-zinc-100 placeholder:text-zinc-500 border ${
                  errors.password
                    ? 'border-red-500/80 focus:ring-1 focus:ring-red-500'
                    : 'border-transparent focus:border-zinc-700 focus:bg-[#141416]'
                }`}
                {...register('password', {
                  required: 'Password is required',
                })}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200 transition-colors focus:outline-none"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1.5 ml-2 text-[12px] font-medium text-red-400">
                {errors.password.message}
              </p>
            )}
          </div>

          {/* Legal microcopy */}
          <p className="pt-2 pb-1 text-[12px] leading-relaxed text-zinc-500 text-left">
            By clicking &ldquo;Log in&rdquo;, you agree to our{' '}
            <Link to="/terms" className="text-zinc-400 hover:underline">
              Terms of Service
            </Link>{' '}
            and{' '}
            <Link to="/privacy" className="text-zinc-400 hover:underline">
              Privacy Policy
            </Link>.
          </p>

          {/* Primary Action Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-[50px] rounded-full bg-white text-zinc-950 text-[15px] font-semibold transition-all hover:bg-zinc-200 active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center cursor-pointer shadow-sm"
          >
            {isSubmitting ? (
              <Loader2 className="h-5 w-5 animate-spin text-zinc-950" />
            ) : (
              'Log in'
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="relative w-full my-6 flex items-center justify-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-zinc-800" />
          </div>
          <span className="relative bg-[#0c0c0e] px-4 text-[11px] uppercase tracking-wider text-zinc-500 font-medium">
            or
          </span>
        </div>

        {/* Social SSO Buttons */}
        {/* Social / OAuth Buttons */}
<div className="w-full space-y-3">
  
  {/* 1. Official Google Button (Bina kisi outer dummy button ke) */}
  <div className="w-full flex justify-center">
    <GoogleAuthButton/>
   
    
  </div>



      </div>
      </div>
    </div>  
  );
}