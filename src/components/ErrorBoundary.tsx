import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  public override componentDidCatch(_error: Error, _errorInfo: ErrorInfo): void {
    // Error UI is displayed directly to the user; avoid console noise in production demo.
  }

  public override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <main className="bg-editorial-hero flex min-h-screen items-center justify-center p-6 text-[#17110b]">
          <div className="w-full max-w-md rounded-3xl border border-[#e7d9c3] bg-[#fbf3e8] p-6 text-center shadow-2xl">
            <AlertTriangle className="mx-auto h-12 w-12 text-red-700" aria-hidden="true" />
            <h1 className="mt-4 text-2xl font-black">Something went wrong</h1>
            <p className="mt-2 text-base text-[#4c3d2e]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-[#f5b041] px-6 text-lg font-black text-[#120b06] hover:bg-[#ffbe55] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#17110b]"
            >
              <RotateCcw className="h-5 w-5" aria-hidden="true" />
              Reload App
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
