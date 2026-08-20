import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

// Import Centralized APIs
import { getRecommendation } from '../api/ai';
import { getNotifications, markNotificationAsRead } from '../api/notifications';
import { getMyItems } from '../api/resale';
import { getActivityHistory, getTransactions } from '../api/activity';
import { getWorkers } from '../api/workers';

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

  // Load and refresh notifications
  useEffect(() => {
    if (!user) return;
    
    function loadNotifications() {
      getNotifications()
        .then(setNotifications)
        .catch(err => console.error('Notifications fetch failed:', err.message));
    }

    loadNotifications();
    const interval = setInterval(loadNotifications, 5000);
    return () => clearInterval(interval);
  }, [user]);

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
    } catch (err) {
      // Fallback in case of server/AI API error
      setAiResult({
        itemId: null,
        decision: 'RECYCLE',
        reason: err.message || 'Reloop Intelligence is temporarily unavailable. Please try again.',
        confidence: 'LOW',
        source: 'FALLBACK'
      });
      setHomeStep('decision');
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
    
    // Switch to corresponding tab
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
    } catch (err) {
      console.error('Mark notification read failed:', err.message);
    }
  }

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="user-dashboard">
      {/* Premium Navigation Header */}
      <header className="dashboard-header">
        <div className="header-brand">
          <span className="brand-logo-icon">♻️</span>
          <h1>Reloop Plus</h1>
        </div>
        
        <div className="header-actions">
          {/* Notification Indicator dropdown */}
          <div className="notification-wrapper" ref={notifRef}>
            <button 
              type="button" 
              className={`notification-trigger ${unreadCount > 0 ? 'has-notifications' : ''}`}
              onClick={() => setShowNotifications(!showNotifications)}
            >
              🔔 {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
            </button>
            
            {showNotifications && (
              <div className="notification-dropdown">
                <h4>Notifications</h4>
                {notifications.length === 0 ? (
                  <p className="no-notifications">No new notifications</p>
                ) : (
                  <ul>
                    {notifications.map((n) => (
                      <li key={n._id} className={n.read ? 'read' : 'unread'} onClick={() => handleMarkRead(n._id)}>
                        <p>{n.message}</p>
                        <span className="time">{new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <span className="user-email">{user?.email}</span>
          <button type="button" className="logout-btn" onClick={handleLogout}>Log out</button>
        </div>
      </header>
      
      {/* Living Loop Main Navigation Tabs */}
      <div className="dashboard-tabs">
        <button className={`tab-button ${activeTab === 'home' ? 'active' : ''}`} onClick={() => setActiveTab('home')}>
          🌱 Home
        </button>
        <button className={`tab-button ${activeTab === 'my-items' ? 'active' : ''}`} onClick={() => setActiveTab('my-items')}>
          📦 My Items
        </button>
        <button className={`tab-button ${activeTab === 'resale-hub' ? 'active' : ''}`} onClick={() => setActiveTab('resale-hub')}>
          🛒 Resale Hub
        </button>
        <button className={`tab-button ${activeTab === 'repair' ? 'active' : ''}`} onClick={() => setActiveTab('repair')}>
          🔧 Repair
        </button>
        <button className={`tab-button ${activeTab === 'recycle' ? 'active' : ''}`} onClick={() => setActiveTab('recycle')}>
          ♻️ Recycle
        </button>
        <button className={`tab-button ${activeTab === 'activity' ? 'active' : ''}`} onClick={() => setActiveTab('activity')}>
          📋 Activity Log
        </button>
        <button className={`tab-button ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => setActiveTab('profile')}>
          👤 Profile
        </button>
      </div>

      <main className="dashboard-main">
        {/* Tab: HOME */}
        {activeTab === 'home' && (
          <>
            <section className="dashboard-hero">
              <h2>Give your unused things a second life.</h2>
              <p>Describe an item and Reloop Intelligence will help you find its best next step.</p>
            </section>
            
            {homeStep === 'input' && (
              <section className="section">
                <h2>Analyze My Item</h2>
                <ItemInput onSubmit={handleSubmitItem} />
              </section>
            )}
            
            {homeStep === 'decision' && aiResult && (
              <section className="section">
                <AIDecisionCard
                  item={currentItem}
                  result={aiResult}
                  onChooseResale={() => handleChoosePath('RESALE')}
                  onChooseRepair={() => handleChoosePath('REPAIR')}
                  onChooseRecycle={() => handleChoosePath('RECYCLE')}
                  onBack={handleResetHome}
                />
              </section>
            )}
          </>
        )}

        {/* Tab: MY ITEMS */}
        {activeTab === 'my-items' && (
          <section className="section">
            <HistorySection user={user} refreshKey={refreshKey} />
          </section>
        )}

        {/* Tab: RESALE HUB */}
        {activeTab === 'resale-hub' && (
          <section className="section">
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
          </section>
        )}

        {/* Tab: REPAIR */}
        {activeTab === 'repair' && (
          <section className="section">
            <RepairRequest
              user={user}
              item={prefillData}
              aiResult={prefillData?.aiResult}
              onDone={handleResetHome}
            />
          </section>
        )}

        {/* Tab: RECYCLE */}
        {activeTab === 'recycle' && (
          <section className="section">
            <RecycleRequest
              user={user}
              item={prefillData}
              aiResult={prefillData?.aiResult}
              onDone={handleResetHome}
            />
          </section>
        )}

        {/* Tab: ACTIVITY LOG */}
        {activeTab === 'activity' && (
          <section className="section">
            <HistorySection user={user} refreshKey={refreshKey} showFullActivities={true} />
          </section>
        )}

        {/* Tab: PROFILE */}
        {activeTab === 'profile' && (
          <section className="section profile-section" style={{ maxWidth: '600px', margin: '0 auto', backgroundColor: 'var(--color-surface)', padding: '2rem', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-md)' }}>
            <h2 style={{ color: 'var(--color-primary)', borderBottom: '2px solid var(--color-border)', paddingBottom: '0.5rem', marginBottom: '1.5rem' }}>👤 User Profile</h2>
            <div className="profile-details" style={{ display: 'grid', gap: '1rem', fontSize: '1rem' }}>
              <p><strong>Name:</strong> {user?.name || 'Standard User'}</p>
              <p><strong>Email Address:</strong> {user?.email}</p>
              <p><strong>User Role:</strong> {user?.role}</p>
              <p><strong>Status:</strong> Persistent Session Secured (JWT)</p>
              <div style={{ padding: '1rem', backgroundColor: 'var(--color-background)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', marginTop: '1rem' }}>
                <h4 style={{ margin: '0 0 0.5rem 0', color: 'var(--color-primary-light)' }}>🌿 Circular Economy Impact</h4>
                <p style={{ margin: '0', fontSize: '0.875rem' }}>Every resale, repair, or recycling action you take prevents household waste from going to landfills. Thank you for contributing to a sustainable cycle.</p>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
