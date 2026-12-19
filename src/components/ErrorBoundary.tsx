import React from 'react';
import { RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  override componentDidCatch(error: Error) {
    console.error('Phish Desk UI error:', error);
  }

  private handleReset = () => {
    try {
      localStorage.removeItem('phish_desk_reports_v1');
      localStorage.removeItem('phish_desk_sighted_ids_v1');
    } catch {
      // Ignore storage failures
    }
    this.setState({ hasError: false, errorMessage: '' });
    window.location.reload();
  };

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-4">
            <h1 className="font-display text-lg font-bold text-[#0F172A]">
              Something went wrong
            </h1>
            <p className="text-sm text-[#475569] leading-relaxed">
              Phish Desk ran into an unexpected display error. Resetting locally stored reports usually resolves it.
            </p>
            {this.state.errorMessage && (
              <p className="text-xs font-mono text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg p-3 break-words">
                {this.state.errorMessage}
              </p>
            )}
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#0F172A] text-white hover:bg-[#1E293B]"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Reset & Reload
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
