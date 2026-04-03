import { Outlet, Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import ParticleBackground from "./ParticleBackground";
import Footer from "./Footer";

export default function Layout() {
  const location = useLocation();

  const navLinks = [
    { name: "Overview", path: "/" },
    { name: "Register Model", path: "/upload" },
    { name: "Live Audit", path: "/red-team" },
    { name: "Reports", path: "/reports" },
  ];

  return (
    <div className="relative min-h-screen text-[var(--text-primary)] font-sans overflow-hidden bg-[var(--bg-primary)]">
      <ParticleBackground />

      {/* Floating Top Navigation */}
      <header className="fixed top-0 left-0 right-0 z-50 px-8 py-6 flex items-center justify-between pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-12">
          {/* Logo / Brand */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-8 h-8 bg-black flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
              <div className="w-3 h-3 border border-white" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold tracking-[0.2em] text-sm uppercase leading-none">Aegis</span>
              <span className="text-[0.55rem] tracking-[0.3em] text-[var(--text-muted)] uppercase mt-1">Sentinel</span>
            </div>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.name}
                  to={link.path}
                  className={`label-text relative py-2 transition-colors ${
                    isActive ? "text-[var(--text-primary)]" : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {link.name}
                  {isActive && (
                    <motion.div
                      layoutId="nav-underline"
                      className="absolute bottom-0 left-0 right-0 h-[1px] bg-black"
                      initial={false}
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Status / CTA */}
        <div className="pointer-events-auto flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
            <span className="text-[0.65rem] tracking-widest text-[var(--text-muted)] uppercase">System Online</span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 pt-32 pb-24 px-8 md:px-16 lg:px-32 mix-blend-multiply min-h-[calc(100vh-80px)]">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer />
    </div>
  );
}
