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
    
    if (currentIndex >= targetIndex) return 'step-active';
    return 'step-pending';
  }

  return (
    <div className="repair-request-panel" style={{ display: 'grid', gap: '2rem', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
      
      {/* Column 1: Submit Repair Ticket */}
      <section className="section" style={{ backgroundColor: 'var(--color-surface)', padding: '1.5rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-sm)' }}>
        <h2 style={{ color: 'var(--color-primary)', borderBottom: '2px solid var(--color-border)', paddingBottom: '0.5rem', marginBottom: '1rem' }}>🔧 Request Repair Service</h2>
        
        {error && <div className="error-message" style={{ color: 'var(--color-danger)', backgroundColor: 'rgba(158, 42, 43, 0.1)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', marginBottom: '1rem' }}>{error}</div>}
        {success && <div className="success-message" style={{ color: 'var(--color-primary-light)', backgroundColor: 'var(--color-surface-alt)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', marginBottom: '1rem' }}>{success}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1rem' }}>
          <label style={{ display: 'grid', gap: '0.5rem', fontWeight: '500' }}>
            Problem Description
            <textarea
              placeholder="Describe what is broken and needs to be fixed..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              required
              style={{ padding: '0.5rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', outline: 'none', resize: 'vertical' }}
            />
          </label>

          <label style={{ display: 'grid', gap: '0.5rem', fontWeight: '500' }}>
            Choose a Repairer
            <select
              value={selectedRepairer || ''}
              onChange={(e) => setSelectedRepairer(e.target.value || null)}
              style={{ padding: '0.5rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', outline: 'none', backgroundColor: 'var(--color-surface)' }}
            >
              <option value="">— Select Available Worker (Optional) —</option>
              {repairers.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.name} ({r.specialization || 'General'}) - Rating: {r.rating}⭐ - Est: ₹{r.estimatedCost}
                </option>
              ))}
            </select>
          </label>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <label style={{ display: 'grid', gap: '0.5rem', fontWeight: '500' }}>
              Service Type
              <select
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
                style={{ padding: '0.5rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', outline: 'none', backgroundColor: 'var(--color-surface)' }}
              >
                <option value="ON_SITE">At My Home (On-Site)</option>
                <option value="WORKSHOP">Drop at Workshop</option>
              </select>
            </label>
            
            <label style={{ display: 'grid', gap: '0.5rem', fontWeight: '500' }}>
              Your Location
              <input
                type="text"
                placeholder="e.g. Earthy Lane"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                style={{ padding: '0.5rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', outline: 'none' }}
              />
            </label>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
            <button type="submit" disabled={loading} style={{ backgroundColor: 'var(--color-primary)', color: 'var(--color-surface)', border: 'none', padding: '0.6rem 1.2rem', borderRadius: 'var(--radius-md)', fontWeight: '600', cursor: 'pointer', flex: '1' }}>
              {loading ? 'Submitting…' : 'Submit Repair Request'}
            </button>
            {item && (
              <button type="button" onClick={onDone} style={{ backgroundColor: 'none', border: '1px solid var(--color-border)', color: 'var(--color-text-secondary)', padding: '0.6rem 1.2rem', borderRadius: 'var(--radius-md)', cursor: 'pointer' }}>
                Back
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Column 2: Status Timelines */}
      <section className="section" style={{ backgroundColor: 'var(--color-surface)', padding: '1.5rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-sm)' }}>
        <h2 style={{ color: 'var(--color-primary)', borderBottom: '2px solid var(--color-border)', paddingBottom: '0.5rem', marginBottom: '1rem' }}>🔧 Repair Status Timeline</h2>
        {myRepairs.length === 0 ? (
          <p className="muted" style={{ padding: '1rem 0' }}>No active repair request history.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: '0', display: 'grid', gap: '1.5rem' }}>
            {myRepairs.map((rep) => (
              <li key={rep.id} style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: '1.25rem', backgroundColor: 'var(--color-background)' }}>
                <p style={{ margin: '0 0 0.25rem 0', fontWeight: '600', fontSize: '1rem' }}>{rep.description}</p>
                <p style={{ margin: '0 0 1rem 0', fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
                  Assigned Worker: {rep.workerName || 'Waiting to be accepted'} {rep.estimatedCost > 0 && `· Cost: ₹${rep.estimatedCost}`}
                </p>

                {/* Timeline UI */}
                <div className="repair-timeline" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', position: 'relative' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem', flex: '1', zIndex: '1' }}>
                    <span style={{ fontSize: '1.25rem' }}>📝</span>
                    <span className={getTimelineStepClass(rep.status, 'PENDING')} style={{ fontWeight: '600' }}>Requested</span>
                  </div>
                  <div style={{ flex: '1', height: '2px', backgroundColor: 'var(--color-border)', margin: '0 -0.5rem', transform: 'translateY(-10px)' }}></div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem', flex: '1', zIndex: '1' }}>
                    <span style={{ fontSize: '1.25rem' }}>🤝</span>
                    <span className={getTimelineStepClass(rep.status, 'ACCEPTED')} style={{ fontWeight: '600' }}>Accepted</span>
                  </div>
                  <div style={{ flex: '1', height: '2px', backgroundColor: 'var(--color-border)', margin: '0 -0.5rem', transform: 'translateY(-10px)' }}></div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem', flex: '1', zIndex: '1' }}>
                    <span style={{ fontSize: '1.25rem' }}>🛠️</span>
                    <span className={getTimelineStepClass(rep.status, 'IN_PROGRESS')} style={{ fontWeight: '600' }}>In Progress</span>
                  </div>
                  <div style={{ flex: '1', height: '2px', backgroundColor: 'var(--color-border)', margin: '0 -0.5rem', transform: 'translateY(-10px)' }}></div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem', flex: '1', zIndex: '1' }}>
                    <span style={{ fontSize: '1.25rem' }}>✅</span>
                    <span className={getTimelineStepClass(rep.status, 'COMPLETED')} style={{ fontWeight: '600' }}>Completed</span>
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
