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
      return ['ACCEPTED', 'COLLECTED', 'PROCESSING', 'COMPLETED'].includes(currentStatus) ? 'step-active' : 'step-pending';
    }
    if (targetStep === 'Sorting') {
      return ['COLLECTED', 'PROCESSING', 'COMPLETED'].includes(currentStatus) ? 'step-active' : 'step-pending';
    }
    if (targetStep === 'Processing') {
      return ['PROCESSING', 'COMPLETED'].includes(currentStatus) ? 'step-active' : 'step-pending';
    }
    if (targetStep === 'Material Recovery') {
      return currentStatus === 'COMPLETED' ? 'step-active' : 'step-pending';
    }
    return 'step-pending';
  }

  return (
    <div className="recycle-request-panel" style={{ display: 'grid', gap: '2rem', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
      
      {/* Column 1: Submit Request */}
      <section className="section" style={{ backgroundColor: 'var(--color-surface)', padding: '1.5rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-sm)' }}>
        <h2 style={{ color: 'var(--color-primary)', borderBottom: '2px solid var(--color-border)', paddingBottom: '0.5rem', marginBottom: '1rem' }}>♻️ Recycle Responsibly</h2>
        
        {error && <div className="error-message" style={{ color: 'var(--color-danger)', backgroundColor: 'rgba(158, 42, 43, 0.1)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', marginBottom: '1rem' }}>{error}</div>}
        {success && <div className="success-message" style={{ color: 'var(--color-primary-light)', backgroundColor: 'var(--color-surface-alt)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', marginBottom: '1rem' }}>{success}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1rem' }}>
          <label style={{ display: 'grid', gap: '0.5rem', fontWeight: '500' }}>
            Item Description
            <textarea
              placeholder="Describe the e-waste, plastics, metal, or other scrap items..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              required
              style={{ padding: '0.5rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', outline: 'none', resize: 'vertical' }}
            />
          </label>

          <label style={{ display: 'grid', gap: '0.5rem', fontWeight: '500' }}>
            Select Recycler
            <select
              value={selectedRecycler || ''}
              onChange={(e) => setSelectedRecycler(e.target.value || null)}
              style={{ padding: '0.5rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', outline: 'none', backgroundColor: 'var(--color-surface)' }}
            >
              <option value="">— Select Available Center (Optional) —</option>
              {recyclers.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.name} - Rating: {r.rating}⭐ - Materials: {r.acceptedMaterials} - Est: ₹{r.estimatedValue}
                </option>
              ))}
            </select>
          </label>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <label style={{ display: 'grid', gap: '0.5rem', fontWeight: '500' }}>
              Material Type
              <select
                value={materialType}
                onChange={(e) => setMaterialType(e.target.value)}
                style={{ padding: '0.5rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', outline: 'none', backgroundColor: 'var(--color-surface)' }}
              >
                <option value="E-Waste">E-Waste</option>
                <option value="Plastics">Plastics</option>
                <option value="Furniture">Furniture</option>
                <option value="Appliances">Appliances</option>
                <option value="Other">Other</option>
              </select>
            </label>
            
            <label style={{ display: 'grid', gap: '0.5rem', fontWeight: '500' }}>
              Collection Address
              <input
                type="text"
                placeholder="e.g. Earthy Lane"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                style={{ padding: '0.5rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', outline: 'none' }}
              />
            </label>
          </div>

          <div style={{ margin: '0.5rem 0', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontWeight: '500', fontSize: '0.9rem' }}>Recycling Option</span>
            <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.9rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="choice"
                  value="RESPONSIBLE"
                  checked={choice === 'RESPONSIBLE'}
                  onChange={() => setChoice('RESPONSIBLE')}
                />
                Recycle Responsibly
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="choice"
                  value="VALUE"
                  checked={choice === 'VALUE'}
                  onChange={() => setChoice('VALUE')}
                />
                Receive Cash Return (Est. Payout)
              </label>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
            <button type="submit" disabled={loading} style={{ backgroundColor: 'var(--color-primary)', color: 'var(--color-surface)', border: 'none', padding: '0.6rem 1.2rem', borderRadius: 'var(--radius-md)', fontWeight: '600', cursor: 'pointer', flex: '1' }}>
              {loading ? 'Submitting…' : 'Submit Recycle Request'}
            </button>
            {item && (
              <button type="button" onClick={onDone} style={{ backgroundColor: 'none', border: '1px solid var(--color-border)', color: 'var(--color-text-secondary)', padding: '0.6rem 1.2rem', borderRadius: 'var(--radius-md)', cursor: 'pointer' }}>
                Back
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Column 2: Visual Journey Timelines */}
      <section className="section" style={{ backgroundColor: 'var(--color-surface)', padding: '1.5rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-sm)' }}>
        <h2 style={{ color: 'var(--color-primary)', borderBottom: '2px solid var(--color-border)', paddingBottom: '0.5rem', marginBottom: '1rem' }}>♻️ Circular Journey Tracker</h2>
        {myRecycles.length === 0 ? (
          <p className="muted" style={{ padding: '1rem 0' }}>No active recycle collections history.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: '0', display: 'grid', gap: '1.5rem' }}>
            {myRecycles.map((rec) => (
              <li key={rec.id} style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: '1.25rem', backgroundColor: 'var(--color-background)' }}>
                <p style={{ margin: '0 0 0.25rem 0', fontWeight: '600', fontSize: '1rem' }}>{rec.description}</p>
                <p style={{ margin: '0 0 1rem 0', fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
                  Recycler Center: {rec.workerName || 'Awaiting Recycler'} {rec.userChoice === 'RECEIVE_ESTIMATED_VALUE' && `· Cash Back: ₹${rec.estimatedValue}`}
                </p>

                {/* Circular Journey Timeline */}
                <div className="recycle-timeline" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem', flex: '1', zIndex: '1' }}>
                    <span style={{ fontSize: '1.25rem' }}>🚚</span>
                    <span className={getTimelineStepClass(rec.status, 'Collection')} style={{ fontWeight: '600' }}>Collection</span>
                  </div>
                  <div style={{ flex: '1', height: '2px', backgroundColor: 'var(--color-border)', margin: '0 -0.5rem', transform: 'translateY(-10px)' }}></div>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem', flex: '1', zIndex: '1' }}>
                    <span style={{ fontSize: '1.25rem' }}>🔍</span>
                    <span className={getTimelineStepClass(rec.status, 'Sorting')} style={{ fontWeight: '600' }}>Sorting</span>
                  </div>
                  <div style={{ flex: '1', height: '2px', backgroundColor: 'var(--color-border)', margin: '0 -0.5rem', transform: 'translateY(-10px)' }}></div>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem', flex: '1', zIndex: '1' }}>
                    <span style={{ fontSize: '1.25rem' }}>🔥</span>
                    <span className={getTimelineStepClass(rec.status, 'Processing')} style={{ fontWeight: '600' }}>Processing</span>
                  </div>
                  <div style={{ flex: '1', height: '2px', backgroundColor: 'var(--color-border)', margin: '0 -0.5rem', transform: 'translateY(-10px)' }}></div>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem', flex: '1', zIndex: '1' }}>
                    <span style={{ fontSize: '1.25rem' }}>🌱</span>
                    <span className={getTimelineStepClass(rec.status, 'Material Recovery')} style={{ fontWeight: '600' }}>Recovery</span>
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
