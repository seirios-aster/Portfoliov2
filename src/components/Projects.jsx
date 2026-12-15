import { useRef } from "react";

import { highlights, projects } from "../constants";
import { openChat, startTour } from "../lib/bu";
import BuRig from "./bu/BuRig";
import { ArrowUpRight, GitHub } from "./Icons";
import { Reveal, SectionBody, SectionHeading, Stagger, StaggerItem } from "./Reveal";
import TiltCard from "./TiltCard";

const AskBu = ({ q }) => (
  <button type='button' className='ask-bu-btn' onClick={() => openChat(q)}>
    <img src='/bu/face.webp' alt='' />
    Ask Bu about this
  </button>
);

const Links = ({ p }) => (
  <div className='mt-6 flex flex-wrap items-center gap-3'>
    {p.live && (
      <a href={p.live} target='_blank' rel='noopener noreferrer' className='btn-primary !px-4 !py-2 text-sm'>
        {p.live.includes("buhat") ? "Visit buhat.app" : "Live demo"} <ArrowUpRight width={16} height={16} />
      </a>
    )}
    {p.link && (
      <a href={p.link} target='_blank' rel='noopener noreferrer' className='btn-ghost !px-4 !py-2 text-sm'>
        <GitHub width={16} height={16} /> Code
      </a>
    )}
    {p.ask && <AskBu q={p.ask} />}
  </div>
);

const Tags = ({ tags }) => (
  <Stagger as='ul' gap={0.04} delay={0.2} className='mt-5 flex flex-wrap gap-2' aria-label='Built with'>
    {tags.map((t) => (
      <StaggerItem as='li' key={t} className='chip chip-hover'>
        {t}
      </StaggerItem>
    ))}
  </Stagger>
);

const Body = ({ p, big }) => (
  <div className='flex flex-1 flex-col p-6 sm:p-8'>
    <p className='text-xs font-semibold uppercase tracking-[0.2em] text-bu-lime/90'>{p.kicker}</p>
    <h3 className={`mt-2 font-display font-semibold text-white ${big ? "text-3xl sm:text-4xl" : "text-2xl"}`}>{p.name}</h3>
    {p.paragraphs.map((t) => (
      <p key={t.slice(0, 20)} className='mt-3 leading-relaxed text-white/65'>
        {t}
      </p>
    ))}
    <div className='mt-auto'>
      <Tags tags={p.tags} />
      <Links p={p} />
    </div>
  </div>
);

const BuhatCard = () => {
  const p = highlights.buhat;
  return (
    <Reveal className='lg:col-span-2'>
      <TiltCard className='card group grid h-full overflow-hidden !p-0 md:grid-cols-2'>
        <div className='relative min-h-[300px] overflow-hidden bg-gradient-to-br from-[#e6e3ff] to-[#f4f5ff] md:min-h-[380px]'>
          <img src={p.cover} alt={p.coverAlt} className='absolute inset-0 h-full w-full object-cover object-left-top transition duration-700 group-hover:scale-105' loading='lazy' />
        </div>
        <Body p={p} big />
      </TiltCard>
    </Reveal>
  );
};

// A stand-in for the payments UI (no real customer data or product names).
const PaymentsArt = () => (
  <div className='grid h-[250px] place-items-center bg-gradient-to-br from-[#121a2b] to-[#0b0f1a] p-6' aria-hidden='true'>
    <div className='w-full max-w-[340px] rounded-2xl bg-[#f7f8fb] p-4 text-[13px] text-[#1a1f2b] shadow-[0_30px_60px_-25px_#000] transition duration-500 group-hover:-translate-y-1'>
      <p className='mb-2.5 flex items-center justify-between text-sm font-semibold'>
        AutoPay schedule <span className='rounded-full bg-[#dff6e7] px-2 py-0.5 text-xs font-medium text-[#2e7d4f]'>Active</span>
      </p>
      {[
        ["Invoice 1042 · Jan 5", "$1,240.00"],
        ["Invoice 1043 · Jan 5", "$318.50"],
        ["Saved card ending 4242", "Default"],
      ].map(([a, b]) => (
        <p key={a} className='flex justify-between border-t border-[#e6e8ee] py-2'>
          <span>{a}</span>
          <span className='font-semibold'>{b}</span>
        </p>
      ))}
      <p className='mt-2 flex items-center gap-2 text-[#5a6172]'>
        <span className='relative h-[18px] w-[30px] rounded-full bg-[#9bd65a] after:absolute after:right-0.5 after:top-0.5 after:h-3.5 after:w-3.5 after:rounded-full after:bg-white' />
        Email a receipt after each payment
      </p>
    </div>
  </div>
);

