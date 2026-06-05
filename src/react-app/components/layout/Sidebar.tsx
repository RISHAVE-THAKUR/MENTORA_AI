import { NavLink, useNavigate, Link } from "react-router";
import { useAuth } from "@/react-app/lib/auth";
import {
  Compass, FileText, Mic, BookOpen, BarChart3, FileOutput,
  User, Brain, ChevronRight, LogOut,
  LayoutDashboard, Zap, X,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const navItems = [
  { to: "/", icon: LayoutDashboard, label: "Dashboard", description: "Overview" },
  { to: "/copilot", icon: Brain, label: "AI Copilot", description: "Memory advisor" },
  { to: "/career", icon: Compass, label: "Career Guide", description: "Path & roadmaps" },
  { to: "/resume", icon: FileText, label: "Resume Intel", description: "AI analysis" },
  { to: "/interview", icon: Mic, label: "Interview Coach", description: "Voice practice" },
  { to: "/study", icon: BookOpen, label: "Study Assistant", description: "Learn smarter" },
  { to: "/progress", icon: BarChart3, label: "Progress", description: "Track growth" },
  { to: "/resume-builder", icon: FileOutput, label: "Resume Builder", description: "ATS Resumes" },
];

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

// Custom modern tooltip using framer-motion
function Tooltip({ children, text, show }: { children: React.ReactNode; text: string; show: boolean }) {
  return (
    <div className="relative flex items-center group/tooltip">
      {children}
      <AnimatePresence>
        {show && (
          <motion.div
            initial={{ opacity: 0, x: 10, scale: 0.95 }}
            whileHover={{ opacity: 1, x: 14, scale: 1 }}
            animate={{ opacity: 0, x: 14, scale: 1 }}
            exit={{ opacity: 0, x: 10, scale: 0.95 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="absolute left-full ml-3 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap z-[9999] pointer-events-none shadow-xl opacity-0 group-hover/tooltip:opacity-100"
            style={{
              background: "hsl(var(--popover))",
              color: "hsl(var(--popover-foreground))",
              border: "1px solid hsl(var(--border) / 0.5)",
              boxShadow: "0 10px 30px -10px rgba(0,0,0,0.5), 0 0 0 1px hsl(var(--accent) / 0.1)",
            }}
          >
            {text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Sidebar({ collapsed, onToggle, mobileOpen, setMobileOpen }: SidebarProps) {
  const { user, profile, logout } = useAuth();
  const navigate = useNavigate();

  const initials = (profile?.name || user?.name || "?")
    .split(" ")
    .map((w: string) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const avatarColor = profile?.avatarColor || "var(--accent)";

  const handleLogout = () => {
    logout();
    navigate("/auth");
  };

  const isExpanded = !collapsed || mobileOpen;
  const sidebarWidth = isExpanded ? 260 : 72;

  return (
    <>
      <style>{`
        .mn-sidebar-modern {
          background: hsl(var(--sidebar) / 0.6);
          backdrop-filter: blur(40px) saturate(200%);
          -webkit-backdrop-filter: blur(40px) saturate(200%);
          border: 1px solid hsl(var(--sidebar-border) / 0.3);
          box-shadow: 0 20px 60px -10px hsl(0 0% 0% / 0.3), inset 0 0 0 1px hsl(0 0% 100% / 0.05);
        }

        /* Beautiful gradient scrollbar */
        .mn-scroll::-webkit-scrollbar {
          width: 4px;
        }
        .mn-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
        .mn-scroll::-webkit-scrollbar-thumb {
          background: hsl(var(--border));
          border-radius: 4px;
        }
        .mn-scroll:hover::-webkit-scrollbar-thumb {
          background: hsl(var(--muted-foreground) / 0.3);
        }

        .mn-logo-badge {
          background: linear-gradient(135deg, hsl(var(--accent)), hsl(var(--primary)));
          box-shadow: 0 4px 20px hsl(var(--accent) / 0.3), inset 0 2px 0 hsl(0 0% 100% / 0.2);
        }
      `}</style>

      {/* Mobile Overlay with Blur */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
            animate={{ opacity: 1, backdropFilter: "blur(8px)" }}
            exit={{ opacity: 0, backdropFilter: "blur(0px)" }}
            className="fixed inset-0 bg-black/40 z-[60] lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      <motion.aside
        initial={false}
        animate={{ width: sidebarWidth }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className={`mn-sidebar-modern fixed top-3 bottom-3 left-3 flex flex-col z-[70] overflow-hidden rounded-3xl transition-transform duration-500 lg:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-[120%]"}`}
      >
        {/* Header / Logo */}
        <div className="h-20 px-4 flex items-center justify-between shrink-0 relative">
          <Link to="/" className="flex items-center gap-3 w-full group outline-none">
            <motion.div 
              layout
              className="mn-logo-badge w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0"
              whileHover={{ scale: 1.05, rotate: 5 }}
              whileTap={{ scale: 0.95 }}
            >
              <Zap className="w-5 h-5 text-white" fill="white" />
            </motion.div>
            
            <AnimatePresence mode="popLayout">
              {isExpanded && (
                <motion.div 
                  initial={{ opacity: 0, x: -10, filter: "blur(4px)" }}
                  animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, x: -10, filter: "blur(4px)" }}
                  transition={{ duration: 0.2 }}
                  className="min-w-0"
                >
                  <h1 className="font-bold text-[15px] tracking-tight bg-gradient-to-br from-foreground to-foreground/60 bg-clip-text text-transparent leading-tight">
                    MENTORA AI
                  </h1>
                  <p className="text-[10px] font-semibold tracking-widest uppercase text-muted-foreground mt-0.5">
                    Career Copilot
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </Link>

          {/* Mobile Close Button */}
          {mobileOpen && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              onClick={() => setMobileOpen(false)}
              className="lg:hidden flex items-center justify-center w-8 h-8 rounded-full bg-border/40 text-muted-foreground hover:text-foreground hover:bg-border/60 transition-colors shrink-0 ml-2"
            >
              <X size={16} strokeWidth={2.5} />
            </motion.button>
          )}

          {/* Toggle Button (Desktop) */}
          <motion.button
            whileHover={{ scale: 1.1, backgroundColor: "hsl(var(--accent)/0.15)", color: "hsl(var(--accent))" }}
            whileTap={{ scale: 0.9 }}
            onClick={onToggle}
            className="hidden lg:flex absolute right-[-14px] top-1/2 -translate-y-1/2 w-8 h-8 bg-card/80 backdrop-blur-md border border-border/50 rounded-full items-center justify-center text-muted-foreground shadow-lg z-50 hover:border-accent/40"
          >
            <motion.div
              initial={false}
              animate={{ rotate: collapsed ? 0 : 180 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
            >
              <ChevronRight size={15} strokeWidth={2.5} />
            </motion.div>
          </motion.button>
        </div>

        {/* Section Label */}
        <AnimatePresence>
          {isExpanded && (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="px-5 pt-2 pb-2"
            >
              <span className="text-[10px] font-bold tracking-[0.15em] uppercase text-sidebar-foreground/40">
                Main Menu
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Navigation Items */}
        <nav className="flex-1 px-3 space-y-1 overflow-y-auto overflow-x-hidden mn-scroll pb-4">
          {navItems.map((item) => (
            <Tooltip key={item.to} text={item.label} show={collapsed && !mobileOpen}>
              <NavLink
                to={item.to}
                end={item.to === "/"}
                onClick={() => setMobileOpen(false)}
                className="w-full"
              >
                {({ isActive }) => (
                  <motion.div
                    layout
                    whileHover={{ scale: isActive ? 1 : 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors duration-200 overflow-hidden ${
                      isActive 
                        ? "bg-accent/10 border border-accent/20 text-accent-foreground" 
                        : "text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground border border-transparent"
                    }`}
                  >
                    {/* Active Background Glow */}
                    {isActive && (
                      <motion.div 
                        layoutId="activeNavIndicator"
                        className="absolute inset-0 bg-gradient-to-r from-accent/20 to-transparent opacity-50"
                        transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                      />
                    )}
                    
                    {/* Active Left Pill */}
                    {isActive && (
                      <motion.div 
                        layoutId="activeNavPill"
                        className="absolute left-0 top-1/4 bottom-1/4 w-[3px] bg-accent rounded-r-full shadow-[0_0_10px_hsl(var(--accent))]"
                        transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                      />
                    )}

                    <div className="relative z-10 flex items-center justify-center w-6 h-6 shrink-0">
                      <item.icon
                        size={18}
                        strokeWidth={isActive ? 2.5 : 2}
                        className={isActive ? "text-accent drop-shadow-[0_0_8px_hsl(var(--accent)/0.5)]" : ""}
                      />
                    </div>

                    <AnimatePresence mode="popLayout">
                      {isExpanded && (
                        <motion.div
                          initial={{ opacity: 0, x: -10, filter: "blur(2px)" }}
                          animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                          exit={{ opacity: 0, x: -10, filter: "blur(2px)" }}
                          transition={{ duration: 0.2 }}
                          className="min-w-0 flex-1 relative z-10"
                        >
                          <p className={`text-sm font-semibold truncate ${isActive ? "text-accent" : ""}`}>
                            {item.label}
                          </p>
                          <p className={`text-[11px] truncate mt-0.5 ${isActive ? "text-accent/70" : "opacity-40"}`}>
                            {item.description}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                )}
              </NavLink>
            </Tooltip>
          ))}
        </nav>

        {/* Bottom User Area */}
        <div className="p-3 shrink-0">
          <div className="rounded-2xl bg-sidebar-accent/50 border border-border/50 p-2 overflow-hidden relative">
            {user ? (
              <div className={`flex items-center gap-2 ${!isExpanded ? "justify-center flex-col" : ""}`}>
                <NavLink to="/profile" className="flex-1 outline-none">
                  <Tooltip text="Profile" show={collapsed && !mobileOpen}>
                    <motion.div 
                      whileHover={{ scale: 1.02, backgroundColor: "hsl(var(--sidebar-accent))" }}
                      whileTap={{ scale: 0.98 }}
                      className="flex items-center gap-3 p-2 rounded-xl transition-colors cursor-pointer"
                    >
                      <div
                        className="w-8 h-8 rounded-[10px] flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-inner"
                        style={{ background: avatarColor }}
                      >
                        {initials}
                      </div>
                      
                      <AnimatePresence mode="popLayout">
                        {isExpanded && (
                          <motion.div
                            initial={{ opacity: 0, width: 0 }}
                            animate={{ opacity: 1, width: "auto" }}
                            exit={{ opacity: 0, width: 0 }}
                            className="min-w-0 flex-1"
                          >
                            <p className="text-sm font-bold text-sidebar-accent-foreground truncate">
                              {profile?.name || user.name}
                            </p>
                            <p className="text-[11px] text-muted-foreground truncate">
                              {user.email}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  </Tooltip>
                </NavLink>

                <Tooltip text="Sign out" show={collapsed && !mobileOpen}>
                  <motion.button
                    whileHover={{ scale: 1.05, backgroundColor: "hsl(var(--destructive)/0.1)", color: "hsl(var(--destructive))" }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleLogout}
                    className={`shrink-0 flex items-center justify-center rounded-xl text-muted-foreground transition-colors ${
                      isExpanded ? "w-10 h-10" : "w-8 h-8 mt-1"
                    }`}
                  >
                    <LogOut size={isExpanded ? 16 : 14} strokeWidth={2} />
                  </motion.button>
                </Tooltip>
              </div>
            ) : (
              <NavLink to="/auth" className="w-full block outline-none">
                <Tooltip text="Sign In" show={collapsed && !mobileOpen}>
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="flex items-center justify-center gap-3 p-3 rounded-xl bg-accent text-accent-foreground shadow-lg shadow-accent/20 cursor-pointer"
                  >
                    <User size={18} strokeWidth={2.5} />
                    <AnimatePresence mode="popLayout">
                      {isExpanded && (
                        <motion.span
                          initial={{ opacity: 0, width: 0 }}
                          animate={{ opacity: 1, width: "auto" }}
                          exit={{ opacity: 0, width: 0 }}
                          className="text-sm font-bold whitespace-nowrap"
                        >
                          Sign In
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.div>
                </Tooltip>
              </NavLink>
            )}
          </div>
        </div>
      </motion.aside>
    </>
  );
}
