import React, { useState, useEffect, useMemo, useRef } from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import { Doughnut, Line, Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Filler,
} from "chart.js";

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Filler
);

/* -------------------- TYPES -------------------- */
type Page = "dashboard" | "reports" | "adunits" | "adstxt" | "revenue";

interface Report {
  id: number;
  date: string;
  domain: string;
  impressions: number;
  clicks: number;
  revenue: number;
}

interface AdUnit { id: string; type: string; size: string; }

interface Dashboard {
  impressions: number;
  clicks: number;
  revenue: number;
  formats: Record<string, number>;
  geo: Record<string, number>;
  dailyRevenue: number[];
}

interface Payout { unpaid: number; paid: number; method: string; }

/* -------------------- MOCK DATA -------------------- */
let reportsData: Report[] = Array.from({ length: 15 }).map((_, i) => {
  const d = new Date();
  d.setDate(d.getDate() - i);
  return {
    id: i + 1,
    date: d.toISOString().split('T')[0],
    domain: i % 2 === 0 ? "example.com" : "mysite.net",
    impressions: Math.floor(Math.random() * 100000),
    clicks: Math.floor(Math.random() * 5000),
    revenue: parseFloat((Math.random() * 120).toFixed(2)),
  };
});

let adUnitsData: AdUnit[] = [
  { id: "AD-001", type: "Banner", size: "300x250" },
  { id: "AD-002", type: "Video", size: "VAST" },
];

let dashboardData: Dashboard = {
  impressions: reportsData.reduce((a, r) => a + r.impressions, 0),
  clicks: reportsData.reduce((a, r) => a + r.clicks, 0),
  revenue: reportsData.reduce((a, r) => a + r.revenue, 0),
  formats: { Banner: 2, Video: 2, Native: 2, Interstitial: 1, "Pop-under": 0 },
  geo: { "USA": 450, "UK": 320, "Germany": 210, "Canada": 150, "France": 90 },
  dailyRevenue: reportsData.map(r => r.revenue).reverse(), // Reverse for chronological order
};

let payoutData: Payout = { unpaid: 412.33, paid: 1200.0, method: "PayPal" };

/* -------------------- MOCK API -------------------- */
const api = {
  fetchReports: async (): Promise<Report[]> => new Promise(resolve => setTimeout(() => resolve([...reportsData]), 100)),
  fetchAdUnits: async (): Promise<AdUnit[]> => new Promise(resolve => setTimeout(() => resolve([...adUnitsData]), 100)),
  fetchDashboard: async (): Promise<Dashboard> => new Promise(resolve => setTimeout(() => resolve({ ...dashboardData }), 100)),
  fetchPayouts: async (): Promise<Payout> => new Promise(resolve => setTimeout(() => resolve({ ...payoutData }), 100)),
  updateReport: async (updated: Report) => { reportsData = reportsData.map(r => r.id === updated.id ? updated : r); },
  deleteReport: async (id: number) => { reportsData = reportsData.filter(r => r.id !== id); },
  addReport: async (report: Omit<Report, "id">) => { reportsData.push({ ...report, id: Date.now() }); },
  deleteAdUnit: async (id: string) => { adUnitsData = adUnitsData.filter(a => a.id !== id); },
  addAdUnit: async (unit: AdUnit) => { adUnitsData.push(unit); }
};

