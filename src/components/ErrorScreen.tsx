import React from 'react';

const RELOADED = 'tn1-reloaded-at';

/** The site was published with the app open: the part it asks for has a new name. Opening again, once, brings the new version. */
function renewed(err: unknown): boolean {
  if (!/dynamically imported module|importing a module script|MIME type/i.test(String(err))) return false;
  try {
    if (Date.now() - Number(sessionStorage.getItem(RELOADED)) < 60_000) return false;
    sessionStorage.setItem(RELOADED, String(Date.now()));
  } catch {
    return false;
  }
  location.reload();
  return true;
}

/** When a screen breaks, a way out instead of a black page. */
export class ErrorScreen extends React.Component<{ children: React.ReactNode }, { broke: boolean }> {
  state = { broke: false };

  static getDerivedStateFromError() {
    return { broke: true };
  }

  componentDidCatch(err: unknown) {
    if (!renewed(err)) console.error('A tela quebrou:', err);
  }

  render() {
    if (!this.state.broke) return this.props.children;
    return (
      <main role="alert" className="min-h-dvh px-6 flex flex-col items-center justify-center bg-page text-center font-sans">
        <h1 className="text-2xl font-bold text-ink">Esta tela não abriu</h1>
        <p className="mt-2 max-w-sm text-muted">Seus discos continuam guardados. Abra de novo ou volte para o início.</p>
        <button onClick={() => location.reload()} className="glass-action mt-6 min-h-[56px] px-10 font-bold">
          Abrir de novo
        </button>
        <a href="/" className="mt-2 min-h-[48px] px-5 flex items-center text-muted hover:text-ink">
          Ir para o início
        </a>
      </main>
    );
  }
}
