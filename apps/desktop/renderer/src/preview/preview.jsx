// The playground's preview. It runs in a sandboxed frame with an origin of its own, so the code it runs cannot reach
// the bridge, the app's storage or the network. It talks to the page only by messages.
import { Component as ReactComponent } from 'react';
import { createRoot } from 'react-dom/client';
import { CodeError, compile } from './compile';

const root = createRoot(document.getElementById('root'));
const tell = (message) => window.parent.postMessage(message, '*');

class Boundary extends ReactComponent {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    tell({ type: 'error', message: String(error?.message ?? error), line: null });
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

let version = 0;

window.addEventListener('message', (event) => {
  if (event.source !== window.parent || event.data?.type !== 'render') return;
  const { code, data, theme } = event.data;
  document.documentElement.style.colorScheme = theme === 'dark' ? 'dark' : 'light';
  version += 1;
  try {
    const Preview = compile(String(code ?? ''));
    // A new key starts the component afresh, with no state from the code before.
    root.render(
      <Boundary key={version}>
        <Preview data={data} />
      </Boundary>,
    );
    tell({ type: 'rendered' });
  } catch (error) {
    root.render(null);
    tell({ type: 'error', message: String(error?.message ?? error), line: error instanceof CodeError ? error.line : null });
  }
});

window.addEventListener('error', (event) => tell({ type: 'error', message: event.message, line: null }));
window.addEventListener('unhandledrejection', (event) =>
  tell({ type: 'error', message: String(event.reason?.message ?? event.reason), line: null }),
);

tell({ type: 'ready' });
