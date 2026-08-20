import { useState, useEffect } from 'react';

const CATEGORIES = ['Electronics', 'Furniture', 'Appliances', 'Clothing', 'Other'];
const CONDITIONS = ['Like new', 'Good', 'Fair', 'Poor', 'Broken'];
const AGES = ['Under 1 year', '1-3 years', '3-5 years', '5+ years'];

const EXAMPLE_PROMPTS = [
  "Samsung washing machine, 6 years old, works but makes a loud noise during spinning.",
  "Solid oak wood dining table, 4 chairs, minor surface scratches.",
  "Old iPhone 11, cracked screen, turns on but doesn't connect to Wi-Fi."
];

const LOADING_MESSAGES = [
  "Understanding your item...",
  "Evaluating material condition...",
  "Comparing environmental paths...",
  "Calculating circular economy yields...",
  "Compiling repair vs recycle feasibility..."
];

export default function ItemInput({ onSubmit }) {
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [condition, setCondition] = useState('');
  const [age, setAge] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingMessageIndex, setLoadingMessageIndex] = useState(0);

  // Dynamic loading text cycler
  useEffect(() => {
    let interval;
    if (loading) {
      setLoadingMessageIndex(0);
      interval = setInterval(() => {
        setLoadingMessageIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
      }, 1800);
    }
    return () => clearInterval(interval);
  }, [loading]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!description.trim()) return;
    setLoading(true);
    try {
      await onSubmit({
        description: description.trim(),
        category: category || null,
        condition: condition || null,
        age: age || null,
      });
    } finally {
      setLoading(false);
    }
  }

  function handlePromptClick(prompt) {
    setDescription(prompt);
  }

  if (loading) {
    return (
      <div style={{ padding: '3rem 1.5rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }} className="animate-pulse">
        <span style={{ fontSize: '3rem' }}>🤖</span>
        <h3 style={{ color: 'var(--color-primary)' }}>Reloop Intelligence Working</h3>
        <p style={{ fontWeight: '500', color: 'var(--color-text-secondary)', fontSize: '1rem', minHeight: '1.6rem' }}>
          {LOADING_MESSAGES[loadingMessageIndex]}
        </p>
        <div className="confidence-bar-outer" style={{ width: '200px' }}>
          <div className="confidence-bar-inner animate-pulse" style={{ width: '100%', height: '8px' }}></div>
        </div>
      </div>
    );
  }

  return (
    <form className="item-input animate-fade-in" onSubmit={handleSubmit} style={{ display: 'grid', gap: '1.25rem' }}>
      
      {/* Description Textarea */}
      <div className="login-input-group">
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
          <label style={{ margin: '0', fontWeight: '600' }}>Item Description (Required)</label>
          <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            {description.length} / 2000 chars
          </span>
        </div>
        <textarea
          className="analyzer-textarea"
          placeholder="e.g. Samsung washing machine, 6 years old, works but makes a loud noise during spinning."
          value={description}
          onChange={(e) => setDescription(e.target.value.substring(0, 2000))}
          rows={4}
          required
        />
      </div>

      {/* Example Prompt Pills */}
      <div>
        <span style={{ display: 'block', fontSize: '0.8rem', fontWeight: '600', color: 'var(--color-text-muted)', marginBottom: '0.5rem' }}>
          Try clicking an example prompt:
        </span>
        <div className="prompts-list">
          {EXAMPLE_PROMPTS.map((p, idx) => (
            <button
              key={idx}
              type="button"
              className="prompt-pill"
              onClick={() => handlePromptClick(p)}
            >
              {p.length > 55 ? p.substring(0, 52) + '...' : p}
            </button>
          ))}
        </div>
      </div>

      {/* Optional Metadata Selectors */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
        <div className="login-input-group">
          <label>Category (Optional)</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">— Select Category —</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="login-input-group">
          <label>Condition (Optional)</label>
          <select value={condition} onChange={(e) => setCondition(e.target.value)}>
            <option value="">— Select Condition —</option>
            {CONDITIONS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="login-input-group">
          <label>Age (Optional)</label>
          <select value={age} onChange={(e) => setAge(e.target.value)}>
            <option value="">— Select Age —</option>
            {AGES.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Submit Action */}
      <button 
        type="submit" 
        disabled={loading || !description.trim()} 
        className="btn-lg btn-primary"
        style={{ width: '100%', justifyContent: 'center', marginTop: '0.5rem' }}
      >
        Get AI Recommendation
      </button>
    </form>
  );
}
