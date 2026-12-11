import { Component } from 'react';
import { clearAllStorage } from '../services/storage.js';
import { btn, btnDanger } from '../utils/styles.js';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Workspace crashed:', error, info.componentStack);
  }

  handleRetry = () => this.setState({ error: null });

  handleReset = () => {
    clearAllStorage();
    window.location.reload();
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div
        role="alert"
        className="mx-auto mt-16 max-w-lg rounded-lg border border-red-800 bg-white p-6 text-slate-900 dark:border-red-300 dark:bg-slate-900 dark:text-slate-100"
      >
        <h1 className="text-xl font-bold">Something went wrong</h1>
        <p className="mt-2 text-sm">
          The planner hit an unexpected error. Your saved trip is still on this device. Try again,
          or reset local data if the problem keeps happening.
        </p>
        <p className="mt-2 rounded bg-slate-100 p-2 font-mono text-xs dark:bg-slate-800">
          {String(this.state.error?.message ?? this.state.error)}
        </p>
        <div className="mt-4 flex gap-2">
          <button type="button" className={btn} onClick={this.handleRetry}>
            Try again
          </button>
          <button type="button" className={btnDanger} onClick={this.handleReset}>
            Reset local data
          </button>
        </div>
      </div>
    );
  }
}
