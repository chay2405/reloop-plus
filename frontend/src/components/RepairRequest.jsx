import { useState, useEffect } from 'react';
import { getWorkers } from '../api/workers';
import { createRepairRequest, getRepairRequests } from '../api/repair';

export default function RepairRequest({ user, item, aiResult, onDone }) {
  const [repairers, setRepairers] = useState([]);
  const [selectedRepairer, setSelectedRepairer] = useState(null);
  const [description, setDescription] = useState(item?.description || '');
  const [serviceType, setServiceType] = useState('ON_SITE');
  const [location, setLocation] = useState(user?.address || '');
  
  const [myRepairs, setMyRepairs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Load available repairers and user's requests
  useEffect(() => {
    loadRepairData();
  }, [user]);

  async function loadRepairData() {
    try {
      setLoading(true);
      const [workersList, requestsList] = await Promise.all([
        getWorkers('REPAIRER'),
        getRepairRequests({ userId: user.id })
      ]);
      setRepairers(workersList || []);
      setMyRepairs(requestsList || []);
    } catch (err) {
      console.error('Failed to load repair info:', err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!description.trim()) {
      setError('Description is required.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await createRepairRequest({
        itemId: item?.itemId || undefined,
        description: description,
        workerId: selectedRepairer || undefined,
        serviceType,
        location
      });
      
      setSuccess('Repair request created successfully!');
      setDescription('');
      setSelectedRepairer(null);
      
      // Reload timeline list
      const requestsList = await getRepairRequests({ userId: user.id });
      setMyRepairs(requestsList || []);
    } catch (err) {
      setError(err.message || 'Failed to submit repair request.');
    } finally {
      setLoading(false);
    }
  }

  function getTimelineStepClass(currentStatus, targetStatus) {
    const stepsOrder = ['PENDING', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED'];
    const currentIndex = stepsOrder.indexOf(currentStatus);
    const targetIndex = stepsOrder.indexOf(targetStatus);
    
    if (currentIndex >= targetIndex) return 'timeline-step active';
    return 'timeline-step';
  }

  return (
    <div className="repair-request-panel animate-fade-in" style={{ display: 'grid', gap: '2rem', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
      
      {/* Column 1: Submit Repair Ticket */}
      <section className="section" style={{ backgroundColor: 'var(--color-surface)', padding: '1.5rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-sm)' }}>
        <h2 style={{ color: 'var(--color-primary)', borderBottom: '2px solid var(--color-border)', paddingBottom: '0.5rem', marginBottom: '1.25rem' }}>🔧 Request Repair Service</h2>
        
        {error && <div className="status-badge status-rejected" style={{ display: 'block', padding: '0.75rem', marginBottom: '1.25rem', textTransform: 'none', letterSpacing: 'normal', borderRadius: 'var(--radius-md)' }}>{error}</div>}
        {success && <div className="status-badge status-completed" style={{ display: 'block', padding: '0.75rem', marginBottom: '1.25rem', textTransform: 'none', letterSpacing: 'normal', borderRadius: 'var(--radius-md)' }}>{success}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <div className="form-group">
            <label>Problem Description</label>
            <textarea
              placeholder="Describe what is broken and needs to be fixed..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              required
            />
          </div>

          <div className="form-group">
            <label>Choose a Repairer</label>
            <select
              value={selectedRepairer || ''}
              onChange={(e) => setSelectedRepairer(e.target.value || null)}
            >
              <option value="">— Select Available Worker (Optional) —</option>
              {repairers.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.name} ({r.specialization || 'General'}) - Rating: {r.rating}⭐ - Est: ₹{r.estimatedCost}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label>Service Type</label>
              <select
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
              >
                <option value="ON_SITE">At My Home (On-Site)</option>
                <option value="WORKSHOP">Drop at Workshop</option>
              </select>
            </div>
            
            <div className="form-group">
              <label>Your Location</label>
              <input
                type="text"
                placeholder="e.g. Earthy Lane"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
            <button 
              type="submit" 
              disabled={loading} 
              className="btn-lg btn-primary"
              style={{ flex: '1', justifyContent: 'center' }}
            >
              {loading ? <span className="spinner"></span> : null}
              {loading ? 'Submitting…' : 'Submit Repair Request'}
            </button>
            {item && (
              <button 
                type="button" 
                onClick={onDone} 
                className="btn-lg btn-secondary"
                style={{ justifyContent: 'center' }}
              >
                Back
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Column 2: Status Timelines */}
      <section className="section" style={{ backgroundColor: 'var(--color-surface)', padding: '1.5rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-sm)' }}>
        <h2 style={{ color: 'var(--color-primary)', borderBottom: '2px solid var(--color-border)', paddingBottom: '0.5rem', marginBottom: '1.25rem' }}>🔧 Repair Status Timeline</h2>
        {myRepairs.length === 0 ? (
          <div className="empty-state" style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--color-text-muted)' }}>
            No active repair request history.
          </div>
        ) : (
          <ul style={{ listStyle: 'none', padding: '0', display: 'grid', gap: '1.5rem' }}>
            {myRepairs.map((rep) => (
              <li key={rep.id} style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: '1.25rem', backgroundColor: 'var(--color-background)' }}>
                <p style={{ margin: '0 0 0.25rem 0', fontWeight: '600', fontSize: '1rem' }}>{rep.description}</p>
                <p style={{ margin: '0 0 1.25rem 0', fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
                  Assigned Worker: {rep.workerName || 'Waiting to be accepted'} {rep.estimatedCost > 0 && `· Cost: ₹${rep.estimatedCost}`}
                </p>

                {/* Timeline UI */}
                <div className="timeline-stepper">
                  <div className="timeline-line"></div>
                  
                  <div className={getTimelineStepClass(rep.status, 'PENDING')}>
                    <span className="timeline-dot">1</span>
                    <span style={{ fontWeight: '600' }}>Requested</span>
                  </div>
                  
                  <div className={getTimelineStepClass(rep.status, 'ACCEPTED')}>
                    <span className="timeline-dot">2</span>
                    <span style={{ fontWeight: '600' }}>Accepted</span>
                  </div>
                  
                  <div className={getTimelineStepClass(rep.status, 'IN_PROGRESS')}>
                    <span className="timeline-dot">3</span>
                    <span style={{ fontWeight: '600' }}>In Progress</span>
                  </div>
                  
                  <div className={getTimelineStepClass(rep.status, 'COMPLETED')}>
                    <span className="timeline-dot">4</span>
                    <span style={{ fontWeight: '600' }}>Completed</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
