import { useRef, useState } from "react";

import { projects } from "../constants";
import MoreProjects from "./MoreProjects";
import { GeneratedCover, Links, Tags } from "./ProjectParts";
import { Reveal, SectionHeading } from "./Reveal";
import TiltCard from "./TiltCard";

const Featured = ({ p, i }) => (
  <Reveal delay={i * 0.1}>
    <TiltCard className='card group h-full !p-0'>
      <div className='relative aspect-[2/1] overflow-hidden rounded-t-[1.4rem] bg-ink-soft'>
        {p.cover ? (
          <img src={p.cover} alt={p.coverAlt || `Screenshot of ${p.name}`} className='h-full w-full object-cover transition duration-700 group-hover:scale-105' loading='lazy' />
        ) : (
          <GeneratedCover p={p} />
        )}
        <div className='absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent' />
        <span className='glass absolute left-4 top-4 rounded-full px-3 py-1 text-xs font-semibold text-white'>{p.kicker}</span>
      </div>
      <div className='p-6 sm:p-8'>
        <h3 className='font-display text-2xl font-semibold text-white sm:text-3xl'>{p.name}</h3>
        <p className='mt-3 leading-relaxed text-white/65'>{p.description}</p>
        {p.note && (
          <p className='mt-4 flex items-start gap-2.5 rounded-2xl border border-cyan-300/25 bg-cyan-300/[0.06] px-4 py-3 text-sm leading-snug text-cyan-100/90'>
            <svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' className='mt-0.5 shrink-0 text-cyan-300' aria-hidden='true'>
              <rect x='6' y='2' width='12' height='20' rx='2.5' />
              <path d='M11 18h2' />
            </svg>
            <span>{p.note}</span>
          </p>
        )}
        <Tags tags={p.tags} />
        <Links p={p} />
      </div>
    </TiltCard>
  </Reveal>
);

const Projects = () => {
  const selected = projects.filter((p) => p.selected);
  const more = projects.filter((p) => !p.selected);
  const [open, setOpen] = useState(false);
  const buttonRef = useRef(null);
  return (
    <section id='projects' className='section' aria-labelledby='projects-title'>
      <div className='container-page'>
        <SectionHeading index={1} eyebrow='Projects' title={<span id='projects-title'>Selected</span>} accent='work'>
          Things I've built outside work: a lifting and meal coach app, a 3D multiplayer world, an expense tracker and a few open-source references.
        </SectionHeading>
        <div className='grid gap-6 lg:grid-cols-2'>
          {selected.map((p, i) => (
            <Featured key={p.name} p={p} i={i} />
          ))}
        </div>
        {more.length > 0 && (
          <Reveal className='mt-10 flex justify-center'>
            <button
              ref={buttonRef}
              type='button'
              onClick={() => setOpen(true)}
              aria-haspopup='dialog'
              className='btn-ghost'
            >
              More projects <span className='text-white/45'>({more.length})</span>
            </button>
          </Reveal>
        )}
      </div>
      <MoreProjects open={open} projects={more} onClose={() => setOpen(false)} returnFocusRef={buttonRef} />
    </section>
  );
};

export default Projects;
