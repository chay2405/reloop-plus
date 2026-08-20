import { useState, useEffect } from 'react';
import { getWorkers } from '../api/workers';
import { createRecycleRequest, getRecycleRequests } from '../api/recycle';

export default function RecycleRequest({ user, item, aiResult, onDone }) {
  const [recyclers, setRecyclers] = useState([]);
  const [selectedRecycler, setSelectedRecycler] = useState(null);
  const [description, setDescription] = useState(item?.description || '');
  const [choice, setChoice] = useState('RESPONSIBLE'); // 'RESPONSIBLE' | 'VALUE'
  const [location, setLocation] = useState(user?.address || '');
  const [materialType, setMaterialType] = useState(item?.category || 'Other');
  
  const [myRecycles, setMyRecycles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadRecycleData();
  }, [user]);

  async function loadRecycleData() {
    try {
      setLoading(true);
      const [workersList, requestsList] = await Promise.all([
        getWorkers('RECYCLER'),
        getRecycleRequests({ userId: user.id })
      ]);
      setRecyclers(workersList || []);
      setMyRecycles(requestsList || []);
    } catch (err) {
      console.error('Failed to load recycle info:', err.message);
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
      await createRecycleRequest({
        itemId: item?.itemId || undefined,
        description: description,
        workerId: selectedRecycler || undefined,
        choice,
        location,
        materialType
      });
      
      setSuccess('Recycling request submitted successfully!');
      setDescription('');
      setSelectedRecycler(null);
      
      const requestsList = await getRecycleRequests({ userId: user.id });
      setMyRecycles(requestsList || []);
    } catch (err) {
      setError(err.message || 'Failed to submit recycling request.');
    } finally {
      setLoading(false);
    }
  }

  function getTimelineStepClass(currentStatus, targetStep) {
    // Map status timeline stages
    // Collection -> ACCEPTED / COLLECTED
    // Sorting -> COLLECTED / PROCESSING
    // Processing -> PROCESSING
    // Material Recovery -> COMPLETED
    if (targetStep === 'Collection') {
      return ['ACCEPTED', 'COLLECTED', 'PROCESSING', 'COMPLETED'].includes(currentStatus) ? 'timeline-step active' : 'timeline-step';
    }
    if (targetStep === 'Sorting') {
      return ['COLLECTED', 'PROCESSING', 'COMPLETED'].includes(currentStatus) ? 'timeline-step active' : 'timeline-step';
    }
    if (targetStep === 'Processing') {
      return ['PROCESSING', 'COMPLETED'].includes(currentStatus) ? 'timeline-step active' : 'timeline-step';
    }
    if (targetStep === 'Material Recovery') {
      return currentStatus === 'COMPLETED' ? 'timeline-step active' : 'timeline-step';
    }
    return 'timeline-step';
  }

  return (
    <div className="recycle-request-panel animate-fade-in" style={{ display: 'grid', gap: '2rem', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
      
      {/* Column 1: Submit Request */}
      <section className="section" style={{ backgroundColor: 'var(--color-surface)', padding: '1.5rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-sm)' }}>
        <h2 style={{ color: 'var(--color-primary)', borderBottom: '2px solid var(--color-border)', paddingBottom: '0.5rem', marginBottom: '1.25rem' }}>♻️ Recycle Responsibly</h2>
        
        {error && <div className="status-badge status-rejected" style={{ display: 'block', padding: '0.75rem', marginBottom: '1.25rem', textTransform: 'none', letterSpacing: 'normal', borderRadius: 'var(--radius-md)' }}>{error}</div>}
        {success && <div className="status-badge status-completed" style={{ display: 'block', padding: '0.75rem', marginBottom: '1.25rem', textTransform: 'none', letterSpacing: 'normal', borderRadius: 'var(--radius-md)' }}>{success}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <div className="form-group">
            <label>Item Description</label>
            <textarea
              placeholder="Describe the e-waste, plastics, metal, or other scrap items..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              required
            />
          </div>

          <div className="form-group">
            <label>Select Recycler</label>
            <select
              value={selectedRecycler || ''}
              onChange={(e) => setSelectedRecycler(e.target.value || null)}
            >
              <option value="">— Select Available Center (Optional) —</option>
              {recyclers.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.name} - Rating: {r.rating}⭐ - Materials: {r.acceptedMaterials} - Est: ₹{r.estimatedValue}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label>Material Type</label>
              <select
                value={materialType}
                onChange={(e) => setMaterialType(e.target.value)}
              >
                <option value="E-Waste">E-Waste</option>
                <option value="Plastics">Plastics</option>
                <option value="Furniture">Furniture</option>
                <option value="Appliances">Appliances</option>
                <option value="Other">Other</option>
              </select>
            </div>
            
            <div className="form-group">
              <label>Collection Address</label>
              <input
                type="text"
                placeholder="e.g. Earthy Lane"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
          </div>

          <div style={{ margin: '0.75rem 0', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontWeight: '600', fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>Recycling Option</span>
            <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.9rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontWeight: '500' }}>
                <input
                  type="radio"
                  name="choice"
                  value="RESPONSIBLE"
                  checked={choice === 'RESPONSIBLE'}
                  onChange={() => setChoice('RESPONSIBLE')}
                />
                Recycle Responsibly
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontWeight: '500' }}>
                <input
                  type="radio"
                  name="choice"
                  value="VALUE"
                  checked={choice === 'VALUE'}
                  onChange={() => setChoice('VALUE')}
                />
                Receive Cash Payout (Est)
              </label>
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
              {loading ? 'Submitting…' : 'Submit Recycle Request'}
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

      {/* Column 2: Visual Journey Timelines */}
      <section className="section" style={{ backgroundColor: 'var(--color-surface)', padding: '1.5rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-sm)' }}>
        <h2 style={{ color: 'var(--color-primary)', borderBottom: '2px solid var(--color-border)', paddingBottom: '0.5rem', marginBottom: '1.25rem' }}>♻️ Circular Journey Tracker</h2>
        {myRecycles.length === 0 ? (
          <div className="empty-state" style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--color-text-muted)' }}>
            No active recycle collections history.
          </div>
        ) : (
          <ul style={{ listStyle: 'none', padding: '0', display: 'grid', gap: '1.5rem' }}>
            {myRecycles.map((rec) => (
              <li key={rec.id} style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: '1.25rem', backgroundColor: 'var(--color-background)' }}>
                <p style={{ margin: '0 0 0.25rem 0', fontWeight: '600', fontSize: '1rem' }}>{rec.description}</p>
                <p style={{ margin: '0 0 1.25rem 0', fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
                  Recycler Center: {rec.workerName || 'Awaiting Recycler'} {rec.userChoice === 'RECEIVE_ESTIMATED_VALUE' && `· Cash Back: ₹${rec.estimatedValue}`}
                </p>

                {/* Circular Journey Timeline */}
                <div className="timeline-stepper">
                  <div className="timeline-line"></div>
                  
                  <div className={getTimelineStepClass(rec.status, 'Collection')}>
                    <span className="timeline-dot">1</span>
                    <span style={{ fontWeight: '600' }}>Collection</span>
                  </div>
                  
                  <div className={getTimelineStepClass(rec.status, 'Sorting')}>
                    <span className="timeline-dot">2</span>
                    <span style={{ fontWeight: '600' }}>Sorting</span>
                  </div>
                  
                  <div className={getTimelineStepClass(rec.status, 'Processing')}>
                    <span className="timeline-dot">3</span>
                    <span style={{ fontWeight: '600' }}>Processing</span>
                  </div>
                  
                  <div className={getTimelineStepClass(rec.status, 'Material Recovery')}>
                    <span className="timeline-dot">4</span>
                    <span style={{ fontWeight: '600' }}>Recovery</span>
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
