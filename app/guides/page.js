import { withOG } from '@/lib/seo';
import { guides } from '@/lib/guides';
import { pageVideo } from '@/lib/media';
import { HeroCenter, Sec, Head, Rows } from '@/components/Blocks';
import { VCta } from '@/components/BgVideo';

export const metadata = withOG({
  title: 'AI Guides for Business Leaders',
  description: 'Practical guides on AI costs, RAG vs fine-tuning, first AI agents, LLM evaluation, private models and MCP servers.',
  alternates: { canonical: '/guides' },
});

export default function GuidesHub() {
  return (
    <div className="xp">
      <HeroCenter
        crumb={[{ t: 'Home', href: '/' }, { t: 'Guides' }]}
        title="Practical AI guides"
        lead="Plain-language answers to the decisions that come before an AI project: cost, architecture, evaluation and risk."
        video={pageVideo(5)}
        stats={[['Guides', String(guides.length)], ['First reply', '24 hours']]}
      />
      <Sec>
        <Head k="Guides" title="Read by topic" />
        <div style={{ marginTop: 36 }}>
          <Rows items={guides.map((g) => [g.h1, g.description, `/guides/${g.slug}`])} />
        </div>
      </Sec>
      <VCta video={pageVideo(9)} title="Have a specific decision in front of you?" text="An engineer replies within 24 hours with a written plan: scope, timeline and cost." label="Get started" />
    </div>
  );
}
