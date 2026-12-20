import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from './Button';

export interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Unexpected UI error',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Rythu Sahayam UI ErrorBoundary caught error:', error, info);
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  public render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        className="rs-container py-12 flex flex-col items-center text-center"
      >
        <div className="max-w-lg w-full rounded-[16px] border border-[#FCD34D] bg-[#FFFBEB] p-6 sm:p-8 shadow-sm">
          <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-[#FEF3C7] text-[#9A4D06] flex items-center justify-center">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-bold text-[#161E18]">
            {this.props.fallbackTitle ?? 'Unable to display this section'}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#434E46]">
            {this.props.fallbackMessage ??
              'An unexpected error occurred while rendering this view. Please retry or return to Home.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Button
              variant="primary"
              size="sm"
              onClick={this.handleReset}
              leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
            >
              Try Again
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.assign('/')}
            >
              Return Home
            </Button>
          </div>
        </div>
      </div>
    );
  }
}
