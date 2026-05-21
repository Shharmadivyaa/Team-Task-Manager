import React, { useEffect, useState } from "react";
import { request } from "./api";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: "⊞" },
  { id: "tasks", label: "Tasks", icon: "✓" },
  { id: "attendance", label: "Attendance", icon: "📅" },
  { id: "punch", label: "Punch In/Out", icon: "⏱" },
];

function Sidebar({ view, setView, user, logout, collapsed, setCollapsed }) {
  return (
    <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
      <button className="collapse-btn" onClick={() => setCollapsed(!collapsed)}>
        {collapsed ? "»" : "«"}
      </button>

      <div className="sidebar-logo">
        <span className="logo-icon">⬡</span>
        {!collapsed && <span className="logo-text">TTM</span>}
      </div>

      {user && !collapsed && (
        <div className="sidebar-user">
          <div className="avatar">{user.name?.[0]?.toUpperCase()}</div>
          <div>
            <div className="user-name">{user.name}</div>
            <div className={`user-role ${user.role === "Admin" ? "role-admin" : "role-member"}`}>
              {user.role}
            </div>
          </div>
        </div>
      )}
      {user && collapsed && (
        <div className="sidebar-user-mini">
          <div className="avatar">{user.name?.[0]?.toUpperCase()}</div>
        </div>
      )}

      <nav className="sidebar-nav">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            className={`nav-btn ${view === item.id ? "active" : ""}`}
            onClick={() => setView(item.id)}
            title={collapsed ? item.label : ""}
          >
            <span className="nav-icon">{item.icon}</span>
            {!collapsed && <span className="nav-label">{item.label}</span>}
          </button>
        ))}
      </nav>

      <div className="sidebar-bottom">
        {user ? (
          <button className="nav-btn logout-btn" onClick={logout} title={collapsed ? "Logout" : ""}>
            <span className="nav-icon">⇥</span>
            {!collapsed && <span className="nav-label">Logout</span>}
          </button>
        ) : (
          <button className="nav-btn signin-btn" onClick={() => setView("login")} title={collapsed ? "Sign In" : ""}>
            <span className="nav-icon">→</span>
            {!collapsed && <span className="nav-label">Sign In</span>}
          </button>
        )}
      </div>
    </aside>
  );
}

function Header() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <header className="main-header">
      <div className="header-title">
        <span className="header-accent">Team</span> Task Manager
      </div>
      <div className="header-right">
        <div className="live-time">
          {time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
        </div>
        <div className="live-date">
          {time.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })}
        </div>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="main-footer">
      <div className="footer-inner">
        <span className="footer-brand">⬡ Team Task Manager</span>
        <span className="footer-divider">|</span>
        <span className="footer-credit">
          Designed by <strong>Divya Sharma</strong>
        </span>
        <span className="footer-divider">|</span>
        <span className="footer-company">
          <span className="ethara-dot">◆</span> Ethara AI
        </span>
      </div>
    </footer>
  );
}

