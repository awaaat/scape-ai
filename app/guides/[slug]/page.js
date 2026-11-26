import { notFound } from 'next/navigation';
import { withOG, LD, BASE, breadcrumbLd, faqLd } from '@/lib/seo';
import { guides, guideBySlug } from '@/lib/guides';
import { solutionBySlug } from '@/lib/solutions';
import { services } from '@/lib/data';
import { pageVideo } from '@/lib/media';
import { HeroCenter, Sec, Head, Rows } from '@/components/Blocks';
import { Faq } from '@/components/Chrome';
import { VCta } from '@/components/BgVideo';

export const generateStaticParams = () => guides.map((g) => ({ slug: g.slug }));

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const g = guideBySlug(slug);
  if (!g) return {};
  return withOG({ title: g.title, description: g.description, alternates: { canonical: `/guides/${g.slug}` } }, 'article');
}

export default async function Guide({ params }) {
  const { slug } = await params;
  const g = guideBySlug(slug);
  if (!g) notFound();
  const related = g.related.map((r) => solutionBySlug(r)).filter(Boolean).map((x) => [x.title, x.desc, `/solutions/${x.slug}`]);
  const svc = g.services.map((r) => services.find((x) => x.slug === r)).filter(Boolean).map((x) => [x.name, x.desc, `/services/${x.slug}`]);
  const article = {
    '@context': 'https://schema.org', '@type': 'Article',
    headline: g.h1, description: g.description,
    datePublished: g.published, dateModified: g.published,
    mainEntityOfPage: `${BASE}/guides/${g.slug}`,
    author: { '@type': 'Organization', name: 'Scape AI', url: BASE },
    publisher: { '@type': 'Organization', name: 'Scape AI', url: BASE },
  };
  return (
    <div className="xp">
      <LD data={[
        breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Guides', path: '/guides' }, { name: g.h1, path: `/guides/${g.slug}` }]),
        article,
        faqLd(g.faq),
      ]} />
      <HeroCenter
        crumb={[{ t: 'Home', href: '/' }, { t: 'Guides', href: '/guides' }, { t: g.h1 }]}
        title={g.h1}
        lead={g.description}
        video={pageVideo(g.v)}
        stats={[['Read time', `${g.minutes} min`], ['Published', g.published]]}
      />
      <Sec narrow={820}>
        <article>
          <p className="lead">{g.intro}</p>
          {g.sections.map(([h, p]) => (
            <section key={h} style={{ marginTop: 36 }}>
              <h2>{h}</h2>
              <p>{p}</p>
            </section>
          ))}
        </article>
      </Sec>
      <Sec alt>
        <Head k="FAQ" title="Questions we hear" />
        <div style={{ marginTop: 28 }}><Faq list={g.faq} /></div>
      </Sec>
      <Sec>
        <Head k="Related" title="Solutions and services for this topic" />
        <div style={{ marginTop: 28 }}><Rows items={[...related, ...svc]} /></div>
      </Sec>
      <VCta video={pageVideo(g.v + 4)} title="Want this applied to your business?" text="An engineer replies within 24 hours with a written plan: scope, timeline and cost." label="Get a scoped quote" />
    </div>
  );
}
