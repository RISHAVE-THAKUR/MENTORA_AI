import { useState, ReactNode, useRef, useEffect } from "react";
import { useNavigate, NavLink, useLocation, Link } from "react-router";
import Sidebar from "./Sidebar";
import { useAuth } from "@/react-app/lib/auth";
import { useTheme } from "@/react-app/lib/theme";
import {
  Bell, Search, ChevronRight, LogIn, X, Menu,
  Mic, BarChart3, FileText, BookOpen, Brain, Compass, FileOutput,
  Command, Sun, Moon,
} from "lucide-react";

interface MainLayoutProps {
  children: ReactNode;
}

const pageTitles: Record<string, { label: string; parent?: string }> = {
  "/": { label: "Dashboard" },
  "/copilot": { label: "AI Copilot", parent: "Dashboard" },
  "/career": { label: "Career Guide", parent: "Dashboard" },
  "/resume": { label: "Resume Intel", parent: "Dashboard" },
  "/interview": { label: "Interview Coach", parent: "Dashboard" },
  "/study": { label: "Study Assistant", parent: "Dashboard" },
  "/progress": { label: "Progress", parent: "Dashboard" },
  "/resume-builder": { label: "Resume Builder", parent: "Dashboard" },
  "/profile": { label: "Profile", parent: "Dashboard" },
};

const searchItems = [
  { to: "/copilot", icon: Brain, label: "AI Copilot", description: "Chat with your career advisor", tag: "AI" },
  { to: "/career", icon: Compass, label: "Career Guide", description: "Explore paths & roadmaps", tag: "Guide" },
  { to: "/resume", icon: FileText, label: "Resume Intel", description: "Analyze your resume with AI", tag: "AI" },
  { to: "/interview", icon: Mic, label: "Interview Coach", description: "Practice voice interviews", tag: "Practice" },
  { to: "/study", icon: BookOpen, label: "Study Assistant", description: "Smart learning sessions", tag: "Learn" },
  { to: "/progress", icon: BarChart3, label: "Progress", description: "View your growth metrics", tag: "Stats" },
  { to: "/resume-builder", icon: FileOutput, label: "Resume Builder", description: "Create professional ATS resumes", tag: "Create" },
];

const mockNotifications = [
  {
    id: 1,
    title: "Interview session complete",
    body: "You scored 8.2/10 in your last mock interview. Great improvement!",
    time: "2m ago",
    unread: true,
    color: "hsl(245 85% 68%)",
  },
  {
    id: 2,
    title: "Resume analysis ready",
    body: "Your resume scored 74/100. 3 suggestions available.",
    time: "1h ago",
    unread: true,
    color: "hsl(345 85% 65%)",
  },
  {
    id: 3,
    title: "Weekly progress report",
    body: "You've completed 5 sessions this week. Career readiness: 72%",
    time: "Yesterday",
    unread: false,
    color: "hsl(42 95% 62%)",
  },
];

