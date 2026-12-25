import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';

// ─── Boot Diagnostics ──────────────────────────────────────────────
// Catches both synchronous AND asynchronous module failures that
// the default React Error Boundary cannot handle (e.g. top-level
// import errors, Firebase SDK crashes, missing env vars).

const rootElement = document.getElementById('root');

if (!rootElement) {
  console.error('[Boot] Fatal: Root element #root not found');
  document.body.innerHTML = '<div style="padding: 2.5rem; background: #0f172a; color: white; min-height: 100vh; display: flex; align-items: center; justify-content: center; font-family: sans-serif;"><div><h1 style="color: #60a5fa;">System Initialization Error</h1><p>The application root container was not found.</p></div></div>';
} else {
  const root = ReactDOM.createRoot(rootElement);

  // Show immediate loading indicator so the screen is never blank
  root.render(
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: '#f8fafc', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 40, height: 40, border: '4px solid #e2e8f0', borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
        <p style={{ color: '#64748b', fontSize: 14 }}>Initializing system...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    </div>
  );

  // Dynamically import App to catch any module-level errors
  import('./App')
    .then(({ default: App }) => {
      // Also dynamically import ErrorBoundary
      return import('./components/ui/ErrorBoundary').then(({ default: ErrorBoundary }) => {
        root.render(
          <React.StrictMode>
            <ErrorBoundary>
              <App />
            </ErrorBoundary>
          </React.StrictMode>
        );
      });
    })
    .catch((err: any) => {
      console.error('[Boot] Module loading failure:', err);
      root.render(
        <div style={{ padding: '2rem', maxWidth: '600px', margin: '3rem auto', fontFamily: 'Inter, system-ui, sans-serif' }}>
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '12px', padding: '2rem' }}>
            <h1 style={{ color: '#991b1b', fontSize: '1.25rem', marginBottom: '0.75rem' }}>⚠ Application Failed to Load</h1>
            <p style={{ color: '#7f1d1d', marginBottom: '1rem' }}>
              A critical module failed to initialize. This is usually caused by missing dependencies or configuration errors.
            </p>
            <pre style={{ background: 'white', padding: '1rem', borderRadius: '8px', overflow: 'auto', fontSize: '0.85rem', color: '#dc2626', border: '1px solid #fecaca' }}>
              {err?.message || String(err)}
            </pre>
            <button
              onClick={() => window.location.reload()}
              style={{ marginTop: '1rem', padding: '0.6rem 1.5rem', background: '#dc2626', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem' }}
            >
              Retry
            </button>
          </div>
        </div>
      );
    });
}