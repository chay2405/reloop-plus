import { useState, useEffect } from 'react';
import { getHistoryTimeline, getActivityHistory } from '../api/activity';

export default function HistorySection({ user, refreshKey, showFullActivities = false }) {
  const [dataList, setDataList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
  }, [refreshKey, showFullActivities]);

  async function loadData() {
    try {
      setLoading(true);
      setError('');
      if (showFullActivities) {
        const list = await getActivityHistory();
        setDataList(list || []);
      } else {
        const list = await getHistoryTimeline();
        setDataList(list || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to sync histories.');
    } finally {
      setLoading(false);
    }
  }

  function getStatusBadgeClass(status) {
    const statusClasses = {
      'PENDING': 'status-pending',
      'IN_PROGRESS': 'status-in-progress',
      'COLLECTED': 'status-in-progress',
      'PROCESSING': 'status-in-progress',
      'COMPLETED': 'status-completed',
      'ACCEPTED': 'status-accepted',
      'REJECTED': 'status-rejected',
      'SOLD': 'status-sold',
      'AVAILABLE': 'status-accepted'
    };
    return `status-badge ${statusClasses[status] || 'status-pending'}`;
  }

  function getTypeIcon(type) {
    const icons = {
      'RESALE': '🛒',
      'REPAIR': '🔧',
      'RECYCLE': '♻️',
      'AI_RECOMMENDATION': '🤖',
      'BID_PLACED': '💰',
      'BID_ACCEPTED': '🤝'
    };
    return icons[type] || '📦';
  }

  function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  if (loading) {
    return (
      <div className="section-loading" style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
        Loading data...
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-message" style={{ color: 'var(--color-danger)', padding: '1rem', backgroundColor: 'rgba(158, 42, 43, 0.1)', borderRadius: 'var(--radius-md)' }}>
        {error}
      </div>
    );
  }

  // Render Full Activity Logs Mode
  if (showFullActivities) {
    return (
      <div className="history-section">
        <h2 style={{ color: 'var(--color-primary)', borderBottom: '2px solid var(--color-border)', paddingBottom: '0.5rem', marginBottom: '1.5rem' }}>📋 Activity Log Feed</h2>
        {dataList.length === 0 ? (
          <div className="empty-state" style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--color-text-muted)' }}>
            <span style={{ fontSize: '3rem', display: 'block', marginBottom: '1rem' }}>📋</span>
            <p>No activity logged yet.</p>
          </div>
        ) : (
          <div className="activity-timeline" style={{ display: 'grid', gap: '1rem' }}>
            {dataList.map((act) => (
              <div key={act._id} className="activity-card" style={{ display: 'flex', gap: '1rem', padding: '1rem', backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-sm)' }}>
                <span style={{ fontSize: '1.5rem', display: 'flex', alignItems: 'center' }}>{getTypeIcon(act.type)}</span>
                <div>
                  <p style={{ margin: '0 0 0.25rem 0', fontWeight: '500' }}>{act.description}</p>
                  <p style={{ margin: '0', fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{formatDate(act.createdAt)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Render User Items Status Mode
  return (
    <div className="history-section">
      <h2 style={{ color: 'var(--color-primary)', borderBottom: '2px solid var(--color-border)', paddingBottom: '0.5rem', marginBottom: '1.5rem' }}>📋 My Circular Items</h2>
      {dataList.length === 0 ? (
        <div className="empty-state" style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--color-text-muted)' }}>
          <span style={{ fontSize: '3rem', display: 'block', marginBottom: '1rem' }}>📦</span>
          <p>No active items yet. Submit an item on the Home tab to begin.</p>
        </div>
      ) : (
        <div className="history-grid" style={{ display: 'grid', gap: '1.5rem', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
          {dataList.map((item) => (
            <div key={item.id} className="history-item-card" style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: '1.5rem', boxShadow: 'var(--shadow-sm)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <span className="type-badge" style={{ backgroundColor: 'var(--color-surface-alt)', color: 'var(--color-primary-light)', padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontWeight: '600' }}>
                    {getTypeIcon(item.type)} {item.type}
                  </span>
                  <span className={getStatusBadgeClass(item.status)} style={{ padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontWeight: '600' }}>
                    {item.status}
                  </span>
                </div>
                <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.1rem', color: 'var(--color-text-primary)' }}>{item.description}</h3>
                <p style={{ margin: '0 0 1rem 0', fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Submitted: {formatDate(item.created_at)}</p>
              </div>

              <div className="card-footer-details" style={{ borderTop: '1px solid var(--color-border)', paddingTop: '0.75rem', marginTop: '0.75rem', fontSize: '0.875rem' }}>
                {item.type === 'RESALE' && (
                  <>
                    <p style={{ margin: '0 0 0.25rem 0' }}><strong>Final Sale Price:</strong> ₹{item.final_price}</p>
                    <p style={{ margin: '0', color: 'var(--color-text-muted)' }}>Buyer: {item.buyer_email}</p>
                  </>
                )}
                {item.type === 'REPAIR' && (
                  <>
                    {item.worker_notes && <p style={{ margin: '0 0 0.25rem 0' }}><strong>Notes:</strong> {item.worker_notes}</p>}
                    <p style={{ margin: '0', color: 'var(--color-text-muted)' }}>Last Update: {formatDate(item.estimated_completion)}</p>
                  </>
                )}
                {item.type === 'RECYCLE' && (
                  <>
                    {item.recycling_center && <p style={{ margin: '0 0 0.25rem 0' }}><strong>Recycler:</strong> {item.recycling_center}</p>}
                    {item.environmental_impact && <p style={{ margin: '0', color: 'var(--color-text-muted)' }}><strong>Impact:</strong> {item.environmental_impact}</p>}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
