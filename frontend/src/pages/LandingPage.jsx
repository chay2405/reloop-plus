import { useNavigate } from 'react-router-dom';

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="landing-page animate-fade-in">
      {/* Landing Nav */}
      <nav className="landing-nav">
        <div className="nav-brand">
          <span>♻️</span>
          <span>RELOOP+</span>
        </div>
        <div className="nav-links">
          <button onClick={() => navigate('/login')} className="nav-btn">Sign In</button>
          <button onClick={() => navigate('/login')} className="nav-btn-primary">Get Started</button>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="landing-hero">
        <h1>
          Give Every Product <span>Another Life</span>
        </h1>
        <p>
          ReLoop+ combines Large Language Models with global sustainability networks. Describe any unused, old, or broken item in natural language, and let AI analyze the most ecological and financially viable path forward: Reselling, Repairing, or Recycling.
        </p>

        <div className="hero-ctas">
          <button onClick={() => navigate('/login')} className="btn-lg btn-primary">
            Analyze an Item <span>➔</span>
          </button>
          <button onClick={() => navigate('/login')} className="btn-lg btn-secondary">
            Explore Marketplace
          </button>
        </div>

        {/* Circular Concept Animation/Visual */}
        <div className="circular-concept-wrapper">
          <div className="concept-circle"></div>
          <div className="concept-node node-resell">
            <span>💰</span> Resell Marketplace
          </div>
          <div className="concept-node node-repair">
            <span>🔧</span> Repair Network
          </div>
          <div className="concept-node node-recycle">
            <span>♻️</span> Responsible Recycling
          </div>
        </div>
      </header>

      {/* Features Grid */}
      <section className="landing-grid">
        <div className="landing-card">
          <span className="landing-card-icon">🤖</span>
          <h3>AI Recommendation Engine</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginTop: '0.5rem' }}>
            Unstructured descriptions are converted to advisory recommendations with confidence scores and repair/recycle feasibility checks.
          </p>
        </div>
        <div className="landing-card">
          <span className="landing-card-icon">🛒</span>
          <h3>Global Resale Marketplace</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginTop: '0.5rem' }}>
            List pre-loved products directly. Place bids, manage offers, and trace environmental transactions securely.
          </p>
        </div>
        <div className="landing-card">
          <span className="landing-card-icon">🛠️</span>
          <h3>Verified Repair Timelines</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginTop: '0.5rem' }}>
            Submit tickets to certified technicians. Track progress visually from accepted, to in-progress, to completed.
          </p>
        </div>
        <div className="landing-card">
          <span className="landing-card-icon">🌱</span>
          <h3>Material Recovery & Value</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginTop: '0.5rem' }}>
            Recycle responsibly or get cash returns for scrap metals, plastics, or e-waste handled by registered depots.
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ marginTop: 'auto', padding: '2rem 5%', textAlign: 'center', borderTop: '1px solid var(--color-border)', fontSize: '0.85rem', color: 'var(--color-text-muted)', background: 'var(--color-surface)' }}>
        <p>© 2026 ReLoop+ Circular Technologies. Built for sustainable product lifecycles.</p>
      </footer>
    </div>
  );
}
