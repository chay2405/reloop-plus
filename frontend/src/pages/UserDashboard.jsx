import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

// Import Centralized APIs
import { getRecommendation } from '../api/ai';
import { getNotifications, markNotificationAsRead } from '../api/notifications';
import { getMyItems } from '../api/resale';
import { getActivityHistory, getTransactions, getHistoryTimeline } from '../api/activity';

// Import Components
import ItemInput from '../components/ItemInput';
import AIDecisionCard from '../components/AIDecisionCard';
import ResaleHub from '../components/ResaleHub';
import RepairRequest from '../components/RepairRequest';
import RecycleRequest from '../components/RecycleRequest';
import MarketplaceSection from '../components/MarketplaceSection';
import HistorySection from '../components/HistorySection';

export default function UserDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  
  // Navigation & Workflow state
  const [activeTab, setActiveTab] = useState('home');
  const [homeStep, setHomeStep] = useState('input'); // 'input' | 'decision'
  const [currentItem, setCurrentItem] = useState(null);
  const [aiResult, setAiResult] = useState(null);
  
  // Prefill states for action redirects
  const [prefillData, setPrefillData] = useState(null);

  // Notifications state
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const notifRef = useRef(null);

  // Sidebar mobile toggle
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Statistics counters
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    marketplace: 0,
    completed: 0
  });

  // Global Refresh Key to trigger updates in subcomponents
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const stored = localStorage.getItem('reloop_user');
    if (!stored) {
      navigate('/login');
    } else {
      setUser(JSON.parse(stored));
    }
  }, [navigate]);

  // Load and refresh notifications & stats
  useEffect(() => {
    if (!user) return;
    
    function loadDashboardData() {
      getNotifications()
        .then(setNotifications)
        .catch(err => console.error('Notifications fetch failed:', err.message));
        
      Promise.all([
        getHistoryTimeline(),
        getMyItems()
      ])
        .then(([timeline, listings]) => {
          const total = timeline?.length || 0;
          const active = (timeline || []).filter(item => 
            ['PENDING', 'ACCEPTED', 'IN_PROGRESS', 'COLLECTED', 'PROCESSING', 'ACTIVE'].includes(item.status)
          ).length;
          const marketplace = listings?.length || 0;
          const completed = (timeline || []).filter(item => 
            item.status === 'COMPLETED' || item.status === 'SOLD'
          ).length;
          setStats({ total, active, marketplace, completed });
        })
        .catch(err => console.error('Stats loading failed:', err.message));
    }

    loadDashboardData();
    const interval = setInterval(loadDashboardData, 5000);
    return () => clearInterval(interval);
  }, [user, refreshKey]);

  // Handle notification dropdown outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function handleLogout() {
    localStorage.removeItem('reloop_user');
    navigate('/login');
  }

  // Handle item submission for analysis
  async function handleSubmitItem(form) {
    setCurrentItem(form);
    try {
      const result = await getRecommendation({
        description: form.description,
        category: form.category || null,
        condition: form.condition || null,
        age: form.age || null
      });
      setAiResult(result);
      setHomeStep('decision');
      setRefreshKey(prev => prev + 1);
    } catch (err) {
      setAiResult({
        itemId: null,
        decision: 'RECYCLE',
        reason: err.message || 'Reloop Intelligence is temporarily unavailable. Please try again.',
        confidence: 'LOW',
        source: 'FALLBACK'
      });
      setHomeStep('decision');
      setRefreshKey(prev => prev + 1);
    }
  }

  // Direct redirection from AI recommendation to tab
  function handleChoosePath(path) {
    const prefill = {
      itemId: aiResult?.itemId,
      description: currentItem?.description,
      category: currentItem?.category,
      condition: currentItem?.condition,
      age: currentItem?.age,
      aiResult: aiResult
    };

    setPrefillData(prefill);
    
    if (path === 'RESALE') {
      setActiveTab('resale-hub');
    } else if (path === 'REPAIR') {
      setActiveTab('repair');
    } else if (path === 'RECYCLE') {
      setActiveTab('recycle');
    }
  }

  function handleResetHome() {
    setHomeStep('input');
    setCurrentItem(null);
    setAiResult(null);
    setPrefillData(null);
    setRefreshKey(prev => prev + 1);
  }

  async function handleMarkRead(id) {
    try {
      await markNotificationAsRead(id);
      setNotifications(prev => prev.filter(n => n._id !== id));
      setRefreshKey(prev => prev + 1);
    } catch (err) {
      console.error('Mark notification read failed:', err.message);
    }
  }

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="user-dashboard">
      
      {/* Sidebar Layout for Desktop */}
      <aside className="dashboard-sidebar">
        <div className="sidebar-logo">
          <span>♻️</span>
          <span>RELOOP+</span>
        </div>
        
        <button 
          className="mobile-nav-toggle"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          ☰
        </button>

        <ul className={`sidebar-menu ${mobileMenuOpen ? 'open' : ''}`}>
          <li className="mobile-only-close" style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
            <button type="button" onClick={() => setMobileMenuOpen(false)} style={{ background: 'none', border: 'none', color: '#fff', fontSize: '1.5rem', cursor: 'pointer' }}>✕</button>
          </li>
          <li>
            <button className={`sidebar-link ${activeTab === 'home' ? 'active' : ''}`} onClick={() => { setActiveTab('home'); setMobileMenuOpen(false); }}>
              🌱 Home
            </button>
          </li>
          <li>
            <button className={`sidebar-link ${activeTab === 'my-items' ? 'active' : ''}`} onClick={() => { setActiveTab('my-items'); setMobileMenuOpen(false); }}>
              📦 My Items
            </button>
          </li>
          <li>
            <button className={`sidebar-link ${activeTab === 'resale-hub' ? 'active' : ''}`} onClick={() => { setActiveTab('resale-hub'); setMobileMenuOpen(false); }}>
              🛒 Resale Hub
            </button>
          </li>
          <li>
            <button className={`sidebar-link ${activeTab === 'repair' ? 'active' : ''}`} onClick={() => { setActiveTab('repair'); setMobileMenuOpen(false); }}>
              🔧 Repair Request
            </button>
          </li>
          <li>
            <button className={`sidebar-link ${activeTab === 'recycle' ? 'active' : ''}`} onClick={() => { setActiveTab('recycle'); setMobileMenuOpen(false); }}>
              ♻️ Recycle Request
            </button>
          </li>
          <li>
            <button className={`sidebar-link ${activeTab === 'activity' ? 'active' : ''}`} onClick={() => { setActiveTab('activity'); setMobileMenuOpen(false); }}>
              📋 Activity Log
            </button>
          </li>
          <li>
            <button className={`sidebar-link ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => { setActiveTab('profile'); setMobileMenuOpen(false); }}>
              👤 Profile
            </button>
          </li>
        </ul>

        <div className="sidebar-footer">
          <p style={{ fontSize: '0.8rem', opacity: '0.6', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.email}</p>
          <button onClick={handleLogout} className="sidebar-link" style={{ marginTop: '0.5rem', color: 'var(--color-danger)' }}>
            🚪 Log Out
          </button>
        </div>
      </aside>

      {/* Main Panel */}
      <div className="dashboard-main">
        <header className="dashboard-header">
          <div className="header-brand">
            <h1 style={{ textTransform: 'capitalize' }}>{activeTab.replace('-', ' ')} Service</h1>
          </div>
          
          <div className="header-actions">
            {/* Notification alert Dropdown */}
            <div className="notifications-wrapper" ref={notifRef}>
              <button 
                type="button" 
                className="bell-btn"
                onClick={() => setShowNotifications(!showNotifications)}
              >
                🔔 {unreadCount > 0 && <span className="bell-badge">{unreadCount}</span>}
              </button>
              
              {showNotifications && (
                <div className="notifications-dropdown">
                  <div className="notifications-dropdown-header">
                    <span style={{ fontWeight: '700', fontSize: '0.9rem' }}>Alerts & Notifications</span>
                    {unreadCount > 0 && <span className="status-badge status-pending">{unreadCount} New</span>}
                  </div>
                  <div className="notifications-list">
                    {notifications.length === 0 ? (
                      <p style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>No unread alerts.</p>
                    ) : (
                      notifications.map((n) => (
                        <div 
                          key={n._id} 
                          className="notification-item unread" 
                          onClick={() => handleMarkRead(n._id)}
                          style={{ cursor: 'pointer' }}
                        >
                          <div style={{ flex: '1' }}>
                            <p style={{ margin: '0 0 0.25rem 0', fontWeight: '500', lineHeight: '1.4' }}>{n.message}</p>
                            <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>
                              {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <span style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--color-text-secondary)' }} className="user-email">{user?.email}</span>
            <button type="button" className="btn-lg btn-secondary" style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }} onClick={handleLogout}>Log out</button>
          </div>
        </header>

        {/* Dashboard Content Workspace */}
        <main className="dashboard-content animate-fade-in">
          
          {/* Stats Cards Row */}
          {activeTab === 'home' && (
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-header">
                  <span>Total Circular Items</span>
                  <span>📦</span>
                </div>
                <div className="stat-value">{stats.total}</div>
              </div>
              <div className="stat-card">
                <div className="stat-header">
                  <span>Active Requests</span>
                  <span>⏳</span>
                </div>
                <div className="stat-value">{stats.active}</div>
              </div>
              <div className="stat-card">
                <div className="stat-header">
                  <span>Marketplace Offers</span>
                  <span>🛒</span>
                </div>
                <div className="stat-value">{stats.marketplace}</div>
              </div>
              <div className="stat-card">
                <div className="stat-header">
                  <span>Completed Cycles</span>
                  <span>✅</span>
                </div>
                <div className="stat-value">{stats.completed}</div>
              </div>
            </div>
          )}

          {/* Tab Content Manager */}
          {activeTab === 'home' && (
            <>
              <div className="analyzer-card">
                <h2 className="analyzer-title">What can I do with my unused item?</h2>
                <p className="analyzer-guide">Describe your item in natural language below. Reloop Intelligence will suggest whether to Resell, Repair, or Recycle it.</p>
                
                {homeStep === 'input' && (
                  <ItemInput onSubmit={handleSubmitItem} />
                )}
                
                {homeStep === 'decision' && aiResult && (
                  <AIDecisionCard
                    item={currentItem}
                    result={aiResult}
                    onChooseResale={() => handleChoosePath('RESALE')}
                    onChooseRepair={() => handleChoosePath('REPAIR')}
                    onChooseRecycle={() => handleChoosePath('RECYCLE')}
                    onBack={handleResetHome}
                  />
                )}
              </div>
            </>
          )}

          {activeTab === 'my-items' && (
            <HistorySection user={user} refreshKey={refreshKey} />
          )}

          {activeTab === 'resale-hub' && (
            <div>
              {prefillData ? (
                <ResaleHub
                  user={user}
                  item={prefillData}
                  aiResult={prefillData.aiResult}
                  onDone={handleResetHome}
                />
              ) : (
                <MarketplaceSection 
                  user={user} 
                  refreshKey={refreshKey}
                  onBidPlaced={() => setRefreshKey(prev => prev + 1)}
                />
              )}
            </div>
          )}

          {activeTab === 'repair' && (
            <RepairRequest
              user={user}
              item={prefillData}
              aiResult={prefillData?.aiResult}
              onDone={handleResetHome}
            />
          )}

          {activeTab === 'recycle' && (
            <RecycleRequest
              user={user}
              item={prefillData}
              aiResult={prefillData?.aiResult}
              onDone={handleResetHome}
            />
          )}

          {activeTab === 'activity' && (
            <HistorySection user={user} refreshKey={refreshKey} showFullActivities={true} />
          )}

          {activeTab === 'profile' && (
            <section className="section profile-section" style={{ display: 'grid', gap: '2rem', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
              {/* Column 1: Account Info */}
              <div style={{ backgroundColor: 'var(--color-surface)', padding: '2rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-sm)' }}>
                <h2 style={{ color: 'var(--color-primary)', borderBottom: '2px solid var(--color-border)', paddingBottom: '0.5rem', marginBottom: '1.5rem' }}>👤 User Profile</h2>
                <div className="profile-details" style={{ display: 'grid', gap: '1rem', fontSize: '0.95rem' }}>
                  <p><strong>Full Name:</strong> {user?.name || 'Standard User'}</p>
                  <p><strong>Email Address:</strong> {user?.email}</p>
                  <p><strong>User Role:</strong> {user?.role}</p>
                  <p><strong>Location:</strong> {user?.address || 'Earthy Lane'}</p>
                  <p><strong>Phone:</strong> {user?.phone || 'Not provided'}</p>
                  <p><strong>Status:</strong> <span className="status-badge status-completed" style={{ fontSize: '0.65rem' }}>Secured (JWT)</span></p>
                </div>
              </div>

              {/* Column 2: Sustainability stats & Badges */}
              <div style={{ backgroundColor: 'var(--color-surface)', padding: '2rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-sm)' }}>
                <h2 style={{ color: 'var(--color-primary)', borderBottom: '2px solid var(--color-border)', paddingBottom: '0.5rem', marginBottom: '1.5rem' }}>🌿 Circular Economy Impact</h2>
                
                <div style={{ marginBottom: '1.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.85rem', fontWeight: '600' }}>
                    <span>Circular Rank: Pioneer</span>
                    <span>Level 3</span>
                  </div>
                  <div className="confidence-bar-outer" style={{ width: '100%', height: '10px' }}>
                    <div className="confidence-bar-inner" style={{ width: '70%', height: '100%', borderRadius: 'var(--radius-full)' }}></div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginTop: '1rem' }}>
                  <div style={{ textAlign: 'center', padding: '0.5rem', backgroundColor: 'var(--color-background)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
                    <span style={{ fontSize: '1.5rem', display: 'block' }}>🌳</span>
                    <span style={{ fontSize: '0.7rem', fontWeight: '700', color: 'var(--color-primary-light)' }}>CO2 Offsetter</span>
                  </div>
                  <div style={{ textAlign: 'center', padding: '0.5rem', backgroundColor: 'var(--color-background)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
                    <span style={{ fontSize: '1.5rem', display: 'block' }}>🔄</span>
                    <span style={{ fontSize: '0.7rem', fontWeight: '700', color: 'var(--color-primary-light)' }}>Life Extender</span>
                  </div>
                  <div style={{ textAlign: 'center', padding: '0.5rem', backgroundColor: 'var(--color-background)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
                    <span style={{ fontSize: '1.5rem', display: 'block' }}>🤝</span>
                    <span style={{ fontSize: '0.7rem', fontWeight: '700', color: 'var(--color-primary-light)' }}>Eco Broker</span>
                  </div>
                </div>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
