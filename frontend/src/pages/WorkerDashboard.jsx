import { useState, useEffect } from 'react';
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

export default function WorkerDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  
  // Jobs lists
  const [repairJobs, setRepairJobs] = useState([]);
  const [recycleJobs, setRecycleJobs] = useState([]);
  const [myRepair, setMyRepair] = useState([]);
  const [myRecycle, setMyRecycle] = useState([]);
  
  const [activeTab, setActiveTab] = useState('repair');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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
    setLoading(true);
    setError('');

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
      })
      .catch((err) => {
        setError(err.message || 'Failed to sync job queues.');
      })
      .finally(() => {
        setLoading(false);
      });
  }

  // Periodic polling every 5 seconds
  useEffect(() => {
    loadAllJobs();
    const interval = setInterval(loadAllJobs, 5000);
    return () => clearInterval(interval);
  }, [user]);

  function handleLogout() {
    localStorage.removeItem('reloop_user');
    navigate('/login');
  }

  async function handleAcceptRepair(id) {
    setError('');
    try {
      await acceptRepairRequest(id);
      loadAllJobs();
    } catch (err) {
      setError(err.message || 'Failed to accept repair ticket.');
    }
  }

  async function handleAcceptRecycle(id) {
    setError('');
    try {
      await acceptRecycleRequest(id);
      loadAllJobs();
    } catch (err) {
      setError(err.message || 'Failed to accept recycling ticket.');
    }
  }

  async function handleUpdateRepairStatus(id, status) {
    setError('');
    try {
      await updateRepairStatus(id, status);
      loadAllJobs();
    } catch (err) {
      setError(err.message || 'Failed to update repair progress.');
    }
  }

  async function handleUpdateRecycleStatus(id, status) {
    setError('');
    try {
      await updateRecycleStatus(id, status);
      loadAllJobs();
    } catch (err) {
      setError(err.message || 'Failed to update recycling progress.');
    }
  }

  return (
    <div className="worker-dashboard">
      <header className="dashboard-header">
        <div className="header-brand">
          <span className="brand-logo-icon">🔧</span>
          <h1>Reloop Plus – Service Panel</h1>
        </div>
        <div className="header-actions">
          <span className="user-email">{user?.email} (Worker)</span>
          <button type="button" className="logout-btn" onClick={handleLogout}>Log out</button>
        </div>
      </header>

      <main className="dashboard-main">
        {error && <div className="error-message" style={{ color: 'var(--color-danger)', backgroundColor: 'rgba(158, 42, 43, 0.1)', padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem' }}>{error}</div>}

        <div className="dashboard-tabs">
          <button type="button" className={`tab-button ${activeTab === 'repair' ? 'active' : ''}`} onClick={() => setActiveTab('repair')}>
            🔧 Repair Tickets ({repairJobs.length + myRepair.length})
          </button>
          <button type="button" className={`tab-button ${activeTab === 'recycle' ? 'active' : ''}`} onClick={() => setActiveTab('recycle')}>
            ♻️ Recycling Collections ({recycleJobs.length + myRecycle.length})
          </button>
        </div>

        {/* Tab: REPAIR */}
        {activeTab === 'repair' && (
          <div className="worker-section-grid" style={{ display: 'grid', gap: '2rem', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', marginTop: '1.5rem' }}>
            {/* Available Repair Tickets */}
            <section className="section" style={{ backgroundColor: 'var(--color-surface)', padding: '1.5rem', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-sm)', border: '1px solid var(--color-border)' }}>
              <h3 style={{ borderBottom: '2px solid var(--color-border)', paddingBottom: '0.5rem', color: 'var(--color-primary)' }}>Available Repair Jobs</h3>
              {repairJobs.length === 0 ? (
                <p className="muted" style={{ padding: '1rem 0' }}>No pending repair requests.</p>
              ) : (
                <ul className="job-list" style={{ listStyle: 'none', padding: '0', display: 'grid', gap: '1rem' }}>
                  {repairJobs.map((j) => (
                    <li key={j.id} className="job-card" style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '1rem', backgroundColor: 'var(--color-background)' }}>
                      <p style={{ margin: '0 0 0.5rem 0', fontWeight: '600' }}>{j.description}</p>
                      <p className="muted" style={{ fontSize: '0.875rem', margin: '0 0 1rem 0' }}>User: {j.userEmail} · Service: {j.serviceType}</p>
                      <button type="button" onClick={() => handleAcceptRepair(j.id)} style={{ backgroundColor: 'var(--color-primary)', color: 'var(--color-surface)', padding: '0.5rem 1rem', border: 'none', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontWeight: '500' }}>
                        Accept & Quote
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* My Active Repair Tickets */}
            <section className="section" style={{ backgroundColor: 'var(--color-surface)', padding: '1.5rem', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-sm)', border: '1px solid var(--color-border)' }}>
              <h3 style={{ borderBottom: '2px solid var(--color-border)', paddingBottom: '0.5rem', color: 'var(--color-primary)' }}>My Assigned Repair Tickets</h3>
              {myRepair.length === 0 ? (
                <p className="muted" style={{ padding: '1rem 0' }}>None yet.</p>
              ) : (
                <ul className="job-list" style={{ listStyle: 'none', padding: '0', display: 'grid', gap: '1rem' }}>
                  {myRepair.map((j) => (
                    <li key={j.id} className="job-card" style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '1rem' }}>
                      <p style={{ margin: '0 0 0.5rem 0', fontWeight: '600' }}>{j.description}</p>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '0.5rem 0 1rem 0' }}>
                        <span className="status-badge" style={{ backgroundColor: 'var(--color-surface-alt)', color: 'var(--color-primary-light)', padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontWeight: '600' }}>
                          {j.status}
                        </span>
                        <span style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>Quote: ₹{j.estimatedCost}</span>
                      </div>
                      
                      <div className="status-actions" style={{ display: 'flex', gap: '0.5rem' }}>
                        {j.status === 'ACCEPTED' && (
                          <button type="button" onClick={() => handleUpdateRepairStatus(j.id, 'IN_PROGRESS')} style={{ backgroundColor: 'var(--color-secondary)', color: 'var(--color-surface)', border: 'none', padding: '0.4rem 0.8rem', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontSize: '0.875rem' }}>
                            Start Repair
                          </button>
                        )}
                        {(j.status === 'ACCEPTED' || j.status === 'IN_PROGRESS') && (
                          <button type="button" onClick={() => handleUpdateRepairStatus(j.id, 'COMPLETED')} style={{ backgroundColor: 'var(--color-primary)', color: 'var(--color-surface)', border: 'none', padding: '0.4rem 0.8rem', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontSize: '0.875rem', fontWeight: '600' }}>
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

        {/* Tab: RECYCLE */}
        {activeTab === 'recycle' && (
          <div className="worker-section-grid" style={{ display: 'grid', gap: '2rem', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', marginTop: '1.5rem' }}>
            {/* Available Recycle Tickets */}
            <section className="section" style={{ backgroundColor: 'var(--color-surface)', padding: '1.5rem', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-sm)', border: '1px solid var(--color-border)' }}>
              <h3 style={{ borderBottom: '2px solid var(--color-border)', paddingBottom: '0.5rem', color: 'var(--color-primary)' }}>Available Recycling Collections</h3>
              {recycleJobs.length === 0 ? (
                <p className="muted" style={{ padding: '1rem 0' }}>No pending recycle requests.</p>
              ) : (
                <ul className="job-list" style={{ listStyle: 'none', padding: '0', display: 'grid', gap: '1rem' }}>
                  {recycleJobs.map((j) => (
                    <li key={j.id} className="job-card" style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '1rem', backgroundColor: 'var(--color-background)' }}>
                      <p style={{ margin: '0 0 0.5rem 0', fontWeight: '600' }}>{j.description}</p>
                      <p className="muted" style={{ fontSize: '0.875rem', margin: '0 0 1rem 0' }}>
                        Type: {j.materialType || 'Other'} · Preference: {j.userChoice === 'RECEIVE_ESTIMATED_VALUE' ? `Cash Return (Est. ₹${j.estimatedValue})` : 'Responsible Recycle'}
                      </p>
                      <button type="button" onClick={() => handleAcceptRecycle(j.id)} style={{ backgroundColor: 'var(--color-primary)', color: 'var(--color-surface)', padding: '0.5rem 1rem', border: 'none', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontWeight: '500' }}>
                        Accept Job
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* My Active Recycle Tickets */}
            <section className="section" style={{ backgroundColor: 'var(--color-surface)', padding: '1.5rem', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-sm)', border: '1px solid var(--color-border)' }}>
              <h3 style={{ borderBottom: '2px solid var(--color-border)', paddingBottom: '0.5rem', color: 'var(--color-primary)' }}>My Assigned Recycle Tickets</h3>
              {myRecycle.length === 0 ? (
                <p className="muted" style={{ padding: '1rem 0' }}>None yet.</p>
              ) : (
                <ul className="job-list" style={{ listStyle: 'none', padding: '0', display: 'grid', gap: '1rem' }}>
                  {myRecycle.map((j) => (
                    <li key={j.id} className="job-card" style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '1rem' }}>
                      <p style={{ margin: '0 0 0.5rem 0', fontWeight: '600' }}>{j.description}</p>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '0.5rem 0 1rem 0' }}>
                        <span className="status-badge" style={{ backgroundColor: 'var(--color-surface-alt)', color: 'var(--color-primary-light)', padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontWeight: '600' }}>
                          {j.status}
                        </span>
                        {j.userChoice === 'RECEIVE_ESTIMATED_VALUE' && (
                          <span style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', fontWeight: '600' }}>Payout: ₹{j.estimatedValue}</span>
                        )}
                      </div>
                      
                      <div className="status-actions" style={{ display: 'flex', gap: '0.5rem' }}>
                        {j.status === 'ACCEPTED' && (
                          <button type="button" onClick={() => handleUpdateRecycleStatus(j.id, 'COLLECTED')} style={{ backgroundColor: 'var(--color-secondary)', color: 'var(--color-surface)', border: 'none', padding: '0.4rem 0.8rem', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontSize: '0.875rem' }}>
                            Mark Collected
                          </button>
                        )}
                        {j.status === 'COLLECTED' && (
                          <button type="button" onClick={() => handleUpdateRecycleStatus(j.id, 'PROCESSING')} style={{ backgroundColor: 'var(--color-warning)', color: 'var(--color-surface)', border: 'none', padding: '0.4rem 0.8rem', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontSize: '0.875rem' }}>
                            Mark Processing
                          </button>
                        )}
                        {(j.status === 'ACCEPTED' || j.status === 'COLLECTED' || j.status === 'PROCESSING') && (
                          <button type="button" onClick={() => handleUpdateRecycleStatus(j.id, 'COMPLETED')} style={{ backgroundColor: 'var(--color-primary)', color: 'var(--color-surface)', border: 'none', padding: '0.4rem 0.8rem', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontSize: '0.875rem', fontWeight: '600' }}>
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
      </main>
    </div>
  );
}
