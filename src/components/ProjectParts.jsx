import { ArrowUpRight, GitHub } from "./Icons";

export const Links = ({ p }) => (
  <div className='mt-6 flex flex-wrap gap-3'>
    {p.live && (
      <a href={p.live} target='_blank' rel='noopener noreferrer' className='btn-primary !px-4 !py-2 text-sm'>
        {p.liveLabel || "Live demo"} <ArrowUpRight width={16} height={16} />
      </a>
    )}
    {p.link && (
      <a href={p.link} target='_blank' rel='noopener noreferrer' className='btn-ghost !px-4 !py-2 text-sm'>
        <GitHub width={16} height={16} /> Code
      </a>
    )}
  </div>
);

export const Tags = ({ tags }) => (
  <ul className='mt-5 flex flex-wrap gap-2' aria-label='Built with'>
    {tags.map((t) => (
      <li key={t} className='chip'>
        {t}
      </li>
    ))}
  </ul>
);

export const GeneratedCover = ({ p }) => (
  <div className='relative h-full w-full overflow-hidden' style={{ background: `linear-gradient(135deg, ${p.accent[0]}, ${p.accent[1]})` }}>
    <div className='cover-grid absolute inset-0 opacity-30' />
    <div className='absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/25 blur-2xl' />
    <span className='absolute bottom-4 left-5 font-display text-6xl font-bold tracking-tight text-white/90 drop-shadow-lg'>{p.monogram}</span>
  </div>
);
