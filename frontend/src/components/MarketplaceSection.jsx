import { useState, useEffect } from 'react';
import {
  getMarketplace,
  getMyItems,
  getMyBids,
  placeBid,
  acceptBid,
  rejectBid
} from '../api/resale';

export default function MarketplaceSection({ user, refreshKey, onBidPlaced }) {
  const [marketplaceItems, setMarketplaceItems] = useState([]);
  const [myItems, setMyItems] = useState([]);
  const [myBids, setMyBids] = useState([]);
  const [activeSubTab, setActiveSubTab] = useState('browse');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [bidAmounts, setBidAmounts] = useState({});

  useEffect(() => {
    loadMarketplaceData();
  }, [refreshKey, user]);

  async function loadMarketplaceData() {
    if (!user) return;
    try {
      setLoading(true);
      setError('');
      
      const [marketData, myItemsData, myBidsData] = await Promise.all([
        getMarketplace(),
        getMyItems(),
        getMyBids()
      ]);

      setMarketplaceItems(marketData || []);
      setMyItems(myItemsData || []);
      setMyBids(myBidsData || []);
    } catch (err) {
      setError(err.message || 'Failed to sync marketplace data.');
    } finally {
      setLoading(false);
    }
  }

  async function handlePlaceBid(itemId) {
    setError('');
    setSuccess('');
    const amount = bidAmounts[itemId];
    
    if (!amount || parseFloat(amount) <= 0) {
      setError('Please enter a valid bid amount');
      return;
    }

    try {
      await placeBid({
        itemId,
        amount: parseFloat(amount)
      });
      setSuccess('Bid placed successfully!');
      setBidAmounts(prev => ({ ...prev, [itemId]: '' }));
      onBidPlaced?.();
      loadMarketplaceData();
    } catch (err) {
      setError(err.message || 'Failed to place bid');
    }
  }

  async function handleAcceptBid(itemId, bidId) {
    setError('');
    setSuccess('');
    try {
      await acceptBid(itemId, bidId);
      setSuccess('Bid accepted! Listing is marked as sold.');
      onBidPlaced?.();
      loadMarketplaceData();
    } catch (err) {
      setError(err.message || 'Failed to accept bid');
    }
  }

  async function handleRejectBid(itemId, bidId) {
    setError('');
    setSuccess('');
    try {
      await rejectBid(itemId, bidId);
      setSuccess('Bid rejected successfully.');
      onBidPlaced?.();
      loadMarketplaceData();
    } catch (err) {
      setError(err.message || 'Failed to reject bid');
    }
  }

  function getStatusBadge(status) {
    const statusClasses = {
      'PENDING': 'status-pending',
      'ACCEPTED': 'status-accepted',
      'REJECTED': 'status-rejected',
      'SOLD': 'status-sold',
      'AVAILABLE': 'status-accepted'
    };
    return `status-badge ${statusClasses[status] || 'status-pending'}`;
  }

  function isItemOwner(item) {
    return user?.email?.toLowerCase() === item?.owner_email?.toLowerCase();
  }

  if (loading && marketplaceItems.length === 0 && myItems.length === 0) {
    return (
      <div className="section marketplace-section" style={{ minHeight: '200px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p className="muted">Loading marketplace details...</p>
      </div>
    );
  }

  return (
    <div className="section marketplace-section">
      <div className="resale-hub-header" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ color: 'var(--color-primary)', margin: '0 0 0.25rem 0' }}>🛒 Resale Hub</h2>
        <p className="subtitle" style={{ margin: '0', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>Give pre-loved products another owner.</p>
      </div>

      {error && <div className="error-message" style={{ color: 'var(--color-danger)', backgroundColor: 'rgba(158, 42, 43, 0.1)', padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem' }}>{error}</div>}
      {success && <div className="success-message" style={{ color: 'var(--color-primary-light)', backgroundColor: 'var(--color-surface-alt)', padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem' }}>{success}</div>}

      {/* Sub-tabs */}
      <div className="marketplace-tabs" style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem', marginBottom: '1.5rem' }}>
        <button 
          className={`sub-tab ${activeSubTab === 'browse' ? 'active' : ''}`}
          onClick={() => { setActiveSubTab('browse'); setError(''); setSuccess(''); }}
          style={{ background: activeSubTab === 'browse' ? 'var(--color-primary)' : 'none', color: activeSubTab === 'browse' ? 'var(--color-surface)' : 'var(--color-text-secondary)', border: 'none', padding: '0.5rem 1rem', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontWeight: '600' }}
        >
          Browse Marketplace ({marketplaceItems.length})
        </button>
        <button 
          className={`sub-tab ${activeSubTab === 'my-items' ? 'active' : ''}`}
          onClick={() => { setActiveSubTab('my-items'); setError(''); setSuccess(''); }}
          style={{ background: activeSubTab === 'my-items' ? 'var(--color-primary)' : 'none', color: activeSubTab === 'my-items' ? 'var(--color-surface)' : 'var(--color-text-secondary)', border: 'none', padding: '0.5rem 1rem', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontWeight: '600' }}
        >
          My Listed Items ({myItems.length})
        </button>
        <button 
          className={`sub-tab ${activeSubTab === 'my-bids' ? 'active' : ''}`}
          onClick={() => { setActiveSubTab('my-bids'); setError(''); setSuccess(''); }}
          style={{ background: activeSubTab === 'my-bids' ? 'var(--color-primary)' : 'none', color: activeSubTab === 'my-bids' ? 'var(--color-surface)' : 'var(--color-text-secondary)', border: 'none', padding: '0.5rem 1rem', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontWeight: '600' }}
        >
          My Bids ({myBids.length})
        </button>
      </div>

      {/* Tab: BROWSE */}
      {activeSubTab === 'browse' && (
        <div className="marketplace-grid" style={{ display: 'grid', gap: '1.5rem', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))' }}>
          {marketplaceItems.length === 0 ? (
            <div className="empty-state" style={{ gridColumn: '1/-1', textAlign: 'center', padding: '3rem 1rem', color: 'var(--color-text-muted)' }}>
              No active listings available in the marketplace right now.
            </div>
          ) : (
            marketplaceItems.map(item => (
              <div key={item.id} className="marketplace-item-card" style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: '1.5rem', boxShadow: 'var(--shadow-sm)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <h3 style={{ margin: '0', fontSize: '1.15rem', color: 'var(--color-primary)' }}>{item.title || 'Marketplace Item'}</h3>
                    <span className={getStatusBadgeClass(item.status)} style={{ padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontWeight: '600' }}>{item.status}</span>
                  </div>
                  
                  <p style={{ margin: '0 0 1rem 0', fontSize: '0.95rem' }}>{item.description}</p>
                  
                  <div className="item-details" style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginBottom: '1rem', display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {item.category && <span style={{ backgroundColor: 'var(--color-surface-alt)', padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-sm)' }}>{item.category}</span>}
                    {item.condition && <span style={{ backgroundColor: 'var(--color-surface-alt)', padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-sm)' }}>{item.condition}</span>}
                    <span style={{ marginLeft: 'auto' }}>Seller: {item.owner_email}</span>
                  </div>

                  <div style={{ backgroundColor: 'var(--color-background)', padding: '0.75rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem', fontSize: '0.9rem', border: '1px solid var(--color-border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                      <span>Minimum Bid:</span>
                      <strong>₹{item.minimumBid}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Current Highest Bid:</span>
                      <strong>₹{item.highestBid || item.minimumBid}</strong>
                    </div>
                  </div>
                </div>

                <div className="bid-section" style={{ borderTop: '1px solid var(--color-border)', paddingTop: '1rem', marginTop: '0.5rem' }}>
                  {isItemOwner(item) ? (
                    <div style={{ backgroundColor: 'var(--color-surface-alt)', padding: '0.5rem', borderRadius: 'var(--radius-sm)', textAlign: 'center', fontSize: '0.875rem', color: 'var(--color-primary-light)', fontWeight: '600' }}>
                      🏠 You listed this item
                    </div>
                  ) : (
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <input
                        type="number"
                        placeholder={`Min: ₹${(item.highestBid || item.minimumBid) + 1}`}
                        value={bidAmounts[item.id] || ''}
                        onChange={(e) => setBidAmounts(prev => ({ ...prev, [item.id]: e.target.value }))}
                        style={{ flex: '1', padding: '0.5rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', outline: 'none' }}
                      />
                      <button 
                        type="button" 
                        onClick={() => handlePlaceBid(item.id)}
                        style={{ backgroundColor: 'var(--color-primary)', color: 'var(--color-surface)', border: 'none', padding: '0.5rem 1rem', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontWeight: '600' }}
                      >
                        Place Bid
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab: MY LISTED ITEMS */}
      {activeSubTab === 'my-items' && (
        <div className="my-items-grid" style={{ display: 'grid', gap: '1.5rem', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
          {myItems.length === 0 ? (
            <div className="empty-state" style={{ gridColumn: '1/-1', textAlign: 'center', padding: '3rem 1rem', color: 'var(--color-text-muted)' }}>
              You haven't listed any items for resale yet.
            </div>
          ) : (
            myItems.map(item => {
              const pendingBids = (item.bids || []).filter(b => b.status === 'ACTIVE' || b.status === 'PENDING');
              const highestBid = pendingBids.reduce((max, b) => b.amount > (max?.amount || 0) ? b : max, null);

              return (
                <div key={item.id} className="my-item-card" style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h3 style={{ margin: '0', fontSize: '1.15rem', color: 'var(--color-primary)' }}>{item.title}</h3>
                    <span className={getStatusBadgeClass(item.status)} style={{ padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontWeight: '600' }}>{item.status}</span>
                  </div>

                  <p style={{ margin: '0 0 1rem 0', fontSize: '0.95rem' }}>{item.description}</p>
                  
                  <div style={{ backgroundColor: 'var(--color-background)', padding: '0.75rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem', fontSize: '0.9rem', border: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between' }}>
                    <span>Starting Bid: <strong>₹{item.minimumBid}</strong></span>
                    <span>Highest Bid: <strong>₹{item.highestBid || 'No bids'}</strong></span>
                  </div>

                  {/* Bids List */}
                  <div className="bids-list-box" style={{ marginTop: '1rem' }}>
                    <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.95rem' }}>Offers Received ({item.bids?.length || 0})</h4>
                    {(!item.bids || item.bids.length === 0) ? (
                      <p className="muted" style={{ fontSize: '0.875rem' }}>No offers placed yet.</p>
                    ) : (
                      <ul style={{ listStyle: 'none', padding: '0', display: 'grid', gap: '0.5rem' }}>
                        {item.bids.map(bid => (
                          <li key={bid.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem', backgroundColor: 'var(--color-background)', borderRadius: 'var(--radius-sm)', fontSize: '0.875rem' }}>
                            <span>{bid.bidder_email} - <strong>₹{bid.amount}</strong></span>
                            <div style={{ display: 'flex', gap: '0.25rem' }}>
                              {(bid.status === 'PENDING' || bid.status === 'ACTIVE') && item.status === 'LISTED' && (
                                <>
                                  <button onClick={() => handleAcceptBid(item.id, bid.id)} style={{ backgroundColor: 'var(--color-primary)', color: 'var(--color-surface)', border: 'none', padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontSize: '0.75rem' }}>
                                    Accept
                                  </button>
                                  <button onClick={() => handleRejectBid(item.id, bid.id)} style={{ backgroundColor: 'none', border: '1px solid var(--color-border)', color: 'var(--color-text-secondary)', padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontSize: '0.75rem' }}>
                                    Reject
                                  </button>
                                </>
                              )}
                              {bid.status !== 'PENDING' && bid.status !== 'ACTIVE' && (
                                <span className={getStatusBadgeClass(bid.status)} style={{ fontSize: '0.75rem', padding: '0.1rem 0.3rem' }}>{bid.status}</span>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab: MY BIDS */}
      {activeSubTab === 'my-bids' && (
        <div className="my-bids-grid" style={{ display: 'grid', gap: '1.5rem', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
          {myBids.length === 0 ? (
            <div className="empty-state" style={{ gridColumn: '1/-1', textAlign: 'center', padding: '3rem 1rem', color: 'var(--color-text-muted)' }}>
              You haven't placed any bids yet.
            </div>
          ) : (
            myBids.map(bid => (
              <div key={bid.id} className="my-bid-card" style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h3 style={{ margin: '0', fontSize: '1.1rem', color: 'var(--color-primary)' }}>{bid.item_description}</h3>
                  <span className={getStatusBadgeClass(bid.status)} style={{ padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontWeight: '600' }}>{bid.status}</span>
                </div>
                <div style={{ fontSize: '0.9rem' }}>
                  <p style={{ margin: '0 0 0.5rem 0' }}>Your Bid Offer: <strong>₹{bid.amount}</strong></p>
                  <p style={{ margin: '0', color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>Seller Contact: {bid.seller_email}</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );

  function getStatusBadgeClass(status) {
    const statusClasses = {
      'PENDING': 'status-pending',
      'ACTIVE': 'status-pending',
      'ACCEPTED': 'status-accepted',
      'REJECTED': 'status-rejected',
      'SOLD': 'status-sold',
      'AVAILABLE': 'status-accepted'
    };
    return `status-badge ${statusClasses[status] || 'status-pending'}`;
  }
}
