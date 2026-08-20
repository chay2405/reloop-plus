import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

// Import Centralized APIs
import {
  getAvailableRepairJobs,
  acceptRepairRequest,
  updateRepairStatus,
  getRepairRequests
} from '../api/repair';
import {
  getAvailableRecycleJobs,
  acceptRecycleRequest,
  updateRecycleStatus,
  getRecycleRequests
} from '../api/recycle';
import { getNotifications, markNotificationAsRead } from '../api/notifications';

export default function WorkerDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  
  // Jobs lists
  const [repairJobs, setRepairJobs] = useState([]);
  const [recycleJobs, setRecycleJobs] = useState([]);
  const [myRepair, setMyRepair] = useState([]);
  const [myRecycle, setMyRecycle] = useState([]);
  
  const [activeTab, setActiveTab] = useState('repair'); // 'repair' | 'recycle'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Mobile menu toggle
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Notifications state
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const notifRef = useRef(null);

  // Stats counters
  const [stats, setStats] = useState({
    pending: 0,
    active: 0,
    completed: 0
  });

  useEffect(() => {
    const stored = localStorage.getItem('reloop_user');
    if (!stored) {
      navigate('/login');
    } else {
      const parsed = JSON.parse(stored);
      if (parsed.role !== 'WORKER') {
        navigate('/');
      } else {
        setUser(parsed);
      }
    }
  }, [navigate]);

  function loadAllJobs() {
    if (!user) return;
    
    // Get notifications
    getNotifications()
      .then(setNotifications)
      .catch(err => console.error('Notifications fetch failed:', err.message));

    // Get jobs list
    Promise.all([
      getAvailableRepairJobs(),
      getAvailableRecycleJobs(),
      getRepairRequests({ workerId: user.id }),
      getRecycleRequests({ workerId: user.id })
    ])
      .then(([availRep, availRec, myRep, myRec]) => {
        setRepairJobs(availRep || []);
        setRecycleJobs(availRec || []);
        setMyRepair(myRep || []);
        setMyRecycle(myRec || []);

        // Calculate worker operational stats
        const pending = (availRep?.length || 0) + (availRec?.length || 0);
        const active = 
          (myRep || []).filter(r => ['ACCEPTED', 'IN_PROGRESS'].includes(r.status)).length +
          (myRec || []).filter(r => ['ACCEPTED', 'COLLECTED', 'PROCESSING'].includes(r.status)).length;
        const completed = 
          (myRep || []).filter(r => r.status === 'COMPLETED').length +
          (myRec || []).filter(r => r.status === 'COMPLETED').length;
        
        setStats({ pending, active, completed });
      })
      .catch((err) => {
        setError(err.message || 'Failed to sync job queues.');
      });
  }

  // Polling every 5 seconds
  useEffect(() => {
    loadAllJobs();
    const interval = setInterval(loadAllJobs, 5000);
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

  async function handleAcceptRepair(id) {
    setError('');
    setSuccess('');
    try {
      await acceptRepairRequest(id);
      setSuccess('Repair job accepted successfully!');
      loadAllJobs();
    } catch (err) {
      setError(err.message || 'Failed to accept repair ticket.');
    }
  }

  async function handleAcceptRecycle(id) {
    setError('');
    setSuccess('');
    try {
      await acceptRecycleRequest(id);
      setSuccess('Recycling collection job accepted!');
      loadAllJobs();
    } catch (err) {
      setError(err.message || 'Failed to accept recycling ticket.');
    }
  }

  async function handleUpdateRepairStatus(id, status) {
    setError('');
    setSuccess('');
    try {
      await updateRepairStatus(id, status);
      setSuccess(`Repair status updated to ${status}!`);
      loadAllJobs();
    } catch (err) {
      setError(err.message || 'Failed to update repair progress.');
    }
  }

  async function handleUpdateRecycleStatus(id, status) {
    setError('');
    setSuccess('');
    try {
      await updateRecycleStatus(id, status);
      setSuccess(`Recycling status updated to ${status}!`);
      loadAllJobs();
    } catch (err) {
      setError(err.message || 'Failed to update recycling progress.');
    }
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

  function getStatusBadge(status) {
    const statusClasses = {
      'PENDING': 'status-pending',
      'ACCEPTED': 'status-accepted',
      'IN_PROGRESS': 'status-in-progress',
      'COLLECTED': 'status-in-progress',
      'PROCESSING': 'status-in-progress',
      'COMPLETED': 'status-completed'
    };
    return `status-badge ${statusClasses[status] || 'status-pending'}`;
  }

  return (
    <div className="worker-dashboard">
      
      {/* Sidebar Layout for Desktop */}
      <aside className="dashboard-sidebar">
        <div className="sidebar-logo">
          <span>🔧</span>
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
            <button className={`sidebar-link ${activeTab === 'repair' ? 'active' : ''}`} onClick={() => { setActiveTab('repair'); setMobileMenuOpen(false); }}>
              🔧 Repair Jobs
            </button>
          </li>
          <li>
            <button className={`sidebar-link ${activeTab === 'recycle' ? 'active' : ''}`} onClick={() => { setActiveTab('recycle'); setMobileMenuOpen(false); }}>
              ♻️ Recycle Jobs
            </button>
          </li>
        </ul>

        <div className="sidebar-footer">
          <p style={{ fontSize: '0.8rem', opacity: '0.6', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.email} (Worker)</p>
          <button onClick={handleLogout} className="sidebar-link" style={{ marginTop: '0.5rem', color: 'var(--color-danger)' }}>
            🚪 Log Out
          </button>
        </div>
      </aside>

      {/* Main Panel */}
      <div className="dashboard-main">
        <header className="dashboard-header">
          <div className="header-brand">
            <h1>{activeTab === 'repair' ? '🔧 Repair Operational Panel' : '♻️ Recycling Collections'}</h1>
          </div>
          
          <div className="header-actions">
            {/* Notifications Dropdown */}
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
                    <span style={{ fontWeight: '700', fontSize: '0.9rem' }}>Alerts</span>
                    {unreadCount > 0 && <span className="status-badge status-pending">{unreadCount} New</span>}
                  </div>
                  <div className="notifications-list">
                    {notifications.length === 0 ? (
                      <p style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>No unread alerts.</p>
                    ) : (
                      notifications.map((n) => (
                        <div key={n._id} className="notification-item unread" onClick={() => handleMarkRead(n._id)} style={{ cursor: 'pointer' }}>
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

        {/* Dashboard Work Area */}
        <main className="dashboard-content animate-fade-in">
          
          {/* Stats Cards Row */}
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-header">
                <span>Available Job Tickets</span>
                <span>📋</span>
              </div>
              <div className="stat-value">{stats.pending}</div>
            </div>
            <div className="stat-card">
              <div className="stat-header">
                <span>My Active Workload</span>
                <span>🛠️</span>
              </div>
              <div className="stat-value">{stats.active}</div>
            </div>
            <div className="stat-card">
              <div className="stat-header">
                <span>Jobs Completed</span>
                <span>✅</span>
              </div>
              <div className="stat-value">{stats.completed}</div>
            </div>
          </div>

          {error && <div className="status-badge status-rejected" style={{ display: 'block', padding: '0.75rem', marginBottom: '1.5rem', textTransform: 'none', letterSpacing: 'normal', borderRadius: 'var(--radius-md)' }}>{error}</div>}
          {success && <div className="status-badge status-completed" style={{ display: 'block', padding: '0.75rem', marginBottom: '1.5rem', textTransform: 'none', letterSpacing: 'normal', borderRadius: 'var(--radius-md)' }}>{success}</div>}

          {/* Tab Content: REPAIR */}
          {activeTab === 'repair' && (
            <div className="worker-section-grid" style={{ display: 'grid', gap: '2rem', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
              {/* Available Repair Jobs */}
              <section className="section" style={{ backgroundColor: 'var(--color-surface)', padding: '1.5rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-sm)' }}>
                <h3 style={{ borderBottom: '2px solid var(--color-border)', paddingBottom: '0.5rem', color: 'var(--color-primary)', marginBottom: '1.25rem' }}>Available Repair Requests</h3>
                {repairJobs.length === 0 ? (
                  <div className="empty-state" style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--color-text-muted)' }}>
                    <span style={{ fontSize: '2rem', display: 'block', marginBottom: '0.5rem' }}>☕</span>
                    No pending repair jobs at the moment.
                  </div>
                ) : (
                  <ul className="job-list" style={{ listStyle: 'none', padding: '0', display: 'grid', gap: '1rem' }}>
                    {repairJobs.map((j) => (
                      <li key={j.id} className="marketplace-item-card" style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '1.25rem', backgroundColor: 'var(--color-background)', transition: 'var(--transition-smooth)' }}>
                        <p style={{ margin: '0 0 0.5rem 0', fontWeight: '600', color: 'var(--color-text-primary)' }}>{j.description}</p>
                        <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: '0 0 1rem 0' }}>
                          Requester: {j.userEmail} · Service Type: {j.serviceType}
                        </p>
                        <button 
                          type="button" 
                          onClick={() => handleAcceptRepair(j.id)} 
                          className="btn-lg btn-primary"
                          style={{ padding: '0.5rem 1rem', width: '100%', justifyContent: 'center', borderRadius: 'var(--radius-xs)', fontSize: '0.85rem' }}
                        >
                          Accept Ticket & Quote
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* My Active Repair Tickets */}
              <section className="section" style={{ backgroundColor: 'var(--color-surface)', padding: '1.5rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-sm)' }}>
                <h3 style={{ borderBottom: '2px solid var(--color-border)', paddingBottom: '0.5rem', color: 'var(--color-primary)', marginBottom: '1.25rem' }}>My Active Jobs</h3>
                {myRepair.length === 0 ? (
                  <div className="empty-state" style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--color-text-muted)' }}>
                    You haven't accepted any repair jobs yet.
                  </div>
                ) : (
                  <ul className="job-list" style={{ listStyle: 'none', padding: '0', display: 'grid', gap: '1rem' }}>
                    {myRepair.map((j) => (
                      <li key={j.id} className="marketplace-item-card" style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '1.25rem' }}>
                        <p style={{ margin: '0 0 0.5rem 0', fontWeight: '600' }}>{j.description}</p>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '0.5rem 0 1rem 0' }}>
                          <span className={getStatusBadge(j.status)}>{j.status}</span>
                          <span style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', fontWeight: '600' }}>Quote: ₹{j.estimatedCost}</span>
                        </div>
                        
                        <div className="status-actions" style={{ display: 'flex', gap: '0.5rem' }}>
                          {j.status === 'ACCEPTED' && (
                            <button 
                              type="button" 
                              onClick={() => handleUpdateRepairStatus(j.id, 'IN_PROGRESS')} 
                              className="btn-lg btn-secondary"
                              style={{ width: '100%', justifyContent: 'center', padding: '0.5rem', borderRadius: 'var(--radius-xs)', fontSize: '0.8rem' }}
                            >
                              Start Repair Work
                            </button>
                          )}
                          {(j.status === 'ACCEPTED' || j.status === 'IN_PROGRESS') && (
                            <button 
                              type="button" 
                              onClick={() => handleUpdateRepairStatus(j.id, 'COMPLETED')} 
                              className="btn-lg btn-primary"
                              style={{ width: '100%', justifyContent: 'center', padding: '0.5rem', borderRadius: 'var(--radius-xs)', fontSize: '0.8rem' }}
                            >
                              Mark Completed
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}

          {/* Tab Content: RECYCLE */}
          {activeTab === 'recycle' && (
            <div className="worker-section-grid" style={{ display: 'grid', gap: '2rem', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
              {/* Available Recycle Collections */}
              <section className="section" style={{ backgroundColor: 'var(--color-surface)', padding: '1.5rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-sm)' }}>
                <h3 style={{ borderBottom: '2px solid var(--color-border)', paddingBottom: '0.5rem', color: 'var(--color-primary)', marginBottom: '1.25rem' }}>Available Collections</h3>
                {recycleJobs.length === 0 ? (
                  <div className="empty-state" style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--color-text-muted)' }}>
                    <span style={{ fontSize: '2rem', display: 'block', marginBottom: '0.5rem' }}>☕</span>
                    No pending recycle requests at this time.
                  </div>
                ) : (
                  <ul className="job-list" style={{ listStyle: 'none', padding: '0', display: 'grid', gap: '1rem' }}>
                    {recycleJobs.map((j) => (
                      <li key={j.id} className="marketplace-item-card" style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '1.25rem', backgroundColor: 'var(--color-background)', transition: 'var(--transition-smooth)' }}>
                        <p style={{ margin: '0 0 0.5rem 0', fontWeight: '600' }}>{j.description}</p>
                        <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: '0 0 1rem 0' }}>
                          Material: {j.materialType || 'Other'} · Preference: {j.userChoice === 'RECEIVE_ESTIMATED_VALUE' ? `Payout (₹${j.estimatedValue})` : 'Responsible Recycle'}
                        </p>
                        <button 
                          type="button" 
                          onClick={() => handleAcceptRecycle(j.id)} 
                          className="btn-lg btn-primary"
                          style={{ padding: '0.5rem 1rem', width: '100%', justifyContent: 'center', borderRadius: 'var(--radius-xs)', fontSize: '0.85rem' }}
                        >
                          Accept Collection Job
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* My Active Recycle Collections */}
              <section className="section" style={{ backgroundColor: 'var(--color-surface)', padding: '1.5rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-sm)' }}>
                <h3 style={{ borderBottom: '2px solid var(--color-border)', paddingBottom: '0.5rem', color: 'var(--color-primary)', marginBottom: '1.25rem' }}>My Assigned Collections</h3>
                {myRecycle.length === 0 ? (
                  <div className="empty-state" style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--color-text-muted)' }}>
                    You haven't accepted any recycling collections.
                  </div>
                ) : (
                  <ul className="job-list" style={{ listStyle: 'none', padding: '0', display: 'grid', gap: '1rem' }}>
                    {myRecycle.map((j) => (
                      <li key={j.id} className="marketplace-item-card" style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '1.25rem' }}>
                        <p style={{ margin: '0 0 0.5rem 0', fontWeight: '600' }}>{j.description}</p>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '0.5rem 0 1rem 0' }}>
                          <span className={getStatusBadge(j.status)}>{j.status}</span>
                          {j.userChoice === 'RECEIVE_ESTIMATED_VALUE' && (
                            <span style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', fontWeight: '600' }}>Payout: ₹{j.estimatedValue}</span>
                          )}
                        </div>
                        
                        <div className="status-actions" style={{ display: 'flex', gap: '0.5rem', flexDirection: 'column' }}>
                          {j.status === 'ACCEPTED' && (
                            <button 
                              type="button" 
                              onClick={() => handleUpdateRecycleStatus(j.id, 'COLLECTED')} 
                              className="btn-lg btn-secondary"
                              style={{ width: '100%', justifyContent: 'center', padding: '0.5rem', borderRadius: 'var(--radius-xs)', fontSize: '0.8rem' }}
                            >
                              🚚 Mark as Collected
                            </button>
                          )}
                          {j.status === 'COLLECTED' && (
                            <button 
                              type="button" 
                              onClick={() => handleUpdateRecycleStatus(j.id, 'PROCESSING')} 
                              className="btn-lg btn-secondary"
                              style={{ width: '100%', justifyContent: 'center', padding: '0.5rem', borderRadius: 'var(--radius-xs)', fontSize: '0.8rem' }}
                            >
                              ⚙️ Mark as Processing
                            </button>
                          )}
                          {(j.status === 'ACCEPTED' || j.status === 'COLLECTED' || j.status === 'PROCESSING') && (
                            <button 
                              type="button" 
                              onClick={() => handleUpdateRecycleStatus(j.id, 'COMPLETED')} 
                              className="btn-lg btn-primary"
                              style={{ width: '100%', justifyContent: 'center', padding: '0.5rem', borderRadius: 'var(--radius-xs)', fontSize: '0.8rem' }}
                            >
                              ✅ Mark Job Completed
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
