import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { DbStatusBanner } from './DbStatusBanner';
import { AiChatbotWidget } from './ai/AiChatbotWidget';
import { pageVariants } from '../utils/motion';

const routeTitles = {
  '/dashboard': 'Executive Dashboard',
  '/vehicles': 'Vehicle Registry',
  '/violations': 'Violations & Enforcement',
  '/challans': 'Challans & Revenue',
  '/reports': 'Analytics & Reports',
  '/officers': 'Officers Management',
  '/fines': 'Fines Schedule',
  '/audit': 'System Audit Trail',
  '/ai-insights': 'AI & Statistical Insights',
};

export function Layout() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const location = useLocation();

  let title = routeTitles[location.pathname];
  if (!title) {
    if (location.pathname.startsWith('/vehicles/')) {
      title = 'Vehicle Record Detail';
    } else if (location.pathname.startsWith('/challans/')) {
      title = 'Official Challan Receipt';
    } else {
      title = 'Traffic Console';
    }
  }

  return (
    <div className="flex min-h-screen bg-surface text-content transition-colors">
      {/* Skip to Content for Screen Readers & Keyboard navigation */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Sidebar (Desktop & Mobile Drawer) */}
      <Sidebar mobileOpen={mobileSidebarOpen} onCloseMobile={() => setMobileSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Persistent DB Unavailable Banner */}
        <DbStatusBanner />

        {/* Topbar */}
        <Topbar title={title} onOpenMobile={() => setMobileSidebarOpen(true)} />

        {/* Main Content Area with Page Transition */}
        <main
          id="main-content"
          className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto outline-none min-w-0"
          tabIndex={-1}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="w-full min-w-0"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Global Floating AI Copilot Chatbot */}
      <AiChatbotWidget />
    </div>
  );
}
