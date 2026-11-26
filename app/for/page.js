import { withOG } from '@/lib/seo';
import { audiences } from '@/lib/data';
import { pageVideo } from '@/lib/media';
import { HeroCenter, Sec, Head, Cols, Actions, Btn } from '@/components/Blocks';
import { VCta } from '@/components/BgVideo';

export const metadata = withOG({
  title: 'AI Services for Individuals, Small Businesses and Enterprises',
  description: 'AI help sized to you: expert support for individuals, fast practical wins for small businesses, and governed delivery for enterprises.',
  alternates: { canonical: '/for' },
});

export default function AudienceHub() {
  return (
    <div className="xp">
      <HeroCenter
        crumb={[{ t: 'Home', href: '/' }, { t: 'Who we serve' }]}
        title="AI for individuals, SMEs and enterprises"
        lead="Pick who you are. Every offer links to a live demo, so you see the real thing before you talk to us."
        actions={<Actions><Btn p href="/contact">Get my free AI plan</Btn></Actions>}
        video={pageVideo(3)}
        stats={[['Audiences', String(audiences.length)], ['First reply', '24 hours']]}
      />
      <Sec>
        <Head k="Who we serve" title="Find your fit" />
        <div style={{ marginTop: 36 }}>
          <Cols items={audiences.map((a) => [a.name, a.desc, `/for/${a.slug}`])} />
        </div>
      </Sec>
      <VCta video={pageVideo(9)} title="Tell us who you are and what you need." text="An engineer replies within 24 hours with a written plan: scope, timeline and cost." label="Get started" />
    </div>
  );
}
