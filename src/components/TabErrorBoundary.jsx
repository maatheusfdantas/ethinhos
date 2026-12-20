import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

export class TabErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('TabErrorBoundary caught an error:', error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          // Tokens do tema (claro ou escuro), em vez de um cartão escuro fixo que destoava do tema claro.
          backgroundColor: 'var(--rx-glass-strong, #FFFFFF)',
          border: '1px solid var(--rx-line, rgba(62, 50, 130, .11))',
          borderRadius: '24px',
          padding: '40px 24px',
          color: 'var(--rx-ink, #1B1836)',
          textAlign: 'center',
          boxShadow: 'var(--rx-shadow)',
          margin: '16px 0'
        }}>
          <div style={{
            width: '54px',
            height: '54px',
            borderRadius: '50%',
            backgroundColor: 'var(--rx-bad-wash, rgba(220, 38, 38, .1))',
            color: 'var(--rx-bad, #DC2626)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px'
          }}>
            <AlertCircle size={28} />
          </div>
          <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px', color: 'var(--rx-ink, #1B1836)' }}>
            Não foi possível carregar este módulo
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--rx-ink-2, #474466)', maxWidth: '420px', margin: '0 auto 20px', lineHeight: 1.5 }}>
            Ocorreu uma instabilidade pontual ao processar os dados deste módulo. Você pode tentar recarregar ou navegar para outra aba.
          </p>
          <button
            type="button"
            className="rx-btn"
            onClick={this.handleRetry}
          >
            <RefreshCw size={15} />
            <span>Tentar Novamente</span>
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

