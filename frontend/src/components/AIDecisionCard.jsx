export default function AIDecisionCard({ item, result, onChooseResale, onChooseRepair, onChooseRecycle, onBack }) {
  const { decision, reason, confidence } = result || {};
  const decisionLower = (decision || '').toLowerCase();
  
  // Map confidence level to percentages
  let confidenceVal = 75;
  if (confidence === 'HIGH') confidenceVal = 94;
  else if (confidence === 'MEDIUM') confidenceVal = 68;
  else if (confidence === 'LOW') confidenceVal = 32;

  // Inferred supporting factors based on condition & age
  const itemCond = item?.condition || 'Good';
  const itemAge = item?.age || '1-3 years';

  function getFeasibility(cond) {
    if (['Like new', 'Good'].includes(cond)) return 'Optimal';
    if (cond === 'Fair') return 'Moderate';
    return 'Challenging / Low';
  }

  function getResalePotential(cond, age) {
    if (cond === 'Broken' || age === '5+ years') return 'Low';
    if (cond === 'Like new') return 'Excellent';
    return 'Moderate';
  }

  function getSustainabilityImpact(dec) {
    if (dec === 'RECYCLE') return '🌳 CO2 Offset (High Recovery)';
    if (dec === 'REPAIR') return '🔄 Circular Reuse (High Life Extend)';
    return '💼 Value Recovery (Medium Impact)';
  }

  return (
    <div className="ai-recommendation-card animate-fade-in">
      <div className="ai-recommendation-badge">RELOOP INTELLIGENCE</div>
      
      {/* Header Info */}
      <div className="ai-recommendation-header" style={{ marginTop: '0.5rem' }}>
        <div>
          <span style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Recommended Path</span>
          <h2 className="ai-recom-title" style={{ fontSize: '2.2rem', textTransform: 'uppercase', margin: '0.25rem 0' }}>
            {decision === 'RESALE' ? '💰 RESELL' : decision === 'REPAIR' ? '🔧 REPAIR' : '♻️ RECYCLE'}
          </h2>
        </div>

        {/* Confidence meter */}
        <div className="ai-confidence-meter">
          <span>Confidence: {confidenceVal}%</span>
          <div className="confidence-bar-outer">
            <div className="confidence-bar-inner" style={{ width: `${confidenceVal}%` }}></div>
          </div>
        </div>
      </div>

      {/* Item Summary Details */}
      {item && (
        <div style={{ backgroundColor: 'var(--color-background)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', marginBottom: '1.25rem' }}>
          <p style={{ margin: '0 0 0.25rem 0', fontWeight: '600' }}>Item Analysed: "{item.description}"</p>
          <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', fontWeight: '500' }}>
            {[item.category, item.condition, item.age].filter(Boolean).join(' · ')}
          </span>
        </div>
      )}

      {/* AI Reasoning Explanation */}
      <p style={{ fontSize: '1rem', color: 'var(--color-text-secondary)', lineHeight: '1.6', margin: '0 0 1.5rem 0', paddingLeft: '1rem', borderLeft: '3px solid var(--color-primary-light)' }}>
        {reason || 'No explanation provided.'}
      </p>

      {/* Supporting Circular Factors Grid */}
      <div className="ai-factors-grid">
        <div className="ai-factor-card">
          <span className="ai-factor-title">Material Condition</span>
          <div className="ai-factor-val">{itemCond}</div>
        </div>
        <div className="ai-factor-card">
          <span className="ai-factor-title">Repair Feasibility</span>
          <div className="ai-factor-val">{getFeasibility(itemCond)}</div>
        </div>
        <div className="ai-factor-card">
          <span className="ai-factor-title">Resale Potential</span>
          <div className="ai-factor-val">{getResalePotential(itemCond, itemAge)}</div>
        </div>
        <div className="ai-factor-card" style={{ gridColumn: 'span 2' }}>
          <span className="ai-factor-title">Projected Sustainability Impact</span>
          <div className="ai-factor-val" style={{ color: 'var(--color-success)' }}>{getSustainabilityImpact(decision)}</div>
        </div>
      </div>

      {/* Advisory Banner Notice */}
      <div className="advisory-notice">
        <span>⚠️</span>
        <p style={{ margin: '0' }}>AI recommendations are advisory support. You maintain final control of the circular action.</p>
      </div>

      {/* Action Overrides */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1.5rem' }}>
        <span style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Choose Action Path</span>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
          <button 
            type="button" 
            onClick={onChooseResale}
            className={`btn-lg ${decisionLower === 'resale' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ justifyContent: 'center' }}
          >
            💰 Proceed with Resale
          </button>
          <button 
            type="button" 
            onClick={onChooseRepair}
            className={`btn-lg ${decisionLower === 'repair' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ justifyContent: 'center' }}
          >
            🔧 Proceed with Repair
          </button>
          <button 
            type="button" 
            onClick={onChooseRecycle}
            className={`btn-lg ${decisionLower === 'recycle' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ justifyContent: 'center' }}
          >
            ♻️ Proceed with Recycle
          </button>
        </div>
      </div>

      {/* Back button */}
      <button 
        type="button" 
        onClick={onBack}
        className="nav-btn"
        style={{ marginTop: '1.5rem', width: '100%', textDecoration: 'underline' }}
      >
        Submit another item for analysis
      </button>
    </div>
  );
}
