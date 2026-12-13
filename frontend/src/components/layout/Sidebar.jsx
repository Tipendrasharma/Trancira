import { useState, useEffect, useRef } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  NotePencil,
  CaretRight,
  ClockCounterClockwise,
  Sparkle,
  SignOut,
  Moon,
  Sun,
  FileAudio,
  SquaresFour,
  DotsThreeVertical,
  SidebarSimple,
  User,
  CreditCard,
  ChatCircleText,
} from "@phosphor-icons/react";

import { useAuth } from "../../contexts/AuthContext";
import { useTheme } from "../../contexts/ThemeContext";
import { transcriptService } from "../../services/transcript/transcript.service";
import AccountDetailsModal from "../profile/AccountDetailsModal";
import BrandLogo from "../ui/BrandLogo";

export default function Sidebar({
  onCloseMobile,
  onToggleSidebar,
  isCollapsed,
}) {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [recentsOpen, setRecentsOpen] = useState(true);
  const [recentTranscripts, setRecentTranscripts] = useState([]);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const popoverRef = useRef(null);

  useEffect(() => {
    const fetchRecents = async () => {
      try {
        const data = await transcriptService.getTranscriptHistory();
        const list = Array.isArray(data)
          ? data
          : data.transcripts || data.data || [];
        setRecentTranscripts(list.slice(0, 5));
      } catch {
        setRecentTranscripts([]);
      }
    };
    fetchRecents();
  }, []);

  useEffect(() => {
    function handleClickOutside(event) {
      if (popoverRef.current && !popoverRef.current.contains(event.target)) {
        setProfileMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    setProfileMenuOpen(false);
    await logout();
    navigate("/login");
  };

  return (
    <>
      <motion.aside
        initial={false}
        animate={{ width: isCollapsed ? 68 : 260 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="h-full bg-surface text-ink-muted border-r border-line flex flex-col justify-between select-none relative font-sans overflow-hidden z-40 transition-colors duration-200"
      >
        {/* TOP SECTION */}
        <div className="p-3 space-y-3 w-full">
          {/* Header Section */}
          <div className="flex items-center justify-center h-8">
            {isCollapsed ? (
              /* COLLAPSED STATE: Logo by default, Hover karne par Expand Slider Icon */
              <button
                type="button"
                onClick={onToggleSidebar}
                className="relative w-9 h-9 rounded-xl flex items-center justify-center hover:bg-elevated transition-colors cursor-pointer group"
                title="Expand sidebar"
              >
                {/* Default State: Brand Logo */}
                <div className="group-hover:opacity-0 group-hover:scale-75 transition-all duration-200 flex items-center justify-center">
                  <BrandLogo className="h-6 w-6" />
                </div>

                {/* Hover State: Sidebar Toggle Icon */}
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 group-hover:scale-100 scale-75 transition-all duration-200 text-ink">
                  <SidebarSimple size={19} weight="regular" />
                </div>
              </button>
            ) : (
              /* EXPANDED STATE: Sirf "Trancira" text + Collapse Button */
              <div className="flex items-center justify-between px-1.5 w-full">
                <Link
                  to="/"
                  className="flex items-center overflow-hidden group cursor-pointer"
                  title="Go to Home"
                >
                  <span className="font-bold text-[23px] text-ink tracking-tight truncate group">
                    Trancira
                  </span>
                </Link>

                {/* Collapse Toggle Button */}
                <button
                  type="button"
                  onClick={onToggleSidebar}
                  className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-elevated transition-colors cursor-pointer shrink-0"
                  title="Collapse sidebar"
                >
                  <SidebarSimple size={19} weight="regular" />
                </button>
              </div>
            )}
          </div>

          <button
            onClick={() => {
              navigate("/dashboard");
              if (onCloseMobile) onCloseMobile();
            }}
            title="New Transcript"
            className={`h-10 rounded-xl bg-elevated hover:bg-elevated/80 border border-line text-ink transition-all flex items-center cursor-pointer group shadow-sm ${
              isCollapsed
                ? "w-10 mx-auto justify-center"
                : "w-full px-3.5 justify-between"
            }`}
          >
            <div className="flex items-center space-x-2.5 overflow-hidden">
              <Plus
                size={16}
                weight="bold"
                className="text-ink-muted group-hover:text-ink transition-colors shrink-0"
              />
              {!isCollapsed && (
                <span className="text-[13px] font-medium whitespace-nowrap truncate">
                  New Transcript
                </span>
              )}
            </div>
            {!isCollapsed && (
              <NotePencil
                size={17}
                weight="regular"
                className="text-ink-muted group-hover:text-ink transition-colors shrink-0"
              />
            )}
          </button>
        </div>

        {/* MIDDLE LINKS */}
        <div className="flex-1 overflow-y-auto w-full py-2 space-y-1.5 px-3 scrollbar-none">
          {[
            {
              to: "/dashboard/overview",
              label: "Dashboard",
              icon: SquaresFour,
              end: true,
            },
            {
              to: "/dashboard/history",
              label: "Full History",
              icon: ClockCounterClockwise,
            },
            {
              to: "/dashboard/pricing",
              label: "Plans & Pricing",
              icon: CreditCard,
            },
            {
              to: "/dashboard/contact",
              label: "Contact",
              icon: ChatCircleText,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onCloseMobile}
                title={isCollapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `flex items-center rounded-xl transition-colors ${
                    isCollapsed
                      ? "w-10 h-10 mx-auto justify-center px-0"
                      : "space-x-2.5 px-3 py-2 text-[13px]"
                  } ${
                    isActive
                      ? "bg-elevated text-ink font-semibold shadow-sm"
                      : "text-ink-muted hover:text-ink hover:bg-elevated/60"
                  }`
                }
              >
                <Icon size={19} weight="duotone" className="shrink-0" />
                {!isCollapsed && (
                  <span className="whitespace-nowrap truncate">
                    {item.label}
                  </span>
                )}
              </NavLink>
            );
          })}

          {!isCollapsed && (
            <div className="pt-3 overflow-hidden">
              <button
                onClick={() => setRecentsOpen(!recentsOpen)}
                className="w-full flex items-center justify-between px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted hover:text-ink transition-colors cursor-pointer group"
              >
                <span>Recent Transcripts</span>
                <motion.div
                  animate={{ rotate: recentsOpen ? 90 : 0 }}
                  transition={{ duration: 0.15 }}
                >
                  <CaretRight size={12} weight="bold" />
                </motion.div>
              </button>

              <AnimatePresence initial={false}>
                {recentsOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden space-y-0.5 mt-1"
                  >
                    {recentTranscripts.length === 0 ? (
                      <p className="px-3 py-2 text-[12px] text-ink-muted/70 italic truncate">
                        No recents yet
                      </p>
                    ) : (
                      recentTranscripts.map((item) => (
                        <button
                          key={item._id}
                          onClick={() => {
                            navigate(`/dashboard/transcript/${item._id}`);
                            if (onCloseMobile) onCloseMobile();
                          }}
                          className="w-full flex items-center space-x-2.5 px-3 py-1.5 rounded-lg text-[12px] text-ink-muted hover:text-ink hover:bg-elevated/70 transition-colors text-left truncate cursor-pointer group"
                        >
                          <FileAudio
                            size={14}
                            weight="regular"
                            className="text-ink-muted group-hover:text-blue-500 shrink-0"
                          />
                          <span className="truncate">
                            {item.originalFileName}
                          </span>
                        </button>
                      ))
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* BOTTOM SECTION: Profile Card & Popover */}
        <div
          className="p-3 border-t border-line relative w-full"
          ref={popoverRef}
        >
          <AnimatePresence>
            {profileMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                className={`absolute bottom-16 bg-surface border border-line rounded-2xl p-1.5 shadow-2xl z-50 space-y-1 backdrop-blur-xl ${
                  isCollapsed ? "left-16 w-56" : "left-3 right-3"
                }`}
              >
                <div className="px-3 py-2 border-b border-line">
                  <p className="text-[13px] font-semibold text-ink truncate">
                    {user?.fullName || "My Account"}
                  </p>
                  <p className="text-[11px] text-ink-muted truncate">
                    {user?.email}
                  </p>
                </div>

                <button
                  onClick={() => {
                    setProfileMenuOpen(false);
                    setAccountModalOpen(true);
                  }}
                  className="w-full flex items-center space-x-2.5 px-3 py-2 rounded-xl text-[13px] text-ink-muted hover:text-ink hover:bg-elevated transition-colors cursor-pointer"
                >
                  <User size={16} weight="regular" />
                  <span>Account Details</span>
                </button>

                <button
                  onClick={() => {
                    setProfileMenuOpen(false);
                    navigate("/dashboard/pricing");
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-[13px] text-ink-muted hover:text-ink hover:bg-elevated transition-colors cursor-pointer"
                >
                  <div className="flex items-center space-x-2.5">
                    <Sparkle size={16} weight="regular" />
                    <span>Upgrade plan</span>
                  </div>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-elevated text-ink-muted border border-line">
                    PRO
                  </span>
                </button>

                {/* THEME TOGGLE BUTTON */}
                <button
                  onClick={toggleTheme}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-[13px] text-ink-muted hover:text-ink hover:bg-elevated transition-colors cursor-pointer"
                >
                  <div className="flex items-center space-x-2.5">
                    {isDark ? (
                      <Sun size={16} weight="regular" />
                    ) : (
                      <Moon size={16} weight="regular" />
                    )}
                    <span>{isDark ? "Light mode" : "Dark mode"}</span>
                  </div>
                  <span className="text-[10px] font-mono text-ink-muted">
                    {isDark ? "Dark" : "Light"}
                  </span>
                </button>

                <div className="border-t border-line my-1" />

                <button
                  onClick={handleLogout}
                  className="w-full flex items-center space-x-2.5 px-3 py-2 rounded-xl text-[13px] text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                >
                  <SignOut size={16} weight="bold" />
                  <span>Log out</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {!isCollapsed && (
            <div className="px-3 pb-2 pt-1 select-none">
              <div className="flex items-center justify-between text-[11px] font-mono mb-1.5">
                <span className="text-ink-muted">Available Quota</span>
                <span className="text-ink font-semibold">
                  {user?.credits?.remainingMinutes ?? 0}m left
                </span>
              </div>
              {/* Live Progress Bar */}
              <div className="w-full h-1.5 bg-elevated rounded-full overflow-hidden border border-line">
                <div
                  className={`h-full transition-all duration-300 ${
                    (user?.credits?.remainingMinutes || 0) < 10
                      ? "bg-amber-500"
                      : "bg-emerald-500"
                  }`}
                  style={{
                    width: `${Math.min(100, ((user?.credits?.remainingMinutes || 0) / (user?.credits?.totalMinutes || 600)) * 100)}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Profile Card Trigger */}
          <button
            type="button"
            onClick={() => setProfileMenuOpen(!profileMenuOpen)}
            className={`rounded-xl transition-all flex items-center cursor-pointer ${
              isCollapsed
                ? "w-10 h-10 mx-auto justify-center"
                : "w-full p-2 justify-between"
            } ${profileMenuOpen ? "bg-elevated" : "hover:bg-elevated/60"}`}
          >
            <div className="h-8 w-8 rounded-full bg-cta text-cta-text flex items-center justify-center text-[12px] font-bold uppercase shrink-0">
              {user?.fullName?.charAt(0) || user?.email?.charAt(0) || "U"}
            </div>

            {!isCollapsed && (
              <>
                <div className="text-left overflow-hidden ml-2.5 flex-1">
                  <p className="text-[13px] font-medium text-ink truncate leading-tight">
                    {user?.fullName || "User Account"}
                  </p>
                  <p className="text-[10px] font-mono mt-0.5 uppercase tracking-wider font-semibold">
                    {user?.subscription?.plan === "pro_monthly" && (
                      <span className="text-blue-500">PRO MONTHLY 💎</span>
                    )}
                    {user?.subscription?.plan === "pro_yearly" && (
                      <span className="text-emerald-500">PRO ANNUAL 🚀</span>
                    )}
                    {user?.subscription?.plan === "payg" && (
                      <span className="text-amber-500">PAY AS YOU GO ⚡</span>
                    )}
                    {(!user?.subscription?.plan ||
                      user?.subscription?.plan === "free") && (
                      <span className="text-ink-muted">FREE TIER 🆓</span>
                    )}
                  </p>
                </div>
                <DotsThreeVertical
                  size={16}
                  weight="bold"
                  className="text-ink-muted hover:text-ink shrink-0 ml-1"
                />
              </>
            )}
          </button>
        </div>
      </motion.aside>

      <AccountDetailsModal
        isOpen={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
      />
    </>
  );
}