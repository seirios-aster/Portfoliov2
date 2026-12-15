import { allSkills, skillGroups } from "../constants";
import IconSphere from "./IconSphere";
import { Reveal, SectionBody, SectionHeading, Stagger, StaggerItem } from "./Reveal";

const Skills = () => (
  <section id='skills' className='section' aria-labelledby='skills-title'>
    <SectionBody>
      <SectionHeading index={4} eyebrow='Skills' title={<span id='skills-title'>What I</span>} accent='work with'>
        The stack behind my day-to-day work, from APIs and architecture patterns to CI/CD.
      </SectionHeading>

      <div className='grid items-center gap-12 lg:grid-cols-2'>
        <Reveal>
          <IconSphere items={allSkills} />
        </Reveal>

        <div className='grid gap-4 sm:grid-cols-2'>
          {skillGroups.map((g, i) => (
            <Reveal key={g.label} delay={(i % 2) * 0.08} className='card'>
              <h3 className='text-xs font-semibold uppercase tracking-[0.2em] text-white/45'>{g.label}</h3>
              <Stagger as='ul' gap={0.035} className='mt-4 flex flex-wrap gap-2'>
                {g.items.map((s) => (
                  <StaggerItem as='li' key={s.name} className='chip chip-hover flex items-center gap-2'>
                    <img src={s.icon} alt='' className='h-4 w-4 rounded-sm bg-white object-contain' loading='lazy' />
                    {s.name}
                  </StaggerItem>
                ))}
              </Stagger>
            </Reveal>
          ))}
        </div>
      </div>
    </SectionBody>
  </section>
);

export default Skills;