/* -------------------- APP -------------------- */
const App: React.FC = () => {
  const [page, setPage] = useState<Page>("dashboard");
  const [darkMode, setDarkMode] = useState(true);
  const [liveMode, setLiveMode] = useState(true);
  const [allowNotifications, setAllowNotifications] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [domainFilter, setDomainFilter] = useState("All Domains");
  const [dateFilter, setDateFilter] = useState("Last 7 Days"); 
  const [searchTerm, setSearchTerm] = useState(""); 
  const [notifications, setNotifications] = useState<{id:number, msg:string}[]>([]);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatMsg, setChatMsg] = useState("");
  const [messages, setMessages] = useState<{sender: string, text: string}[]>([
    {sender: 'bot', text: 'Hello! How can we help you today?'}
  ]);

  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [adUnits, setAdUnits] = useState<AdUnit[]>([]);
  const [payout, setPayout] = useState<Payout | null>(null);

  const audioContext = useRef<AudioContext | null>(null);

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    let interval: any;
    if (liveMode) {
      interval = setInterval(simulateLiveUpdates, 3000);
    }
    return () => clearInterval(interval);
  }, [liveMode]);

  async function loadAll() {
    const [d, r, a, p] = await Promise.all([api.fetchDashboard(), api.fetchReports(), api.fetchAdUnits(), api.fetchPayouts()]);
    setDashboard(d);
    setReports(r);
    setAdUnits(a);
    setPayout(p);
  }

  const playPing = () => {
    if (!audioContext.current) audioContext.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = audioContext.current.createOscillator();
    const gain = audioContext.current.createGain();
    osc.frequency.setValueAtTime(880, audioContext.current.currentTime);
    gain.gain.setValueAtTime(0.1, audioContext.current.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioContext.current.currentTime + 0.5);
    osc.connect(gain); gain.connect(audioContext.current.destination);
    osc.start(); osc.stop(audioContext.current.currentTime + 0.5);
  };

  const addNotif = (msg: string, sound: boolean = false) => {
    if (!allowNotifications) return;
    const id = Date.now();
    setNotifications(prev => [...prev, {id, msg}]);
    if (sound) playPing();
    setTimeout(() => setNotifications(prev => prev.filter(n => n.id !== id)), 4000);
  };

  async function simulateLiveUpdates() {
    let spike = false;
    const today = new Date().toISOString().split('T')[0];
    reportsData.forEach(r => {
      if (r.date === today) { 
        const extra = Math.random() * 25; 
        if (extra > 23) spike = true;
        r.clicks += Math.floor(Math.random() * 15);
        r.revenue = parseFloat((r.revenue + extra).toFixed(2));
      }
    });
    setReports([...reportsData]);
    if (spike && allowNotifications) addNotif("🔥 High Revenue Traffic Spike!", true);
  }

  const handleSendMessage = () => {
    if(!chatMsg.trim()) return;
    setMessages([...messages, {sender: 'user', text: chatMsg}]);
    setChatMsg("");
    setTimeout(() => {
        setMessages(prev => [...prev, {sender: 'bot', text: 'Our team has been alerted! We will reply via email shortly.'}]);
    }, 1200);
  };

  const filteredReports = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const yesterday = new Date();
    yesterday.setDate(now.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    return reports.filter(r => {
      const matchesDomain = domainFilter === "All Domains" || r.domain === domainFilter;
      const matchesSearch = r.domain.toLowerCase().includes(searchTerm.toLowerCase());
      let matchesDate = true;
      if (dateFilter === "Today") matchesDate = r.date === todayStr;
      else if (dateFilter === "Yesterday") matchesDate = r.date === yesterdayStr;
      else if (dateFilter === "Last 7 Days") {
        const d = new Date(r.date);
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(now.getDate() - 7);
        matchesDate = d >= sevenDaysAgo;
      }
      return matchesDomain && matchesDate && matchesSearch;
    });
  }, [reports, domainFilter, dateFilter, searchTerm]);

  const filteredDashboard = useMemo(() => {
    if (!dashboard) return null;
    return {
        ...dashboard,
        impressions: filteredReports.reduce((a, r) => a + r.impressions, 0),
        clicks: filteredReports.reduce((a, r) => a + r.clicks, 0),
        revenue: filteredReports.reduce((a, r) => a + r.revenue, 0),
        dailyRevenue: filteredReports.map(r => r.revenue).reverse()
    };
  }, [dashboard, filteredReports]);

  const stats = useMemo(() => {
    if (!filteredDashboard) return { ctr: "0.00", cpc: "0.000", ecpm: "0.00" };
    const ctr = filteredDashboard.impressions > 0 ? ((filteredDashboard.clicks / filteredDashboard.impressions) * 100).toFixed(2) : "0.00";
    const cpc = filteredDashboard.clicks > 0 ? (filteredDashboard.revenue / filteredDashboard.clicks).toFixed(3) : "0.000";
    const ecpm = filteredDashboard.impressions > 0 ? ((filteredDashboard.revenue / filteredDashboard.impressions) * 1000).toFixed(2) : "0.00";
    return { ctr, cpc, ecpm };
  }, [filteredDashboard]);

  const exportToCSV = () => {
    const headers = "Date,Domain,Impressions,Clicks,Revenue\n";
    const rows = filteredReports.map(r => `"${r.date}","${r.domain}","${r.impressions}","${r.clicks}","${r.revenue}"`).join("\n");
    const csvContent = "\uFEFF" + headers + rows; 
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `evercetti_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addNotif("✅ Report Exported Successfully"); 
  };

  if (!dashboard || !filteredDashboard) return <div className="text-light p-5">Loading Dashboard...</div>;

  return (
    <div className={`d-flex ${darkMode ? "dark" : "light"}`}>
      {/* Notifications */}
      <div className="position-fixed top-0 end-0 p-3" style={{zIndex: 3000}}>
        {notifications.map(n => (
          <div key={n.id} className="alert alert-info border-0 shadow text-white mb-2 animate__animated animate__fadeInRight" style={{background: '#0ea5e9', minWidth: '250px'}}>
            <div className="d-flex justify-content-between">
                <span><i className="bi bi-lightning-fill me-2"></i>{n.msg}</span>
                <button type="button" className="btn-close btn-close-white" style={{fontSize: '0.6rem'}}></button>
            </div>
          </div>
        ))}
      </div>

      {/* Sidebar toggle */}
      <button className="btn btn-info d-md-none position-fixed" style={{zIndex: 1100, top: '15px', left: '15px', borderRadius: '10px'}} onClick={() => setSidebarOpen(!sidebarOpen)}>
        <i className={`bi ${sidebarOpen ? 'bi-x-lg' : 'bi-filter-left fs-4'}`}></i>
      </button>

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="d-flex align-items-center mb-4">
            <div className="bg-info rounded-3 p-2 me-2"><i className="bi bi-cpu-fill text-dark"></i></div>
            <h5 className="text-info mb-0 fw-bold">Evercetti</h5>
        </div>
        <SidebarItem label="Dashboard" onClick={() => {setPage("dashboard"); setSidebarOpen(false)}} active={page === "dashboard"} icon="bi-speedometer2" />
        <SidebarItem label="Reports" onClick={() => {setPage("reports"); setSidebarOpen(false)}} active={page === "reports"} badge={filteredReports.length} icon="bi-file-earmark-bar-graph" />
        <SidebarItem label="Ad Units" onClick={() => {setPage("adunits"); setSidebarOpen(false)}} active={page === "adunits"} icon="bi-collection-play" />
        <SidebarItem label="Ads.txt" onClick={() => {setPage("adstxt"); setSidebarOpen(false)}} active={page === "adstxt"} icon="bi-shield-check" />
        <SidebarItem label="Revenue Summary" onClick={() => {setPage("revenue"); setSidebarOpen(false)}} active={page === "revenue"} icon="bi-wallet2" />
        
        <div className="mt-auto pt-3 border-top border-secondary">
          <button className={`btn btn-sm w-100 mb-2 d-flex justify-content-between align-items-center ${allowNotifications ? 'btn-outline-info' : 'btn-outline-secondary'}`} onClick={() => setAllowNotifications(!allowNotifications)}>
            <span><i className={`bi ${allowNotifications ? 'bi-bell-fill' : 'bi-bell-slash'} me-2`}></i> Alerts</span>
            <div className={`form-check form-switch m-0`}><input className="form-check-input" type="checkbox" checked={allowNotifications} readOnly /></div>
          </button>
          <button className="btn btn-sm btn-outline-info w-100 mb-2 text-start" onClick={() => setDarkMode(!darkMode)}>
            <i className={`bi ${darkMode ? 'bi-sun-fill' : 'bi-moon-stars-fill'} me-2`}></i> {darkMode ? 'Light Mode' : 'Dark Mode'}
          </button>
          <button className="btn btn-sm btn-outline-warning w-100 mb-2 text-start" onClick={() => setLiveMode(!liveMode)}>
            <i className={`bi ${liveMode ? 'bi-broadcast-pin' : 'bi-pause-circle'} me-2`}></i> {liveMode ? "Live Feed: ON" : "Live Feed: OFF"}
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="main p-4 text-light">
        <div className="d-flex justify-content-between align-items-center mb-4 mt-md-0 mt-5 flex-wrap gap-3">
            <div className="d-flex gap-2 flex-grow-1">
                <div className="input-group input-group-sm w-auto">
                    <span className="input-group-text bg-dark border-secondary text-secondary"><i className="bi bi-search"></i></span>
                    <input type="text" className="form-control bg-dark text-white border-secondary" placeholder="Search domain..." value={searchTerm} onChange={(e)=>setSearchTerm(e.target.value)} />
                </div>
                <select className="form-select form-select-sm bg-dark text-white border-secondary w-auto d-none d-sm-block" value={domainFilter} onChange={(e) => setDomainFilter(e.target.value)}>
                    <option>All Domains</option><option>example.com</option><option>mysite.net</option>
                </select>
                <select className="form-select form-select-sm bg-dark text-white border-secondary w-auto" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)}>
                    <option>Today</option><option>Yesterday</option><option>Last 7 Days</option>
                </select>
            </div>
            <button className="btn btn-sm btn-success shadow-sm" onClick={exportToCSV}><i className="bi bi-download me-1"></i> Export</button>
        </div>

        {page === "dashboard" && <DashboardSection dashboard={filteredDashboard} stats={stats} />}
        {page === "reports" && <ReportsSection reports={filteredReports} setReports={setReports} loadAll={loadAll} />}
        {page === "adunits" && <AdUnitsSection adUnits={adUnits} setAdUnits={setAdUnits} loadAll={loadAll} />}
        {page === "adstxt" && <div className="card-dark animate__animated animate__fadeIn"><h4>Ads.txt Status: <span className="text-success">Authorized</span></h4><hr/><code className="text-info">evercetti.com, 12345, DIRECT, f08c47fec0942fa0</code></div>}
        {page === "revenue" && payout && <div className="card-dark animate__animated animate__fadeIn"><h4>Payout Summary</h4><hr/><div className="row"><div className="col-6"><h6>Available</h6><h2 className="text-success">${payout.unpaid}</h2></div><div className="col-6"><h6>Total Earned</h6><h2>${payout.paid}</h2></div></div></div>}
      </main>

      {/* Support Chat */}
      <div className={`support-widget ${chatOpen ? 'active' : ''}`}>
          <div className="chat-header d-flex justify-content-between align-items-center" onClick={() => setChatOpen(!chatOpen)}>
              <span><i className="bi bi-chat-dots-fill me-2"></i> Live Support</span>
              <span className="badge rounded-pill bg-danger" style={{fontSize: '0.6rem'}}>1</span>
          </div>
          {chatOpen && (
              <div className="chat-body animate__animated animate__slideInUp">
                  <div className="messages-area">
                      {messages.map((m, i) => (
                          <div key={i} className={`msg ${m.sender}`}>
                              {m.text}
                          </div>
                      ))}
                  </div>
                  <div className="input-area">
                      <input 
                        value={chatMsg} 
                        onChange={(e) => setChatMsg(e.target.value)} 
                        onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                        placeholder="Type message..." 
                      />
                      <button onClick={handleSendMessage} className="btn-send-chat"><i className="bi bi-send-fill"></i></button>
                  </div>
              </div>
          )}
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap');
        body { margin:0; font-family: 'Inter', sans-serif; overflow-x: hidden; }
        .dark { background:#050b1e; color:#fff; min-height: 100vh; }
        .light { background:#f8fafc; color:#0f172a; min-height: 100vh; }
        
        .sidebar { width:260px; background:#070f2b; min-height:100vh; padding:25px; position:fixed; z-index: 1000; transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); border-right: 1px solid #1e293b; display: flex; flex-direction: column; }
        @media (max-width: 768px) { .sidebar { transform: translateX(-100%); width: 280px; } .sidebar.open { transform: translateX(0); box-shadow: 10px 0 30px rgba(0,0,0,0.5); } .main { margin-left:0 !important; } }
        .main { margin-left:260px; width:100%; transition: margin 0.3s; }
        
        .sidebar-item { cursor:pointer; padding:12px 15px; color:#94a3b8; display:flex; align-items: center; justify-content:space-between; border-radius: 12px; transition: 0.2s; margin-bottom: 5px; }
        .sidebar-item:hover { background: rgba(14, 165, 233, 0.1); color: #0ea5e9; }
        .sidebar-item.active { color:#fff; background: #0ea5e9; font-weight:600; box-shadow: 0 4px 15px rgba(14, 165, 233, 0.3); }
        
        .card-dark { background:#070f2b; padding:20px; border-radius:18px; border: 1px solid #1e293b; margin-bottom:15px; transition: 0.3s; }
        .light .card-dark { background:#ffffff; color:#0f172a; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); }
        
        .support-widget { position: fixed; bottom: 25px; right: 25px; width: 320px; z-index: 4000; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.4); border: 1px solid #1e293b; transition: all 0.3s ease; }
        .chat-header { background: #0ea5e9; color: white; padding: 15px; cursor: pointer; font-weight: 700; }
        .chat-body { background: #070f2b; height: 380px; display: flex; flex-direction: column; }
        .messages-area { flex: 1; padding: 15px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; }
        .msg { padding: 10px 14px; border-radius: 14px; font-size: 0.85rem; max-width: 85%; line-height: 1.4; }
        .msg.bot { background: #1e293b; color: white; align-self: flex-start; border-bottom-left-radius: 2px; }
        .msg.user { background: #0ea5e9; color: white; align-self: flex-end; border-bottom-right-radius: 2px; }
        
        .input-area { display: flex; padding: 12px; background: #0a1435; border-top: 1px solid #1e293b; }
        .input-area input { flex: 1; background: #050b1e; border: 1px solid #1e293b; color: white; border-radius: 8px; padding: 8px 12px; outline: none; font-size: 0.9rem; }
        .btn-send-chat { background: none; border: none; color: #0ea5e9; margin-left: 10px; font-size: 1.3rem; transition: 0.2s; }
        .btn-send-chat:hover { transform: scale(1.1); }
        
        .table-dark { --bs-table-bg: transparent; }
        input.form-control:focus { background: #0a1435; color: white; border-color: #0ea5e9; box-shadow: none; }
        
        .animate__animated { animation-duration: 0.4s; }
      `}</style>
    </div>
  );
};

