import { PageTransition } from '@/components/layout/page-transition';
import Link from 'next/link';
import { ArrowRight, ChevronDown } from 'lucide-react';
import type { ActiveInterfaceLocale } from '@/lib/locale';
import { LANDING_COPY, PUBLIC_COPY } from '@/lib/public-copy';
import { BRAND_NAME } from '@/lib/brand';
import { landingDirections } from '@/lib/landing-directions';
import { PublicHeader } from '@/components/layout/public-header';
import { Brand } from '@/components/layout/brand';
import { HeroScene } from '@/components/landing/hero-scene';
import { ComputerStory } from '@/components/landing/computer-story';
import { LessonPreview } from '@/components/landing/lesson-preview';

const FAQ_LIMIT = 4;

export function Landing({ locale }: { locale: ActiveInterfaceLocale }) {
  const copy = PUBLIC_COPY[locale];
  const landing = LANDING_COPY[locale];
  // Course counts come from the real catalog, with the plural form of the language.
  const directions = landingDirections(locale);
  const headerCopy = {
    directions: landing.directions,
    how: landing.how,
    plans: landing.plans,
    questions: landing.questions,
    signIn: landing.signIn,
    openMenu: landing.openMenu,
    closeMenu: landing.closeMenu,
    start: copy.start,
    startShort: landing.startShort,
    platform: landing.footerPlatform,
  };
  return (
    <PageTransition>
      <main className="public-home overflow-x-clip !p-0">
        <PublicHeader copy={headerCopy} />

        <section aria-labelledby="landing-hero-heading" className="landing-hero landing-width">
          <div className="landing-copy">
            <p className="landing-eyebrow">{copy.eyebrow}</p>
            <h1 id="landing-hero-heading">
              {copy.heroLead} {copy.heroEmphasis} {copy.heroEnd}
            </h1>
            <p className="landing-description">{copy.heroDescription}</p>
            <div className="landing-actions">
              <Link
                href="/onboarding"
                transitionTypes={['nav-forward']}
                className="landing-action landing-primary"
              >
                {copy.start} <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link href="/career-test" className="landing-action landing-secondary">
                {locale === 'tg'
                  ? 'Тести интихоби касб'
                  : locale === 'ru'
                    ? 'Тест выбора профессии'
                    : 'Career Finder Quiz'}
              </Link>
            </div>
            <a href="#directions" className="landing-more">
              <ChevronDown size={17} aria-hidden="true" />
              {copy.seePlatform}
            </a>
          </div>
          <div className="landing-art">
            <HeroScene />
            <LessonPreview copy={landing.screen} />
          </div>
        </section>

        <ComputerStory
          title={landing.howTitle}
          directionTitle={landing.directionTitle}
          brand={BRAND_NAME}
          story={landing.story}
          directions={directions}
          locale={locale}
        />

        <section
          id="faq"
          aria-labelledby="public-faq-heading"
          className="landing-faq landing-width"
        >
          <h2 id="public-faq-heading">{landing.faqTitle}</h2>
          <div>
            {landing.faq.slice(0, FAQ_LIMIT).map((item) => (
              <details key={item.question} className="group">
                <summary>
                  {item.question}
                  <ChevronDown
                    size={19}
                    aria-hidden="true"
                    className="shrink-0 group-open:rotate-180"
                  />
                </summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="landing-cta landing-width glass-panel">
          <div>
            <h2>{copy.ctaTitle}</h2>
            <p>{copy.ctaDescription}</p>
          </div>
          <Link
            href="/courses"
            transitionTypes={['nav-forward']}
            className="landing-action gold-button"
          >
            {copy.ctaLink} <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </section>

        <footer className="landing-footer landing-width">
          <div>
            <Brand variant="public" />
            <small>
              © {new Date().getFullYear()} {BRAND_NAME}
            </small>
          </div>
          <nav aria-label={landing.footerDocuments}>
            <Link href="/privacy">{copy.privacyLabel}</Link>
            <Link href="/terms">{copy.termsLabel}</Link>
          </nav>
        </footer>
      </main>
    </PageTransition>
  );
}
