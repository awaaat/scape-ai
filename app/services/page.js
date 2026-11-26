import { withOG } from '@/lib/seo';
import { services } from '@/lib/data';
import { pageVideo } from '@/lib/media';
import { HeroCenter, Sec, Head, Cols, Actions, Btn } from '@/components/Blocks';
import { VCta } from '@/components/BgVideo';

export const metadata = withOG({
  title: 'AI Services for Strategy, Development and Operations',
  description: 'Full-stack AI services from Scape AI: strategy, custom AI development, evaluation, data, integration, talent and managed operations.',
  alternates: { canonical: '/services' },
});

export default function ServicesHub() {
  return (
    <div className="xp">
      <HeroCenter
        crumb={[{ t: 'Home', href: '/' }, { t: 'AI Stack' }]}
        title="AI services, end to end"
        lead="Choose the layer you need, or engage us across all of them with one accountable team."
        actions={<Actions><Btn p href="/contact">Get my free AI plan</Btn></Actions>}
        video={pageVideo(1)}
        stats={[['Services', String(services.length)], ['First reply', '24 hours']]}
      />
      <Sec>
        <Head k="Services" title="Every layer of an AI engagement" />
        <div style={{ marginTop: 36 }}>
          <Cols items={services.map((s) => [s.name, s.desc, `/services/${s.slug}`])} />
        </div>
      </Sec>
      <VCta video={pageVideo(9)} title="Scope your AI project with us." text="An engineer replies within 24 hours with a written plan: scope, timeline and cost." label="Get started" />
    </div>
  );
}
