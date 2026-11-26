import { withOG } from '@/lib/seo';
import { industries } from '@/lib/data';
import { pageVideo } from '@/lib/media';
import { HeroCenter, Sec, Head, Cols, Actions, Btn } from '@/components/Blocks';
import { VCta } from '@/components/BgVideo';

export const metadata = withOG({
  title: 'AI Solutions by Industry',
  description: 'AI systems for finance, healthcare, retail, logistics, legal, telecom, education and agriculture, built on your data and operations.',
  alternates: { canonical: '/industries' },
});

export default function IndustriesHub() {
  return (
    <div className="xp">
      <HeroCenter
        crumb={[{ t: 'Home', href: '/' }, { t: 'Industries' }]}
        title="AI built for your sector"
        lead="Domain-specific use cases, from fraud detection to route optimization, not generic demos."
        actions={<Actions><Btn p href="/contact">Get my free AI plan</Btn></Actions>}
        video={pageVideo(2)}
        stats={[['Industries', String(industries.length)], ['First reply', '24 hours']]}
      />
      <Sec>
        <Head k="Industries" title="Pick your sector" />
        <div style={{ marginTop: 36 }}>
          <Cols items={industries.map((s) => [s.name, s.desc, `/industries/${s.slug}`])} />
        </div>
      </Sec>
      <VCta video={pageVideo(9)} title="Tell us your sector and your problem." text="An engineer replies within 24 hours with a written plan: scope, timeline and cost." label="Get started" />
    </div>
  );
}