/* -------------------- COMPONENTS -------------------- */
const SidebarItem = ({ label, onClick, active, badge, icon }: any) => (
  <div className={`sidebar-item ${active ? "active" : ""}`} onClick={onClick}>
    <div className="d-flex align-items-center">
        <i className={`bi ${icon} me-3`}></i>
        <span>{label}</span>
    </div>
    {badge ? <span className="badge bg-danger rounded-pill">{badge}</span> : null}
  </div>
);

const DashboardSection = ({ dashboard, stats }: any) => (
  <div className="animate__animated animate__fadeIn">
    <div className="d-flex justify-content-between align-items-center mb-3">
        <h4 className="fw-bold mb-0">Analytics Overview</h4>
        <span className="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 px-3 py-2">Account Active</span>
    </div>
    <div className="row g-3">
      <KPI title="Impressions" value={dashboard.impressions.toLocaleString()} icon="bi-eye" />
      <KPI title="Clicks" value={dashboard.clicks.toLocaleString()} icon="bi-cursor" />
      <KPI title="Avg CTR" value={`${stats.ctr}%`} icon="bi-percent" />
      <KPI title="Avg CPC" value={`$${stats.cpc}`} icon="bi-cash-stack" />
      <KPI title="eCPM" value={`$${stats.ecpm}`} icon="bi-graph-up-arrow" />
      <KPI title="Total Revenue" value={`$${dashboard.revenue.toFixed(2)}`} icon="bi-wallet2" highlight />
    </div>

    {/* RESTORED: TREND LINE CHART */}
    <div className="row mt-4">
        <div className="col-12">
            <div className="card-dark" style={{ height: "300px" }}>
                <h6 className="text-muted mb-3">Revenue Performance Trend</h6>
                <Line 
                    data={{ 
                        labels: ["Day -6", "Day -5", "Day -4", "Day -3", "Day -2", "Day -1", "Today"], 
                        datasets: [{ 
                            label: "Revenue ($)", 
                            data: dashboard.dailyRevenue.slice(-7), 
                            borderColor: "#0ea5e9", 
                            backgroundColor: "rgba(14, 165, 233, 0.1)",
                            tension: 0.4, 
                            fill: true,
                            pointRadius: 4,
                            pointBackgroundColor: "#0ea5e9"
                        }] 
                    }} 
                    options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }} 
                />
            </div>
        </div>
    </div>

    <div className="row mt-4">
      <div className="col-lg-7">
        <div className="card-dark" style={{ height: "400px" }}>
            <h6 className="text-muted mb-3">Revenue by Region</h6>
            <Bar 
                data={{
                    labels: Object.keys(dashboard.geo),
                    datasets: [{ label: 'Revenue ($)', data: Object.values(dashboard.geo), backgroundColor: '#0ea5e9', borderRadius: 8 }]
                }} 
                options={{ indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }} 
            />
        </div>
      </div>
      <div className="col-lg-5">
        <div className="card-dark" style={{ height: "400px" }}>
            <h6 className="text-muted mb-3">Traffic Channels</h6>
            <Doughnut 
                data={{ 
                    labels: Object.keys(dashboard.formats), 
                    datasets: [{ data: Object.values(dashboard.formats), backgroundColor: ["#0ea5e9","#f43f5e","#facc15","#10b981","#8b5cf6"], borderWidth: 0, hoverOffset: 15 }] 
                }} 
                options={{ maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8', padding: 20 } } } }}
            />
        </div>
      </div>
    </div>
  </div>
);

const KPI = ({ title, value, icon, highlight }: any) => (
  <div className="col-6 col-md-4">
    <div className={`card-dark text-center shadow-sm h-100 d-flex flex-column justify-content-center ${highlight ? 'border-info' : ''}`}>
        <div className="text-secondary mb-1" style={{fontSize: '1.2rem'}}><i className={`bi ${icon}`}></i></div>
        <small className="text-info fw-bold text-uppercase" style={{fontSize: '0.65rem', letterSpacing: '1px'}}>{title}</small>
        <h3 className={`mb-0 mt-1 fw-bold ${highlight ? 'text-info' : ''}`}>{value}</h3>
    </div>
  </div>
);

const ReportsSection = ({ reports, setReports, loadAll }: any) => {
  const updateField = async (id: number, field: keyof Report, value: any) => {
    const r = reportsData.find(x => x.id === id)!;
    await api.updateReport({ ...r, [field]: (field === "domain" || field === "date") ? value : Number(value) });
    setReports([...reportsData]);
  };
  const deleteRow = async (id: number) => {
    if (window.confirm("Permanent delete?")) { await api.deleteReport(id); loadAll(); }
  };
  return (
    <div className="animate__animated animate__fadeIn">
      <div className="d-flex justify-content-between mb-3 align-items-center">
          <h4 className="fw-bold">Detailed Reports</h4>
          <button className="btn btn-info btn-sm px-3" onClick={async () => { await api.addReport({date: new Date().toISOString().split('T')[0], domain: "newsite.com", impressions: 0, clicks: 0, revenue: 0}); loadAll(); }}>
              <i className="bi bi-plus-lg me-1"></i> Add Entry
          </button>
      </div>
      <div className="table-responsive card-dark p-0 overflow-hidden">
          <table className="table table-dark table-hover align-middle mb-0">
            <thead className="bg-black bg-opacity-20 small">
                <tr>
                    <th className="ps-4">DATE</th>
                    <th>DOMAIN</th>
                    <th>IMPRESSIONS</th>
                    <th>CLICKS</th>
                    <th>REVENUE</th>
                    <th className="text-center">ACTION</th>
                </tr>
            </thead>
            <tbody>{reports.map((r: any)=>(<tr key={r.id}>
              <td className="ps-4"><input type="date" className="form-control form-control-sm bg-dark text-white border-secondary border-opacity-25 w-auto" value={r.date} onChange={e=>updateField(r.id,"date",e.target.value)} /></td>
              <td><input className="form-control form-control-sm bg-dark text-white border-secondary border-opacity-25" value={r.domain} onChange={e=>updateField(r.id,"domain",e.target.value)} /></td>
              <td><input type="number" className="form-control form-control-sm bg-dark text-white border-secondary border-opacity-25" value={r.impressions} onChange={e=>updateField(r.id,"impressions",e.target.value)} /></td>
              <td><input type="number" className="form-control form-control-sm bg-dark text-white border-secondary border-opacity-25" value={r.clicks} onChange={e=>updateField(r.id,"clicks",e.target.value)} /></td>
              <td><input type="number" className="form-control form-control-sm bg-dark text-white border-secondary border-opacity-25" value={r.revenue} onChange={e=>updateField(r.id,"revenue",e.target.value)} /></td>
              <td className="text-center"><button className="btn btn-sm btn-outline-danger border-0" onClick={() => deleteRow(r.id)}><i className="bi bi-trash-fill"></i></button></td>
            </tr>))}</tbody>
          </table>
      </div>
    </div>
  );
};

const AdUnitsSection = ({ adUnits, setAdUnits, loadAll }: any) => {
  const [adding, setAdding] = useState(false);
  const deleteAd = async (id: string) => {
    if (window.confirm("Remove unit?")) { await api.deleteAdUnit(id); loadAll(); }
  };
  const addNewUnit = async () => {
      const id = "AD-" + Math.floor(100 + Math.random() * 900);
      await api.addAdUnit({id, type: "Display", size: "Responsive"});
      loadAll();
      setAdding(false);
  };
  return (
    <div className="animate__animated animate__fadeIn">
        <div className="d-flex justify-content-between align-items-center mb-4">
            <h4 className="fw-bold">Inventory Management</h4>
            <button className="btn btn-info btn-sm" onClick={() => setAdding(true)}><i className="bi bi-plus-circle me-1"></i> New Unit</button>
        </div>
        <div className="row g-3">
            {adding && (
                <div className="col-md-4">
                    <div className="card-dark border-info animate__animated animate__pulse">
                        <h6>New Ad Configuration</h6>
                        <small className="text-muted">Auto-generating tag...</small>
                        <div className="mt-3 d-flex gap-2">
                            <button className="btn btn-sm btn-info w-100" onClick={addNewUnit}>Confirm</button>
                            <button className="btn btn-sm btn-dark w-100" onClick={()=>setAdding(false)}>Cancel</button>
                        </div>
                    </div>
                </div>
            )}
            {adUnits.map((a: any)=>(<div key={a.id} className="col-md-4">
                <div className="card-dark border-secondary border-opacity-50 d-flex justify-content-between align-items-center hover-shadow">
                    <div>
                        <div className="badge bg-info text-dark mb-2" style={{fontSize: '0.6rem'}}>LIVE</div>
                        <h6 className="mb-0 fw-bold">{a.id}</h6>
                        <small className="text-info">{a.type} • {a.size}</small>
                    </div>
                    <button className="btn btn-sm btn-danger rounded-circle p-2 d-flex align-items-center justify-content-center" style={{width: '30px', height: '30px'}} onClick={() => deleteAd(a.id)}>
                        <i className="bi bi-x-lg" style={{fontSize: '0.7rem'}}></i>
                    </button>
                </div>
            </div>))}
        </div>
    </div>
  );
};
 
export default App;