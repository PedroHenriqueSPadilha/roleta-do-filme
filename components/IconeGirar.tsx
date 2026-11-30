export function IconeGirar({ rodando }: { rodando: boolean }) {
  return (
    <svg className={`girar-icone${rodando ? ' rodando' : ''}`} viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M20 12a8 8 0 1 1-2.34-5.66" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M20 4v5h-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
