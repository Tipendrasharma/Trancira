// File: frontend/src/pages/auth/LoginPage.jsx

import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { Loader2, Eye, EyeOff } from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";
import GoogleAuthButton from "../../components/auth/GoogleAuthButton";

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || "/dashboard";

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      email: "",
      password: "",
    },
    mode: "onTouched",
  });

  const onSubmit = async (data) => {
    setServerError("");
    try {
      await login({
        email: data.email.trim().toLowerCase(),
        password: data.password,
      });
      toast.success("Welcome back!");
      navigate(from, { replace: true });
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.response?.data?.errors?.[0]?.msg ||
        "Wrong username/password combination.";
      setServerError(message);
    }
  };

  return (
    <div className="h-screen w-screen bg-[#09090b] text-zinc-100 font-sans selection:bg-white selection:text-zinc-950 flex flex-col lg:flex-row overflow-hidden">
      {/* ========================================================================= */}
      {/* LEFT 50%: RUNWAY FULL-BLEED VIDEO (EDGE-TO-EDGE, NO PADDING)              */}
      {/* ========================================================================= */}
      <div className="hidden lg:block lg:w-1/2 h-full relative overflow-hidden bg-black select-none border-r border-zinc-800/80 shrink-0">
        {/* 1. Original Bright Video (No full-screen dark filter!) */}
        <video
          src="/auth-showcase.mp4"
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover"
        />

        {/* 2. Dark Shade ONLY Behind Text at the Bottom (Runway Exact Match) */}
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
              High-throughput speech decoding, native multilingual
              transcription, and frame-accurate subtitles for creators, media
              houses, and engineering teams.
            </p>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* RIGHT 50%: CENTERED AUTHENTICATION DESK                                   */}
      {/* ========================================================================= */}
      <div className="w-full lg:w-1/2 h-full flex items-center justify-center p-6 sm:p-12 overflow-y-auto bg-[#09090b]">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[380px] mx-auto flex flex-col items-center my-auto"
        >
          {/* Header Block */}
          <div className="text-center w-full mb-8">
            <h1 className="text-[32px] font-bold tracking-[-0.03em] text-white leading-tight">
              Welcome back
            </h1>
            <p className="mt-2 text-[14px] text-zinc-400 font-normal">
              Don’t have an account?{" "}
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
                className="w-full mb-5 rounded-2xl bg-red-950/40 border border-red-900/50 px-4 py-3 text-center"
              >
                <p className="text-[14px] font-medium text-red-400">
                  {serverError}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Form */}
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="w-full space-y-3.5"
            noValidate
          >
            <div>
              <input
                type="email"
                placeholder="name@work.com"
                aria-label="Email address"
                className={`w-full h-12 px-4 rounded-xl text-[14px] outline-none bg-[#14141a] text-zinc-100 placeholder:text-zinc-500 border transition-all ${
                  errors.email
                    ? "border-red-500/80 focus:ring-1 focus:ring-red-500"
                    : "border-zinc-800 hover:border-zinc-700 focus:border-zinc-600"
                }`}
                {...register("email", {
                  required: "Email is required",
                  pattern: {
                    value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                    message: "Enter a valid email address",
                  },
                })}
              />
              {errors.email && (
                <p className="mt-1.5 ml-2 text-[12px] font-medium text-red-400">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Password"
                  aria-label="Password"
                  className={`w-full h-12 pl-4 pr-12 rounded-xl text-[14px] outline-none bg-[#14141a] text-zinc-100 placeholder:text-zinc-500 border transition-all ${
                    errors.password
                      ? "border-red-500/80 focus:ring-1 focus:ring-red-500"
                      : "border-zinc-800 hover:border-zinc-700 focus:border-zinc-600"
                  }`}
                  {...register("password", {
                    required: "Password is required",
                  })}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200 transition-colors focus:outline-none cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1.5 ml-2 text-[12px] font-medium text-red-400">
                  {errors.password.message}
                </p>
              )}
            </div>

            <p className="pt-1 text-[12px] leading-relaxed text-zinc-500 text-left">
              By clicking &ldquo;Log in&rdquo;, you agree to our{" "}
              <Link to="/terms" className="text-zinc-400 hover:underline">
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link
                to="/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-zinc-400 hover:text-white underline underline-offset-2 transition-colors"
              >
                Privacy Policy
              </Link>
            </p>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-12 rounded-full bg-white text-zinc-950 text-[14px] font-semibold transition-all hover:bg-zinc-200 active:scale-[0.99] disabled:opacity-50 flex items-center justify-center cursor-pointer shadow-sm"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin text-zinc-950" />
              ) : (
                "Log in"
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="relative w-full my-6 flex items-center justify-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-zinc-800" />
            </div>
            <span className="relative bg-[#09090b] px-4 text-[11px] uppercase tracking-wider text-zinc-500 font-medium">
              or
            </span>
          </div>

          {/* Google SSO */}
          <div className="w-full flex justify-center">
            <GoogleAuthButton />
          </div>
        </motion.div>
      </div>
    </div>
  );
}
