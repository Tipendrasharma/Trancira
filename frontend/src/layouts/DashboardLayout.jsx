import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { List, X } from '@phosphor-icons/react';
import Sidebar from '../components/layout/Sidebar';

export default function DashboardLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  return (
    <div className="h-screen w-screen flex bg-canvas text-ink font-sans selection:bg-cta selection:text-cta-text overflow-hidden">
      
      {/* Mobile Topbar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-14 bg-surface/90 backdrop-blur-md border-b border-line px-4 flex items-center justify-between z-40">
        <span className="font-semibold text-[15px] tracking-tight text-ink">Audio Intel</span>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="text-ink-muted hover:text-ink p-1"
        >
          {mobileMenuOpen ? <X size={20} weight="bold" /> : <List size={20} weight="bold" />}
        </button>
      </div>

      {/* Permanently Locked Sidebar */}
      <div
        className={`h-screen shrink-0 z-50 ${
          mobileMenuOpen ? 'fixed inset-y-0 left-0 translate-x-0 w-[260px]' : 'max-lg:-translate-x-full max-lg:fixed'
        }`}
      >
        <Sidebar 
          isCollapsed={isSidebarCollapsed}
          onToggleSidebar={() => setIsSidebarCollapsed((prev) => !prev)}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />
      </div>

      {/* Main Content */}
      <main className="flex-1 h-screen overflow-y-auto pt-14 lg:pt-0">
        <Outlet />
      </main>

      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
        />
      )}
    </div>
  );
}