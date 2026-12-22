import UsageCounter from './UsageCounter.jsx';

export default function Header({ count }) {
  return (
    <header className="mb-7">
      <div className="flex items-center justify-between gap-4">
        <a href="https://bloodsweatxed.github.io" className="font-display text-[15px] uppercase tracking-wide">
          BloodSweat<span className="text-accent">x</span>ED
        </a>
        <UsageCounter count={count} />
      </div>
      <h1 className="mt-6 font-display uppercase leading-none text-4xl sm:text-5xl lg:text-6xl">
        DC <span className="font-shade text-accent">Instructor</span>
      </h1>
      <p className="mt-3 text-sm text-cool max-w-md leading-relaxed">
        Plain language discharge instructions. Review in English, then translate.
      </p>
    </header>
  );
}
