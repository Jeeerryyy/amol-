import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('[UI ErrorBoundary]', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="container-page flex min-h-[60vh] flex-col items-center justify-center py-20 text-center"
        >
          <p className="eyebrow text-brand-orange-ink">
            Something Went Wrong
          </p>
          <h1 className="display mt-2 text-[34px] text-roast sm:text-[42px]">
            Please Reload the Page
          </h1>
          <p className="mt-3 max-w-[440px] text-[15px] leading-relaxed text-muted">
            A newer version of the site may have been deployed, or a temporary display error occurred.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="on-ink round rounded-full border border-maroon bg-maroon px-6 py-2.5 text-[14px] font-medium text-on-ink shadow-[var(--shadow-card)] transition-colors hov:bg-maroon-hover"
            >
              Reload Page
            </button>
            <a
              href="/"
              className="round rounded-full border border-latte bg-white px-6 py-2.5 text-[14px] font-medium text-roast transition-colors hov:bg-sand"
            >
              Return Home
            </a>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
