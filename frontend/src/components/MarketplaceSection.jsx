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

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [sortOption, setSortOption] = useState('newest');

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

  // Filter & Sort listings logic
  const filteredMarketplaceItems = marketplaceItems
    .filter((item) => {
      const matchesSearch = 
        (item.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.description || '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = filterCategory === '' || item.category === filterCategory;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      if (sortOption === 'low') return a.minimumBid - b.minimumBid;
      if (sortOption === 'high') return (b.highestBid || b.minimumBid) - (a.highestBid || a.minimumBid);
      return new Date(b.created_at || b.createdAt) - new Date(a.created_at || a.createdAt);
    });

  if (loading && marketplaceItems.length === 0 && myItems.length === 0) {
    return (
      <div className="skeleton-loading" style={{ padding: '2rem' }}>
        <div className="skeleton" style={{ width: '40%', height: '2rem' }}></div>
        <div className="skeleton" style={{ width: '100%', height: '10rem', marginTop: '1rem' }}></div>
      </div>
    );
  }

  return (
    <div className="section marketplace-section animate-fade-in">
      <div className="resale-hub-header" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ color: 'var(--color-primary)', margin: '0 0 0.25rem 0' }}>🛒 Resale Hub Marketplace</h2>
        <p className="subtitle" style={{ margin: '0', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>Search and bid on pre-loved items, or manage your active resale items.</p>
      </div>

      {error && <div className="status-badge status-rejected" style={{ display: 'block', padding: '0.75rem', marginBottom: '1rem', textTransform: 'none', letterSpacing: 'normal', borderRadius: 'var(--radius-md)' }}>{error}</div>}
      {success && <div className="status-badge status-completed" style={{ display: 'block', padding: '0.75rem', marginBottom: '1rem', textTransform: 'none', letterSpacing: 'normal', borderRadius: 'var(--radius-md)' }}>{success}</div>}

      {/* Sub-tabs */}
      <div className="marketplace-tabs" style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem', marginBottom: '1.5rem' }}>
        <button 
          className={`tab-button ${activeSubTab === 'browse' ? 'active' : ''}`}
          onClick={() => { setActiveSubTab('browse'); setError(''); setSuccess(''); }}
        >
          Browse Marketplace ({marketplaceItems.length})
        </button>
        <button 
          className={`tab-button ${activeSubTab === 'my-items' ? 'active' : ''}`}
          onClick={() => { setActiveSubTab('my-items'); setError(''); setSuccess(''); }}
        >
          My Listed Items ({myItems.length})
        </button>
        <button 
          className={`tab-button ${activeSubTab === 'my-bids' ? 'active' : ''}`}
          onClick={() => { setActiveSubTab('my-bids'); setError(''); setSuccess(''); }}
        >
          My Bids ({myBids.length})
        </button>
      </div>

      {/* Filter Toolbar for Browsing */}
      {activeSubTab === 'browse' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', padding: '1rem', backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem' }}>
          <input
            type="text"
            placeholder="Search items by keyword..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ flex: '2', minWidth: '200px', padding: '0.5rem 0.75rem', borderRadius: 'var(--radius-xs)', border: '1px solid var(--color-border)', outline: 'none' }}
          />

          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            style={{ flex: '1', minWidth: '150px', padding: '0.5rem', borderRadius: 'var(--radius-xs)', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-surface)', outline: 'none' }}
          >
            <option value="">All Categories</option>
            <option value="Electronics">Electronics</option>
            <option value="Furniture">Furniture</option>
            <option value="Appliances">Appliances</option>
            <option value="Clothing">Clothing</option>
            <option value="Other">Other</option>
          </select>

          <select
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value)}
            style={{ flex: '1', minWidth: '150px', padding: '0.5rem', borderRadius: 'var(--radius-xs)', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-surface)', outline: 'none' }}
          >
            <option value="newest">Sort by: Newest</option>
            <option value="low">Minimum Bid: Low to High</option>
            <option value="high">Highest Bid: High to Low</option>
          </select>
        </div>
      )}

      {/* Tab: BROWSE */}
      {activeSubTab === 'browse' && (
        <div className="marketplace-grid" style={{ display: 'grid', gap: '1.5rem', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))' }}>
          {filteredMarketplaceItems.length === 0 ? (
            <div className="empty-state" style={{ gridColumn: '1/-1', textAlign: 'center', padding: '3rem 1rem', color: 'var(--color-text-muted)', backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)' }}>
              <span style={{ fontSize: '2.5rem', display: 'block', marginBottom: '0.5rem' }}>🔍</span>
              No active listings match your filters or search keywords.
            </div>
          ) : (
            filteredMarketplaceItems.map(item => (
              <div key={item.id} className="marketplace-item-card" style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: '1.5rem', boxShadow: 'var(--shadow-sm)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', transition: 'var(--transition-smooth)' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <h3 style={{ margin: '0', fontSize: '1.15rem', color: 'var(--color-primary)' }}>{item.title || 'Marketplace Item'}</h3>
                    <span className={getStatusBadge(item.status)}>{item.status}</span>
                  </div>
                  
                  <p style={{ margin: '0 0 1rem 0', fontSize: '0.9rem', color: 'var(--color-text-secondary)', lineHeight: '1.5' }}>{item.description}</p>
                  
                  <div className="item-details" style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '1rem', display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {item.category && <span style={{ backgroundColor: 'var(--color-surface-alt)', padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-xs)', color: 'var(--color-primary-light)', fontWeight: '600' }}>{item.category}</span>}
                    {item.condition && <span style={{ backgroundColor: 'var(--color-surface-alt)', padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-xs)' }}>{item.condition}</span>}
                    <span style={{ marginLeft: 'auto', fontStyle: 'italic' }}>Seller: {item.owner_email.split('@')[0]}</span>
                  </div>

                  <div style={{ backgroundColor: 'var(--color-background)', padding: '0.75rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem', fontSize: '0.9rem', border: '1px solid var(--color-border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                      <span>Starting Price:</span>
                      <strong>₹{item.minimumBid}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Current Offer:</span>
                      <strong style={{ color: 'var(--color-success)' }}>₹{item.highestBid || item.minimumBid}</strong>
                    </div>
                  </div>
                </div>

                <div className="bid-section" style={{ borderTop: '1px solid var(--color-border)', paddingTop: '1rem', marginTop: '0.5rem' }}>
                  {isItemOwner(item) ? (
                    <div style={{ backgroundColor: 'var(--color-accent-light)', padding: '0.5rem', borderRadius: 'var(--radius-sm)', textAlign: 'center', fontSize: '0.85rem', color: 'var(--color-primary)', fontWeight: '600' }}>
                      🏠 You listed this item
                    </div>
                  ) : (
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <input
                        type="number"
                        placeholder={`Min: ₹${(item.highestBid || item.minimumBid) + 1}`}
                        value={bidAmounts[item.id] || ''}
                        onChange={(e) => setBidAmounts(prev => ({ ...prev, [item.id]: e.target.value }))}
                        style={{ flex: '1', padding: '0.5rem', borderRadius: 'var(--radius-xs)', border: '1px solid var(--color-border)', outline: 'none' }}
                      />
                      <button 
                        type="button" 
                        onClick={() => handlePlaceBid(item.id)}
                        className="btn-lg btn-primary"
                        style={{ padding: '0.5rem 1rem', borderRadius: 'var(--radius-xs)' }}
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
            <div className="empty-state" style={{ gridColumn: '1/-1', textAlign: 'center', padding: '3rem 1rem', color: 'var(--color-text-muted)', backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)' }}>
              No active listings published yet. List an item via the home tab to start.
            </div>
          ) : (
            myItems.map(item => (
              <div key={item.id} className="my-item-card" style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h3 style={{ margin: '0', fontSize: '1.15rem', color: 'var(--color-primary)' }}>{item.title}</h3>
                  <span className={getStatusBadge(item.status)}>{item.status}</span>
                </div>

                <p style={{ margin: '0 0 1rem 0', fontSize: '0.9rem', color: 'var(--color-text-secondary)' }}>{item.description}</p>
                
                <div style={{ backgroundColor: 'var(--color-background)', padding: '0.75rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem', fontSize: '0.9rem', border: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between' }}>
                  <span>Starting Bid: <strong>₹{item.minimumBid}</strong></span>
                  <span>Highest Bid: <strong style={{ color: 'var(--color-success)' }}>₹{item.highestBid || 'No bids'}</strong></span>
                </div>

                {/* Bids List */}
                <div className="bids-list-box" style={{ marginTop: '1rem', borderTop: '1px solid var(--color-border)', paddingTop: '1rem' }}>
                  <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.9rem', color: 'var(--color-text-primary)' }}>Offers Received ({item.bids?.length || 0})</h4>
                  {(!item.bids || item.bids.length === 0) ? (
                    <p className="muted" style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>No bids placed yet by other users.</p>
                  ) : (
                    <ul style={{ listStyle: 'none', padding: '0', display: 'grid', gap: '0.5rem' }}>
                      {item.bids.map(bid => (
                        <li key={bid.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem var(--spacing-sm)', backgroundColor: 'var(--color-background)', borderRadius: 'var(--radius-xs)', border: '1px solid var(--color-border)', fontSize: '0.85rem' }}>
                          <span>{bid.bidder_email} - <strong style={{ color: 'var(--color-success)' }}>₹{bid.amount}</strong></span>
                          <div style={{ display: 'flex', gap: '0.25rem' }}>
                            {(bid.status === 'PENDING' || bid.status === 'ACTIVE') && item.status === 'LISTED' && (
                              <>
                                <button 
                                  onClick={() => handleAcceptBid(item.id, bid.id)} 
                                  className="btn-primary" 
                                  style={{ padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-xs)', border: 'none', cursor: 'pointer', fontSize: '0.75rem', fontWeight: '600' }}
                                >
                                  Accept
                                </button>
                                <button 
                                  onClick={() => handleRejectBid(item.id, bid.id)} 
                                  style={{ background: 'none', border: '1px solid var(--color-border)', padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-xs)', cursor: 'pointer', fontSize: '0.75rem' }}
                                >
                                  Reject
                                </button>
                              </>
                            )}
                            {bid.status !== 'PENDING' && bid.status !== 'ACTIVE' && (
                              <span className={getStatusBadge(bid.status)} style={{ fontSize: '0.7rem' }}>{bid.status}</span>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab: MY BIDS */}
      {activeSubTab === 'my-bids' && (
        <div className="my-bids-grid" style={{ display: 'grid', gap: '1.5rem', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
          {myBids.length === 0 ? (
            <div className="empty-state" style={{ gridColumn: '1/-1', textAlign: 'center', padding: '3rem 1rem', color: 'var(--color-text-muted)', backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)' }}>
              You haven't placed any bids on marketplace products yet.
            </div>
          ) : (
            myBids.map(bid => (
              <div key={bid.id} className="my-bid-card" style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h3 style={{ margin: '0', fontSize: '1.1rem', color: 'var(--color-primary)' }}>{bid.item_description}</h3>
                  <span className={getStatusBadge(bid.status)}>{bid.status}</span>
                </div>
                <div style={{ fontSize: '0.85rem' }}>
                  <p style={{ margin: '0 0 0.25rem 0' }}>Your Offer: <strong style={{ color: 'var(--color-success)' }}>₹{bid.amount}</strong></p>
                  <p style={{ margin: '0', color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>Seller: {bid.seller_email}</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
