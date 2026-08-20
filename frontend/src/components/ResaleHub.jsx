import { useState } from 'react';
import { listResaleItem } from '../api/resale';

export default function ResaleHub({ user, item, aiResult, onDone }) {
  const [title, setTitle] = useState(item?.title || '');
  const [description, setDescription] = useState(item?.description || '');
  const [minimumBid, setMinimumBid] = useState('');
  const [category, setCategory] = useState(item?.category || 'Furniture');
  const [condition, setCondition] = useState(item?.condition || 'Good');
  
  const [listed, setListed] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!description.trim() || !minimumBid) {
      setError('Description and minimum bid are required.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const data = await listResaleItem({
        itemId: item?.itemId || undefined,
        title: title || 'Resale Listing',
        description: description,
        minimumBid: parseFloat(minimumBid),
        category,
        condition
      });
      setListed(data);
    } catch (err) {
      setError(err.message || 'Failed to list item on marketplace.');
    } finally {
      setLoading(false);
    }
  }

  if (listed) {
    return (
      <div className="resale-hub-success" style={{ backgroundColor: 'var(--color-surface)', padding: '2rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-md)', textAlign: 'center' }}>
        <span style={{ fontSize: '3rem' }}>🎉</span>
        <h2 style={{ color: 'var(--color-primary)', marginTop: '1rem' }}>Resale Listing Created!</h2>
        <p className="item-desc" style={{ fontStyle: 'italic', color: 'var(--color-text-secondary)', margin: '1rem 0' }}>"{listed.description}"</p>
        <p>Your item is now active on the global marketplace. Other users can place bids. You can manage offers in the <strong>Resale Hub</strong> tab.</p>
        <button type="button" onClick={onDone} style={{ backgroundColor: 'var(--color-primary)', color: 'var(--color-surface)', border: 'none', padding: '0.75rem 1.5rem', borderRadius: 'var(--radius-md)', fontWeight: '600', cursor: 'pointer', marginTop: '1.5rem' }}>
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="resale-hub-form" style={{ backgroundColor: 'var(--color-surface)', padding: '2rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-md)' }}>
      <h2 style={{ color: 'var(--color-primary)', marginBottom: '0.5rem' }}>List Product for Resale</h2>
      <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>Describe your listing and set a minimum bid for prospective buyers.</p>
      
      {error && <div className="error-message" style={{ color: 'var(--color-danger)', backgroundColor: 'rgba(158, 42, 43, 0.1)', padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem' }}>{error}</div>}

      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1.25rem' }}>
        <label style={{ display: 'grid', gap: '0.5rem', fontWeight: '500' }}>
          Listing Title (Required)
          <input
            type="text"
            placeholder="e.g. Vintage Wooden Chair"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            style={{ padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', outline: 'none' }}
          />
        </label>

        <label style={{ display: 'grid', gap: '0.5rem', fontWeight: '500' }}>
          Listing Description (Required)
          <textarea
            placeholder="Describe the item's features, usability, and defects..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            required
            style={{ padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', outline: 'none', resize: 'vertical' }}
          />
        </label>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
          <label style={{ display: 'grid', gap: '0.5rem', fontWeight: '500' }}>
            Minimum Bid (₹ - Required)
            <input
              type="number"
              placeholder="e.g. 2500"
              value={minimumBid}
              onChange={(e) => setMinimumBid(e.target.value)}
              required
              min="0"
              style={{ padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', outline: 'none' }}
            />
          </label>

          <label style={{ display: 'grid', gap: '0.5rem', fontWeight: '500' }}>
            Category
            <select 
              value={category} 
              onChange={(e) => setCategory(e.target.value)}
              style={{ padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', outline: 'none', backgroundColor: 'var(--color-surface)' }}
            >
              <option value="Furniture">Furniture</option>
              <option value="Electronics">Electronics</option>
              <option value="Appliances">Appliances</option>
              <option value="Clothing">Clothing</option>
              <option value="Other">Other</option>
            </select>
          </label>

          <label style={{ display: 'grid', gap: '0.5rem', fontWeight: '500' }}>
            Condition
            <select 
              value={condition} 
              onChange={(e) => setCondition(e.target.value)}
              style={{ padding: '0.6rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', outline: 'none', backgroundColor: 'var(--color-surface)' }}
            >
              <option value="Like new">Like new</option>
              <option value="Good">Good</option>
              <option value="Fair">Fair</option>
              <option value="Poor">Poor</option>
              <option value="Broken">Broken</option>
            </select>
          </label>
        </div>

        <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
          <button 
            type="submit" 
            disabled={loading}
            style={{ backgroundColor: 'var(--color-primary)', color: 'var(--color-surface)', border: 'none', padding: '0.75rem 1.5rem', borderRadius: 'var(--radius-md)', fontWeight: '600', cursor: 'pointer', flex: '1' }}
          >
            {loading ? 'Submitting Listing…' : 'Publish Listing'}
          </button>
          
          <button 
            type="button" 
            onClick={onDone}
            style={{ backgroundColor: 'none', border: '1px solid var(--color-border)', color: 'var(--color-text-secondary)', padding: '0.75rem 1.5rem', borderRadius: 'var(--radius-md)', fontWeight: '600', cursor: 'pointer' }}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