export default function MainLayout({ children }: MainLayoutProps) {
  const [collapsed, setCollapsed] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, profile } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState(mockNotifications);

  const searchRef = useRef<HTMLInputElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const page = pageTitles[location.pathname] || { label: "Page" };

  const initials = (profile?.name || user?.name || "?")
    .split(" ")
    .map((w: string) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const avatarColor = profile?.avatarColor || "#7c3aed";
  const unreadCount = notifications.filter((n) => n.unread).length;

  // Keyboard shortcut for search
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === "Escape") {
        setSearchOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchRef.current?.focus(), 50);
    } else {
      setSearchQuery("");
    }
  }, [searchOpen]);

  // Close notif panel on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    if (notifOpen) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [notifOpen]);

  const filteredItems = searchQuery.trim()
    ? searchItems.filter(
        (item) =>
          item.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.description.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : searchItems;

  const markAllRead = () => setNotifications((n) => n.map((x) => ({ ...x, unread: false })));

  return (
    <>
      <style>{`
        .pf-topbar {
          background: hsl(var(--background) / 0.92);
          backdrop-filter: blur(20px) saturate(180%);
          -webkit-backdrop-filter: blur(20px) saturate(180%);
          border-bottom: 1px solid hsl(var(--border));
        }

        .pf-search-trigger {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 6px 12px;
          border-radius: 10px;
          background: hsl(var(--muted));
          border: 1px solid hsl(var(--border));
          color: hsl(var(--muted-foreground));
          font-size: 13px;
          cursor: pointer;
          transition: all 0.2s ease;
          min-width: 180px;
        }
        .pf-search-trigger:hover {
          border-color: hsl(var(--accent) / 0.3);
          background: hsl(var(--muted));
          color: hsl(var(--foreground));
        }
        .pf-search-trigger:hover .pf-kbd {
          border-color: hsl(var(--accent) / 0.3);
          color: hsl(var(--accent));
        }

        .pf-kbd {
          display: inline-flex;
          align-items: center;
          gap: 2px;
          padding: 1px 6px;
          border-radius: 5px;
          font-size: 11px;
          font-weight: 600;
          background: hsl(var(--card));
          border: 1px solid hsl(var(--border));
          color: hsl(var(--muted-foreground));
          transition: all 0.18s ease;
          margin-left: auto;
          flex-shrink: 0;
        }

        .pf-icon-btn {
          width: 34px;
          height: 34px;
          border-radius: 9px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: transparent;
          border: 1px solid transparent;
          color: hsl(var(--muted-foreground));
          transition: all 0.2s ease;
          cursor: pointer;
          position: relative;
        }
        .pf-icon-btn:hover {
          background: hsl(var(--muted));
          border-color: hsl(var(--border));
          color: hsl(var(--foreground));
        }
        .pf-icon-btn.active {
          background: hsl(var(--accent) / 0.08);
          border-color: hsl(var(--accent) / 0.22);
          color: hsl(var(--accent));
        }

        /* Search modal */
        .pf-search-overlay {
          position: fixed;
          inset: 0;
          background: hsl(0 0% 0% / 0.75);
          backdrop-filter: blur(6px);
          -webkit-backdrop-filter: blur(6px);
          z-index: 200;
          display: flex;
          align-items: flex-start;
          justify-content: center;
          padding-top: 12vh;
          animation: fadeInScale 0.2s ease both;
        }

        .pf-search-modal {
          width: 100%;
          max-width: 560px;
          border-radius: 18px;
          overflow: hidden;
          background: hsl(var(--card));
          border: 1px solid hsl(var(--accent) / 0.18);
          box-shadow: 0 30px 90px hsl(0 0% 0% / 0.35), 0 0 0 1px hsl(var(--accent) / 0.06);
          animation: fadeInScale 0.22s cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        .pf-search-input-wrap {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 0 16px;
          border-bottom: 1px solid hsl(var(--border));
        }

        .pf-search-input {
          flex: 1;
          background: transparent;
          border: none;
          outline: none;
          color: hsl(var(--foreground));
          font-size: 15px;
          font-weight: 500;
          padding: 16px 0;
          font-family: 'Plus Jakarta Sans', 'Space Grotesk', system-ui, sans-serif;
        }
        .pf-search-input::placeholder {
          color: hsl(var(--muted-foreground));
        }

        .pf-search-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 16px;
          cursor: pointer;
          transition: background 0.15s ease;
          text-decoration: none;
          color: inherit;
        }
        .pf-search-item:hover {
          background: hsl(var(--muted));
        }
        .pf-search-item:hover .pf-search-item-label {
          color: hsl(var(--foreground));
        }

        .pf-search-icon-wrap {
          width: 34px;
          height: 34px;
          border-radius: 9px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          background: hsl(var(--accent) / 0.08);
          border: 1px solid hsl(var(--accent) / 0.15);
        }

        /* Notification panel */
        .pf-notif-panel {
          position: absolute;
          top: calc(100% + 8px);
          right: -40px; /* Offset for mobile so it doesn't overflow left */
          width: 340px;
          max-width: calc(100vw - 32px);
          border-radius: 16px;
          background: hsl(var(--card));
          border: 1px solid hsl(var(--accent) / 0.18);
          box-shadow: 0 20px 70px hsl(0 0% 0% / 0.25), 0 0 0 1px hsl(var(--accent) / 0.05);
          z-index: 100;
          overflow: hidden;
          animation: fadeInDown 0.2s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        @media (min-width: 640px) {
          .pf-notif-panel {
            right: 0;
          }
        }

        .pf-notif-item {
          display: flex;
          gap: 12px;
          padding: 12px 14px;
          border-bottom: 1px solid hsl(var(--border));
          transition: background 0.12s ease;
          cursor: default;
        }
        .pf-notif-item:last-child { border-bottom: none; }
        .pf-notif-item:hover { background: hsl(var(--muted)); }
        .pf-notif-item.unread { background: hsl(var(--accent) / 0.03); }

        .pf-profile-chip {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 5px 10px 5px 5px;
          border-radius: 10px;
          text-decoration: none;
          transition: all 0.2s ease;
          border: 1px solid transparent;
        }
        .pf-profile-chip:hover {
          background: hsl(var(--muted));
          border-color: hsl(var(--border));
        }

        .pf-profile-avatar {
          width: 28px;
          height: 28px;
          border-radius: 7px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-size: 10px;
          font-weight: 800;
          flex-shrink: 0;
          letter-spacing: 0.04em;
          box-shadow: 0 0 10px hsl(var(--accent) / 0.25);
        }
      `}</style>

      <div className="min-h-screen bg-background">
        <Sidebar 
          collapsed={collapsed} 
          onToggle={() => setCollapsed((p) => !p)} 
          mobileOpen={mobileOpen}
          setMobileOpen={setMobileOpen}
        />

        {/* Main content area */}
        <div
          style={{
            transition: "margin-left 0.4s cubic-bezier(0.16, 1, 0.3, 1)",
          }}
          className={`min-h-screen flex flex-col ${collapsed ? "lg:ml-[96px]" : "lg:ml-[284px]"} ml-0 p-3 sm:p-6`}
        >
          {/* Top navbar - Floating Design */}
          <header className="sticky top-0 z-40 flex items-center gap-4 px-4 h-16 rounded-2xl bg-background/60 backdrop-blur-xl border border-border/40 shadow-sm mb-6">
            {/* Hamburger (Mobile only) */}
            {!mobileOpen && (
              <button 
                className="lg:hidden flex items-center justify-center w-9 h-9 rounded-xl bg-accent/10 text-accent hover:bg-accent/20 transition-colors mr-1 shrink-0" 
                onClick={() => setMobileOpen(true)}
                aria-label="Open sidebar"
              >
                <Menu size={18} strokeWidth={2.5} />
              </button>
            )}
            
            {/* Breadcrumb */}
            <div className="flex items-center gap-1.5 text-sm flex-1 min-w-0">
              {page.parent && (
                <>
                  <span className="truncate" style={{ color: "hsl(220 10% 40%)", flexShrink: 1 }}>{page.parent}</span>
                  <ChevronRight size={13} strokeWidth={2} style={{ color: "hsl(220 10% 32%)", flexShrink: 0 }} />
                </>
              )}
              <span className="font-semibold truncate" style={{ color: "hsl(220 15% 82%)", flexShrink: 0 }}>{page.label}</span>
            </div>

            {/* Right actions */}
            <div className="flex items-center gap-2">
              {/* Theme toggle */}
              <button
                onClick={toggleTheme}
                className="pf-icon-btn"
                aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                title={theme === "dark" ? "Light mode" : "Dark mode"}
              >
                {theme === "dark" ? <Sun size={16} strokeWidth={1.8} /> : <Moon size={16} strokeWidth={1.8} />}
              </button>

              {/* Search trigger */}
              <button
                onClick={() => setSearchOpen(true)}
                className="pf-search-trigger hidden sm:flex"
                aria-label="Open search"
              >
                <Search size={13} />
                <span>Search…</span>
                <span className="pf-kbd">
                  <Command size={9} />K
                </span>
              </button>

              {/* Mobile search icon */}
              <button
                onClick={() => setSearchOpen(true)}
                className="pf-icon-btn sm:hidden"
                aria-label="Search"
              >
                <Search size={16} />
              </button>

              {/* Notification bell */}
              <div style={{ position: "relative" }} ref={notifRef}>
                <button
                  className={`pf-icon-btn ${notifOpen ? "active" : ""}`}
                  onClick={() => setNotifOpen((p) => !p)}
                  aria-label="Notifications"
                >
                  <Bell size={16} strokeWidth={1.8} />
                  {unreadCount > 0 && (
                    <span
                      style={{
                        position: "absolute",
                        top: 7,
                        right: 7,
                        width: 7,
                        height: 7,
                        background: "hsl(345 85% 65%)",
                        borderRadius: "50%",
                        boxShadow: "0 0 8px hsl(345 85% 65% / 0.8)",
                        border: "1.5px solid hsl(230 25% 5%)",
                      }}
                    />
                  )}
                </button>

                {/* Notification panel */}
                {notifOpen && (
                  <div className="pf-notif-panel">
                    {/* Header */}
                    <div
                      style={{
                        padding: "12px 14px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        borderBottom: "1px solid hsl(228 20% 12%)",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: "hsl(220 15% 88%)" }}>
                          Notifications
                        </span>
                        {unreadCount > 0 && (
                          <span
                            style={{
                              padding: "1px 7px",
                              borderRadius: 100,
                              fontSize: 10,
                              fontWeight: 700,
                              background: "hsl(345 85% 65% / 0.12)",
                              color: "hsl(345 85% 78%)",
                              border: "1px solid hsl(345 85% 65% / 0.22)",
                            }}
                          >
                            {unreadCount} new
                          </span>
                        )}
                      </div>
                      <button
                        onClick={markAllRead}
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          color: "hsl(245 85% 78%)",
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          padding: "2px 6px",
                        }}
                      >
                        Mark all read
                      </button>
                    </div>

                    {/* Items */}
                    {notifications.map((n) => (
                      <div key={n.id} className={`pf-notif-item ${n.unread ? "unread" : ""}`}>
                        <div
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: "50%",
                            background: n.unread ? n.color : "transparent",
                            marginTop: 6,
                            flexShrink: 0,
                            boxShadow: n.unread ? `0 0 8px ${n.color}` : "none",
                          }}
                        />
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <p style={{ fontSize: 12, fontWeight: 600, color: "hsl(220 15% 82%)", marginBottom: 2 }}>
                            {n.title}
                          </p>
                          <p style={{ fontSize: 11, color: "hsl(220 10% 46%)", lineHeight: 1.4 }}>
                            {n.body}
                          </p>
                          <p style={{ fontSize: 10, color: "hsl(220 10% 35%)", marginTop: 4 }}>
                            {n.time}
                          </p>
                        </div>
                      </div>
                    ))}

                    {/* Footer */}
                    <div
                      style={{
                        padding: "10px 14px",
                        borderTop: "1px solid hsl(0 0% 11%)",
                        textAlign: "center",
                      }}
                    >
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          color: "hsl(220 10% 40%)",
                          cursor: "pointer",
                        }}
                      >
                        View all notifications
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Vertical divider */}
              <div style={{ width: 1, height: 20, background: "hsl(230 20% 12%)" }} />

              {/* Profile chip */}
              {user && (
                <NavLink to="/profile" className="pf-profile-chip">
                  <div
                    className="pf-profile-avatar"
                    style={{ background: avatarColor }}
                  >
                    {initials}
                  </div>
                  <span
                    className="hidden md:block text-sm font-semibold max-w-[100px] truncate"
                    style={{ color: "hsl(220 15% 78%)" }}
                  >
                    {profile?.name || user.name}
                  </span>
                </NavLink>
              )}
            </div>
          </header>

          {/* Page content */}
          <main className="flex-1 p-6 lg:p-8">
            {children}
          </main>
        </div>
      </div>

      {/* Search Modal */}
      {searchOpen && (
        <div className="pf-search-overlay" onClick={() => setSearchOpen(false)}>
          <div className="pf-search-modal mx-4" onClick={(e) => e.stopPropagation()}>
            {/* Search input */}
            <div className="pf-search-input-wrap">
              <Search size={16} style={{ color: "hsl(220 10% 42%)", flexShrink: 0 }} />
              <input
                ref={searchRef}
                className="pf-search-input"
                placeholder="Search modules, features…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button
                onClick={() => setSearchOpen(false)}
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 6,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "hsl(0 0% 12%)",
                  border: "1px solid hsl(0 0% 18%)",
                  color: "hsl(220 10% 44%)",
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              >
                <X size={12} />
              </button>
            </div>

            {/* Results */}
            <div style={{ padding: "8px 0", maxHeight: 380, overflowY: "auto" }}>
              {filteredItems.length === 0 ? (
                <div style={{ padding: "24px 16px", textAlign: "center", color: "hsl(220 10% 38%)", fontSize: 13 }}>
                  No results for "{searchQuery}"
                </div>
              ) : (
                <>
                  <p style={{ padding: "4px 16px 6px", fontSize: 10, fontWeight: 700, color: "hsl(220 10% 33%)", textTransform: "uppercase", letterSpacing: "0.1em" }}>
                    {searchQuery ? "Results" : "Quick Access"}
                  </p>
                  {filteredItems.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      className="pf-search-item"
                      onClick={() => setSearchOpen(false)}
                    >
                      <div className="pf-search-icon-wrap">
                        <item.icon size={15} style={{ color: "hsl(245 85% 78%)" }} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p className="pf-search-item-label" style={{ fontSize: 13, fontWeight: 600, color: "hsl(220 15% 80%)", transition: "color 0.12s ease" }}>
                          {item.label}
                        </p>
                        <p style={{ fontSize: 11, color: "hsl(220 10% 44%)", marginTop: 1 }}>
                          {item.description}
                        </p>
                      </div>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          padding: "2px 7px",
                          borderRadius: 100,
                          background: "hsl(245 85% 68% / 0.08)",
                          border: "1px solid hsl(245 85% 68% / 0.18)",
                          color: "hsl(245 85% 80%)",
                          flexShrink: 0,
                          letterSpacing: "0.04em",
                        }}
                      >
                        {item.tag}
                      </span>
                    </Link>
                  ))}
                </>
              )}
            </div>

            {/* Footer */}
            <div
              style={{
                padding: "8px 16px",
                borderTop: "1px solid hsl(228 20% 10%)",
                display: "flex",
                alignItems: "center",
                gap: 16,
              }}
            >
              <span style={{ fontSize: 11, color: "hsl(220 10% 34%)" }}>
                <kbd style={{ fontFamily: "inherit", background: "hsl(228 22% 11%)", border: "1px solid hsl(228 18% 17%)", borderRadius: 4, padding: "1px 5px", marginRight: 4 }}>↵</kbd>
                to navigate
              </span>
              <span style={{ fontSize: 11, color: "hsl(220 10% 34%)" }}>
                <kbd style={{ fontFamily: "inherit", background: "hsl(228 22% 11%)", border: "1px solid hsl(228 18% 17%)", borderRadius: 4, padding: "1px 5px", marginRight: 4 }}>Esc</kbd>
                to close
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