const SiteArt = ({ buRef }) => (
  <div className='relative grid h-[250px] grid-cols-[1fr_auto] items-end gap-2 overflow-hidden bg-[radial-gradient(circle_at_75%_60%,rgba(205,244,100,0.22),transparent_60%),linear-gradient(160deg,#141826,#0b0e17)] px-6 pt-6'>
    <div className='self-center' aria-hidden='true'>
      <p className='font-display text-2xl font-bold leading-tight text-white'>
        Building web apps <span className='text-white/45'>end to end.</span>
      </p>
      <i className='mt-3 block h-2 w-4/5 rounded bg-white/10' />
      <i className='mt-2.5 block h-2 w-3/5 rounded bg-white/10' />
    </div>
    <div className='relative'>
      <button
        type='button'
        onClick={startTour}
        className='absolute -left-10 top-0 z-10 rounded-2xl rounded-bl-md bg-white px-3 py-1.5 text-sm font-semibold text-[#151821] shadow-lg transition hover:-translate-y-0.5'
      >
        Want a tour?
      </button>
      <BuRig ref={buRef} decorative className='mt-8 w-36 sm:w-40' />
    </div>
  </div>
);

const Highlight = ({ p, art, i, onEnter }) => (
  <Reveal delay={i * 0.1}>
    <TiltCard onPointerEnter={onEnter} className='card group flex h-full flex-col overflow-hidden !p-0'>
      <div className='overflow-hidden rounded-t-[1.4rem] border-b border-white/10'>{art}</div>
      <Body p={p} />
    </TiltCard>
  </Reveal>
);

// Bu waves when you point at the card about this site.
const SiteHighlight = ({ i }) => {
  const bu = useRef(null);
  const last = useRef(0);
  const onEnter = () => {
    const now = Date.now();
    if (now - last.current < 4000) return;
    last.current = now;
    bu.current?.hello(2200);
  };
  return <Highlight p={highlights.site} art={<SiteArt buRef={bu} />} i={i} onEnter={onEnter} />;
};

const GeneratedCover = ({ p }) => (
  <div className='relative h-full w-full overflow-hidden' style={{ background: `linear-gradient(135deg, ${p.accent[0]}, ${p.accent[1]})` }}>
    <div className='cover-grid absolute inset-0 opacity-30' />
    <div className='absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/25 blur-2xl' />
    <span className='absolute bottom-4 left-5 font-display text-6xl font-bold tracking-tight text-white/90 drop-shadow-lg'>{p.monogram}</span>
  </div>
);

const Small = ({ p, i }) => (
  <Reveal delay={i * 0.08}>
    <TiltCard className='card group flex h-full flex-col !p-0'>
      <div className='aspect-[16/8] overflow-hidden rounded-t-[1.4rem]'>
        {p.cover ? (
          <img src={p.cover} alt={`Screenshot of ${p.name}`} className='h-full w-full object-cover transition duration-700 group-hover:scale-105' loading='lazy' />
        ) : (
          <GeneratedCover p={p} />
        )}
      </div>
      <div className='flex flex-1 flex-col p-6'>
        <p className='text-xs font-semibold uppercase tracking-[0.2em] text-white/45'>{p.kicker}</p>
        <h3 className='mt-2 font-display text-xl font-semibold text-white'>{p.name}</h3>
        <p className='mt-2 flex-1 text-sm leading-relaxed text-white/60'>{p.description}</p>
        <Tags tags={p.tags} />
        <Links p={p} />
      </div>
    </TiltCard>
  </Reveal>
);

const Projects = () => (
  <section id='projects' className='section' aria-labelledby='projects-title'>
    <SectionBody>
      <SectionHeading index={1} eyebrow='Selected work' title={<span id='projects-title'>Things I've</span>} accent='built'>
        From a fitness app with an AI coach to payments at work, and this site with Bu as your guide.
      </SectionHeading>
      <div className='grid gap-6 lg:grid-cols-2'>
        <BuhatCard />
        <Highlight p={highlights.payments} art={<PaymentsArt />} i={1} />
        <SiteHighlight i={2} />
      </div>

      <Reveal>
        <h3 className='mb-6 mt-20 font-display text-2xl font-semibold text-white'>More projects</h3>
      </Reveal>
      <div className='grid gap-6 md:grid-cols-2 xl:grid-cols-4'>
        {projects.map((p, i) => (
          <Small key={p.name} p={p} i={i} />
        ))}
      </div>
    </SectionBody>
  </section>
);

export default Projects;