function StatCard({ label, value, accent, icon }) {
  return (
    <div className={`stat-card accent-${accent}`}>
      <div className="stat-icon">{icon}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

function PunchView() {
  const todayKey = new Date().toLocaleDateString();

  const [punches, setPunches] = useState(() => {
    try { return JSON.parse(localStorage.getItem("punches") || "[]"); } catch { return []; }
  });
  const [punchedIn, setPunchedIn] = useState(() => !!localStorage.getItem("punchStart"));
  const [punchStart, setPunchStart] = useState(() => localStorage.getItem("punchStart") || null);
  const [elapsed, setElapsed] = useState(0);

  // Locked if already punched out today (not currently punched in)
  const alreadyPunchedToday = punches.some(p => p.date === todayKey);
  const isLocked = !punchedIn && alreadyPunchedToday;
  const todayRecord = punches.find(p => p.date === todayKey);

  useEffect(() => {
    if (!punchedIn) return;
    const t = setInterval(() => {
      setElapsed(Math.floor((Date.now() - Number(punchStart)) / 1000));
    }, 1000);
    return () => clearInterval(t);
  }, [punchedIn, punchStart]);

  function formatDuration(secs) {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function handlePunch() {
    if (isLocked) return;
    if (!punchedIn) {
      const now = Date.now();
      localStorage.setItem("punchStart", now);
      setPunchStart(now);
      setPunchedIn(true);
      setElapsed(0);
    } else {
      const duration = Math.floor((Date.now() - Number(punchStart)) / 1000);
      const isPresent = duration >= 4 * 3600; // 4+ hours = Present
      const record = {
        date: todayKey,
        inTime: new Date(Number(punchStart)).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        outTime: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        duration: formatDuration(duration),
        durationSecs: duration,
        status: isPresent ? "Present" : "Absent",
      };
      const updated = [record, ...punches.filter(p => p.date !== todayKey)].slice(0, 30);
      setPunches(updated);
      localStorage.setItem("punches", JSON.stringify(updated));
      localStorage.removeItem("punchStart");
      setPunchedIn(false);
      setPunchStart(null);
      setElapsed(0);
    }
  }

  return (
    <div className="punch-view">
      <div className="punch-card">
        <div className={`punch-indicator ${punchedIn ? "punched-in" : isLocked ? "locked" : ""}`}>
          <div className="punch-ring" />
          <div className="punch-dot" />
        </div>

        {isLocked ? (
          <>
            <div className="punch-status locked-text">Shift Completed</div>
            <div className="punch-locked-msg">
              You already punched out for <strong>{todayKey}</strong>.<br />
              Punch-in will be available again tomorrow.
            </div>
            {todayRecord && (
              <div className={`attendance-pill ${todayRecord.status === "Present" ? "pill-present" : "pill-absent"}`}>
                {todayRecord.status === "Present" ? "✓ Marked Present" : "✗ Marked Absent"} &nbsp;·&nbsp; {todayRecord.duration}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="punch-status">{punchedIn ? "Currently Clocked In" : "Ready to Clock In"}</div>
            {punchedIn && <div className="punch-timer">{formatDuration(elapsed)}</div>}
            {punchedIn && punchStart && (
              <div className="punch-since">Since {new Date(Number(punchStart)).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
            )}
            {!punchedIn && (
              <div className="punch-info-note">
                ℹ Work at least <strong>4 hours</strong> to be marked <span style={{color:"var(--green)"}}>Present</span>
              </div>
            )}
            <button className={`punch-btn ${punchedIn ? "punch-out" : "punch-in"}`} onClick={handlePunch}>
              {punchedIn ? "⏹ Punch Out" : "▶ Punch In"}
            </button>
          </>
        )}
      </div>

      {punches.length > 0 && (
        <div className="punch-history">
          <h3>Attendance Records</h3>
          <table className="punch-table">
            <thead>
              <tr><th>Date</th><th>In</th><th>Out</th><th>Duration</th><th>Status</th></tr>
            </thead>
            <tbody>
              {punches.map((p, i) => (
                <tr key={i}>
                  <td>{p.date}</td>
                  <td><span className="badge-in">{p.inTime}</span></td>
                  <td><span className="badge-out">{p.outTime}</span></td>
                  <td><strong>{p.duration}</strong></td>
                  <td>
                    <span className={`badge ${p.status === "Present" ? "s-done" : "p-high"}`}>
                      {p.status === "Present" ? "✓ Present" : "✗ Absent"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function AttendanceView({ tasks, user }) {
  const today = new Date().toDateString();
  const myTasks = tasks.filter(t => t.assignedTo === user?.id || t.createdBy === user?.id);
  const doneTasks = myTasks.filter(t => t.status === "Done").length;
  const inProgress = myTasks.filter(t => t.status === "In Progress").length;

  const punches = (() => { try { return JSON.parse(localStorage.getItem("punches") || "[]"); } catch { return []; } })();
  const presentDays = punches.filter(p => p.status === "Present").length;
  const absentDays = punches.filter(p => p.status === "Absent").length;

  const dayNames = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  const shortDays = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const now = new Date();

  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(now.getDate() - 6 + i);
    const dateKey = d.toLocaleDateString();
    const punch = punches.find(p => p.date === dateKey);
    const isToday = d.toDateString() === today;
    const isPast = d.toDateString() !== today && d < now;
    return {
      shortDay: shortDays[d.getDay()],
      displayDate: d.toLocaleDateString([], { month: "short", day: "numeric" }),
      isToday,
      isPast,
      punch: punch || null,
      status: punch ? punch.status : (isPast ? "Absent" : isToday ? "Today" : "—"),
    };
  });

  const last7Present = last7.filter(d => d.status === "Present").length;
  const last7Absent = last7.filter(d => d.status === "Absent").length;

  return (
    <div className="attendance-view">
      <div className="attend-stats">
        <div className="attend-card green">
          <div className="attend-num">{presentDays}</div>
          <div className="attend-label">Total Present</div>
        </div>
        <div className="attend-card red">
          <div className="attend-num">{absentDays}</div>
          <div className="attend-label">Total Absent</div>
        </div>
        <div className="attend-card green">
          <div className="attend-num">{last7Present}</div>
          <div className="attend-label">Present (7 days)</div>
        </div>
        <div className="attend-card red">
          <div className="attend-num">{last7Absent}</div>
          <div className="attend-label">Absent (7 days)</div>
        </div>
        <div className="attend-card yellow">
          <div className="attend-num">{inProgress}</div>
          <div className="attend-label">Tasks In Progress</div>
        </div>
        <div className="attend-card">
          <div className="attend-num">{doneTasks}</div>
          <div className="attend-label">Tasks Done</div>
        </div>
      </div>

      <div className="attend-table-wrap">
        <div className="attend-table-header">
          <span>Last 7 Days — Attendance Record</span>
          <span className="attend-table-sub">
            {now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
          </span>
        </div>
        <table className="attend-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Day</th>
              <th>Date</th>
              <th>Punch In</th>
              <th>Punch Out</th>
              <th>Duration</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {last7.map((d, i) => (
              <tr key={i} className={d.isToday ? "row-today" : ""}>
                <td className="row-num">{i + 1}</td>
                <td className="row-day">
                  <span className="day-short">{d.shortDay}</span>
                  {d.isToday && <span className="today-tag">Today</span>}
                </td>
                <td>{d.displayDate}</td>
                <td>{d.punch ? <span className="badge-in">{d.punch.inTime}</span> : <span className="no-data">—</span>}</td>
                <td>{d.punch ? <span className="badge-out">{d.punch.outTime}</span> : <span className="no-data">—</span>}</td>
                <td>{d.punch ? <strong>{d.punch.duration}</strong> : <span className="no-data">—</span>}</td>
                <td>
                  {d.status === "Present" && <span className="status-pill status-present">✓ Present</span>}
                  {d.status === "Absent" && <span className="status-pill status-absent">✗ Absent</span>}
                  {d.status === "Today" && <span className="status-pill status-today">● Today</span>}
                  {d.status === "—" && <span className="no-data">—</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [user, setUser] = useState(null);
  const [view, setView] = useState(token ? "dashboard" : "login");
  const [message, setMessage] = useState({ text: "", type: "" });
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [auth, setAuth] = useState({ name: "", email: "", password: "", role: "Member" });
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [dash, setDash] = useState(null);
  const [members, setMembers] = useState([]);
  const [taskForm, setTaskForm] = useState({ projectId: "", title: "", description: "", status: "Todo", priority: "Medium", dueDate: "", assignedTo: "" });
  const [projectForm, setProjectForm] = useState({ name: "", description: "", memberIds: [] });

  const showMsg = (text, type = "success") => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: "", type: "" }), 3000);
  };

  async function loadAll(t = token) {
    const [me, p, ta, d, m] = await Promise.all([
      request("/auth/me", "GET", null, t),
      request("/projects", "GET", null, t),
      request("/tasks", "GET", null, t),
      request("/dashboard", "GET", null, t),
      request("/projects/members", "GET", null, t),
    ]);
    setUser(me);
    setProjects(p);
    setTasks(ta);
    setDash(d);
    setMembers(m);
  }

  useEffect(() => {
    if (token) loadAll().catch(() => logout());
  }, [token]);

  async function authSubmit(type) {
    try {
      const data = await request(`/auth/${type}`, "POST", auth);
      localStorage.setItem("token", data.token);
      setToken(data.token);
      setUser(data.user);
      setView("dashboard");
      showMsg("Welcome back!");
    } catch (e) {
      showMsg(e.message, "error");
    }
  }

  function logout() {
    localStorage.removeItem("token");
    setToken(""); setUser(null); setProjects([]); setTasks([]); setDash(null);
    setView("login");
  }

  async function createProject(e) {
    e.preventDefault();
    try {
      await request("/projects", "POST", projectForm, token);
      setProjectForm({ name: "", description: "", memberIds: [] });
      await loadAll();
      showMsg("Project created!");
    } catch (e) { showMsg(e.message, "error"); }
  }

  async function createTask(e) {
    e.preventDefault();
    try {
      await request("/tasks", "POST", taskForm, token);
      setTaskForm({ projectId: "", title: "", description: "", status: "Todo", priority: "Medium", dueDate: "", assignedTo: "" });
      await loadAll();
      showMsg("Task created!");
    } catch (e) { showMsg(e.message, "error"); }
  }

  async function updateTask(id, status) {
    try {
      await request(`/tasks/${id}`, "PATCH", { status }, token);
      await loadAll();
    } catch (e) { showMsg(e.message, "error"); }
  }

  async function deleteTask(id) {
    try {
      await request(`/tasks/${id}`, "DELETE", null, token);
      await loadAll();
      showMsg("Task deleted");
    } catch (e) { showMsg(e.message, "error"); }
  }

  const priorityColor = { Low: "p-low", Medium: "p-med", High: "p-high" };
  const statusColor = { "Todo": "s-todo", "In Progress": "s-prog", "Done": "s-done" };

  // Auth screen
  if (!token) {
    return (
      <div className="auth-screen">
        <div className="auth-bg" />
        <Header />
        <div className="auth-center">
          <div className="auth-card">
            <div className="auth-logo">⬡</div>
            <h2 className="auth-title">{view === "login" ? "Welcome Back" : "Create Account"}</h2>
            <p className="auth-sub">{view === "login" ? "Sign in to your workspace" : "Join your team today"}</p>

            {view === "signup" && (
              <>
                <div className="field-group">
                  <label>Full Name</label>
                  <input placeholder="Your name" value={auth.name} onChange={e => setAuth({ ...auth, name: e.target.value })} />
                </div>
                <div className="field-group">
                  <label>Role</label>
                  <select value={auth.role} onChange={e => setAuth({ ...auth, role: e.target.value })}>
                    <option>Member</option>
                    <option>Admin</option>
                  </select>
                </div>
              </>
            )}
            <div className="field-group">
              <label>Email</label>
              <input placeholder="you@example.com" value={auth.email} onChange={e => setAuth({ ...auth, email: e.target.value })} />
            </div>
            <div className="field-group">
              <label>Password</label>
              <input type="password" placeholder="••••••••" value={auth.password} onChange={e => setAuth({ ...auth, password: e.target.value })} />
            </div>

            {message.text && <div className={`auth-msg ${message.type}`}>{message.text}</div>}

            <button className="auth-submit" onClick={() => authSubmit(view)}>
              {view === "login" ? "Sign In →" : "Create Account →"}
            </button>
            <button className="auth-switch" onClick={() => setView(view === "login" ? "signup" : "login")}>
              {view === "login" ? "No account? Sign up" : "Already have an account? Login"}
            </button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className={`app-layout ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>
      <Sidebar
        view={view}
        setView={setView}
        user={user}
        logout={logout}
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
      />

      <div className="main-area">
        <Header />

        <main className="main-content">
          {message.text && (
            <div className={`toast ${message.type}`}>{message.text}</div>
          )}

          {/* DASHBOARD */}
          {view === "dashboard" && dash && (
            <div className="page">
              <div className="page-heading">
                <h2>Dashboard</h2>
                <span className="page-sub">Overview of your workspace</span>
              </div>
              <div className="stats-grid">
                <StatCard label="Total Tasks" value={dash.totalTasks} accent="blue" icon="📋" />
                <StatCard label="Overdue" value={dash.overdue} accent="red" icon="⚠" />
                <StatCard label="Todo" value={dash.statusCounts.Todo || 0} accent="gray" icon="○" />
                <StatCard label="In Progress" value={dash.statusCounts["In Progress"] || 0} accent="yellow" icon="◑" />
                <StatCard label="Done" value={dash.statusCounts.Done || 0} accent="green" icon="●" />
                <StatCard label="Projects" value={projects.length} accent="purple" icon="⊞" />
              </div>

              <div className="recent-section">
                <h3>Recent Tasks</h3>
                <div className="task-list">
                  {tasks.slice(0, 5).map(t => (
                    <div key={t.id} className="task-row">
                      <div className="task-main">
                        <span className="task-title">{t.title}</span>
                        <span className="task-project">{t.projectName}</span>
                      </div>
                      <div className="task-badges">
                        <span className={`badge ${priorityColor[t.priority]}`}>{t.priority}</span>
                        <span className={`badge ${statusColor[t.status]}`}>{t.status}</span>
                      </div>
                    </div>
                  ))}
                  {tasks.length === 0 && <p className="empty">No tasks yet.</p>}
                </div>
              </div>
            </div>
          )}

          {/* TASKS */}
          {view === "tasks" && (
            <div className="page">
              <div className="page-heading">
                <h2>Tasks</h2>
                <span className="page-sub">{tasks.length} total tasks</span>
              </div>

              {user?.role === "Admin" && (
                <details className="create-section">
                  <summary>＋ Create New Task</summary>
                  <form className="create-form" onSubmit={createTask}>
                    <div className="form-grid">
                      <div className="field-group">
                        <label>Project</label>
                        <select value={taskForm.projectId} onChange={e => setTaskForm({ ...taskForm, projectId: e.target.value })}>
                          <option value="">Select Project</option>
                          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                      </div>
                      <div className="field-group">
                        <label>Title</label>
                        <input placeholder="Task title" value={taskForm.title} onChange={e => setTaskForm({ ...taskForm, title: e.target.value })} />
                      </div>
                      <div className="field-group">
                        <label>Status</label>
                        <select value={taskForm.status} onChange={e => setTaskForm({ ...taskForm, status: e.target.value })}>
                          <option>Todo</option><option>In Progress</option><option>Done</option>
                        </select>
                      </div>
                      <div className="field-group">
                        <label>Priority</label>
                        <select value={taskForm.priority} onChange={e => setTaskForm({ ...taskForm, priority: e.target.value })}>
                          <option>Low</option><option>Medium</option><option>High</option>
                        </select>
                      </div>
                      <div className="field-group">
                        <label>Due Date</label>
                        <input type="date" value={taskForm.dueDate} onChange={e => setTaskForm({ ...taskForm, dueDate: e.target.value })} />
                      </div>
                      <div className="field-group">
                        <label>Assign To</label>
                        <select value={taskForm.assignedTo} onChange={e => setTaskForm({ ...taskForm, assignedTo: e.target.value })}>
                          <option value="">Unassigned</option>
                          {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                        </select>
                      </div>
                    </div>
                    <textarea placeholder="Description (optional)" value={taskForm.description} onChange={e => setTaskForm({ ...taskForm, description: e.target.value })} />
                    <button type="submit" className="submit-btn">Create Task</button>
                  </form>
                </details>
              )}

              <div className="task-list">
                {tasks.map(t => (
                  <div key={t.id} className="task-card">
                    <div className="task-card-top">
                      <div>
                        <div className="task-card-title">{t.title}</div>
                        <div className="task-card-meta">{t.projectName} {t.assignedToName ? `· ${t.assignedToName}` : ""} {t.dueDate ? `· Due ${t.dueDate}` : ""}</div>
                      </div>
                      <div className="task-badges">
                        <span className={`badge ${priorityColor[t.priority]}`}>{t.priority}</span>
                        <span className={`badge ${statusColor[t.status]}`}>{t.status}</span>
                      </div>
                    </div>
                    <div className="task-actions">
                      <button className="act-btn" onClick={() => updateTask(t.id, "Todo")}>Todo</button>
                      <button className="act-btn active" onClick={() => updateTask(t.id, "In Progress")}>In Progress</button>
                      <button className="act-btn done" onClick={() => updateTask(t.id, "Done")}>Done</button>
                      {(user?.role === "Admin" || t.createdBy === user?.id) && (
                        <button className="act-btn del" onClick={() => deleteTask(t.id)}>Delete</button>
                      )}
                    </div>
                  </div>
                ))}
                {tasks.length === 0 && <p className="empty">No tasks yet. Create one above.</p>}
              </div>

              {user?.role === "Admin" && (
                <div style={{ marginTop: 32 }}>
                  <div className="page-heading">
                    <h2>Projects</h2>
                  </div>
                  <details className="create-section">
                    <summary>＋ Create New Project</summary>
                    <form className="create-form" onSubmit={createProject}>
                      <div className="field-group">
                        <label>Project Name</label>
                        <input placeholder="Project name" value={projectForm.name} onChange={e => setProjectForm({ ...projectForm, name: e.target.value })} />
                      </div>
                      <textarea placeholder="Description" value={projectForm.description} onChange={e => setProjectForm({ ...projectForm, description: e.target.value })} />
                      <button type="submit" className="submit-btn">Create Project</button>
                    </form>
                  </details>
                  <div className="task-list">
                    {projects.map(p => (
                      <div key={p.id} className="task-card">
                        <div className="task-card-title">{p.name}</div>
                        <div className="task-card-meta">{p.description || "No description"} · Owner: {p.ownerName}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ATTENDANCE */}
          {view === "attendance" && (
            <div className="page">
              <div className="page-heading">
                <h2>Attendance</h2>
                <span className="page-sub">Your activity this week</span>
              </div>
              <AttendanceView tasks={tasks} user={user} />
            </div>
          )}

          {/* PUNCH IN/OUT */}
          {view === "punch" && (
            <div className="page">
              <div className="page-heading">
                <h2>Punch In / Out</h2>
                <span className="page-sub">Track your work hours</span>
              </div>
              <PunchView />
            </div>
          )}
        </main>

        <Footer />
      </div>
    </div>
  );
}