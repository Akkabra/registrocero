import { Component, ErrorInfo, ReactNode } from 'react';
import { NodoFigure } from '../brand/NodoFigure';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'Error inesperado en la aplicación.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0A0A0A] text-[#F2F0E9] flex items-center justify-center p-6">
          <div className="w-full max-w-md border border-[#F2F0E9]/15 bg-[#111111] p-8 text-center">
            <NodoFigure variant="idle" size="md" animated={false} />
            <p className="mt-4 font-mono text-[11px] text-[#F5C400] tracking-[0.14em]">
              INTERRUPCIÓN DEL SISTEMA
            </p>
            <h1 className="mt-2 font-sans text-lg font-semibold text-[#F2F0E9]">
              Se ha producido un error de ejecución
            </h1>
            <p className="mt-2 text-xs text-[#777777] font-mono break-words leading-relaxed">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-5 py-2.5 min-h-[42px] bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold hover:bg-[#F2F0E9] transition-colors"
            >
              Recargar espacio
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
