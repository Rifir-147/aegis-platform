export default function Footer() {
  return (
    <footer className="fixed bottom-0 left-0 w-full z-40 p-6 pointer-events-none flex justify-between items-end mix-blend-multiply">
      <div className="pointer-events-auto">
        <p className="text-[0.65rem] tracking-[0.2em] text-[var(--text-muted)] uppercase flex items-center gap-2">
          <span className="w-2 h-[1px] bg-[var(--text-muted)]"></span>
          Project by Sujal Parashar
        </p>
      </div>
      <div className="pointer-events-auto text-right">
        <p className="text-[0.55rem] tracking-[0.25em] text-[var(--text-muted)] uppercase">
          AI Governance & Red-Teaming
          <br />
          v1.0.0-beta
        </p>
      </div>
    </footer>
  );
}
