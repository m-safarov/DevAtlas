'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { CATEGORY_ICONS } from '@/components/courses/category-icons';
import type { LandingDirection } from '@/lib/landing-directions';
import type { LaptopStoryCopy } from '@/lib/landing-copy';
import type { InterfaceLocale } from '@/lib/locale';
import { ComputerStage } from './computer-stage';
import { LaptopStoryScreen } from './laptop-story-screen';
import { OPEN_THRESHOLD } from './stage-motion';

const STEP_INTERVAL_MS = 100;

export function ComputerStory({
  title,
  directionTitle,
  brand,
  story,
  directions,
  locale,
}: {
  title: string;
  directionTitle: string;
  brand: string;
  story: LaptopStoryCopy;
  directions: LandingDirection[];
  locale: InterfaceLocale;
}) {
  const track = useRef<HTMLDivElement>(null);
  const pinned = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const manualSelection = useRef(false);
  const visibleStep = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const { steps } = story;
  const totalSteps = steps.length + directions.length;

  useEffect(() => {
    let frame = 0;
    let scrollIndex = -1;
    let stepTimer = 0;
    function showStep(index: number) {
      visibleStep.current = index;
      setActiveIndex(index);
    }
    function advance() {
      stepTimer = 0;
      if (manualSelection.current || scrollIndex === visibleStep.current) return;
      showStep(visibleStep.current + Math.sign(scrollIndex - visibleStep.current));
      if (visibleStep.current !== scrollIndex)
        stepTimer = window.setTimeout(advance, STEP_INTERVAL_MS);
    }
    const update = () => {
      frame = 0;
      const element = track.current;
      const panel = pinned.current;
      if (!element || !panel) return;
      const panelStyle = getComputedStyle(panel);
      if (panelStyle.position !== 'sticky') {
        // Short viewports and reduced motion use the step controls without a pinned scroll track.
        if (scrollIndex === -1) progress.current = OPEN_THRESHOLD + 0.04;
        scrollIndex = 0;
        return;
      }
      const top = parseFloat(panelStyle.top) || 0;
      const range = Math.max(1, element.offsetHeight - panel.offsetHeight);
      const value = Math.min(1, Math.max(0, (top - element.getBoundingClientRect().top) / range));
      // First 16% of scroll raises the display into reading position; remaining 84% steps through all 10 screens.
      const normalized =
        value <= OPEN_THRESHOLD ? 0 : (value - OPEN_THRESHOLD) / (1 - OPEN_THRESHOLD);
      const index = Math.min(totalSteps - 1, Math.floor(normalized * totalSteps));
      if (!manualSelection.current || index !== scrollIndex) {
        progress.current = value;
        manualSelection.current = false;
      }
      if (index === scrollIndex) return;
      const firstPosition = scrollIndex === -1;
      scrollIndex = index;
      if (firstPosition || value <= 0 || value >= 1) {
        window.clearTimeout(stepTimer);
        stepTimer = 0;
        showStep(index);
      } else if (!stepTimer) {
        advance();
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(stepTimer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [totalSteps]);

  const handleSelectStep = (index: number) => {
    manualSelection.current = true;
    visibleStep.current = index;
    setActiveIndex(index);
    // Ensure clicking any step opens the laptop lid smoothly and jumps cleanly to that slide.
    progress.current =
      totalSteps > 1
        ? OPEN_THRESHOLD + 0.04 + (index / (totalSteps - 1)) * (1 - OPEN_THRESHOLD - 0.04)
        : 0.25;
  };

  const activeDirection =
    activeIndex >= steps.length ? directions[activeIndex - steps.length] : null;
  const activeStep = activeIndex < steps.length ? steps[activeIndex] : null;

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-computer-heading"
      className="landing-width landing-story"
    >
      <div className="landing-story-heading">
        <p className="landing-eyebrow">{story.demo}</p>
        <h2 id="how-computer-heading">{title}</h2>
        <p className="mt-3 text-base leading-relaxed">{story.intro}</p>
      </div>

      <div id="directions" ref={track} data-laptop-track className="landing-track">
        <div ref={pinned} className="sticky landing-pinned">
          <div className="relative min-w-0 w-full">
            <ComputerStage
              variant="story"
              screen={
                <LaptopStoryScreen
                  brand={brand}
                  story={story}
                  directions={directions}
                  locale={locale}
                  active={activeIndex}
                />
              }
              progress={progress}
              className="landing-laptop"
            />
          </div>

          <div className="glass-panel landing-story-panel">
            {/* Workflow steps 01 - 04 */}
            <div
              role="group"
              aria-label={story.controls}
              className="grid grid-cols-2 gap-2 md:grid-cols-4 lg:grid-cols-2"
            >
              {steps.map((step, index) => (
                <button
                  key={step.title}
                  type="button"
                  aria-pressed={index === activeIndex}
                  onClick={() => handleSelectStep(index)}
                  className="landing-step"
                >
                  <span aria-hidden="true" className="landing-step-number">
                    0{index + 1}
                  </span>
                  <span className="min-w-0">{step.title}</span>
                </button>
              ))}
            </div>

            {/* Active step description / CTA */}
            <div className="landing-summary">
              {activeStep ? (
                <p className="m-0">{activeStep.description}</p>
              ) : activeDirection ? (
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <span className="font-semibold">
                    {activeDirection.label} · {activeDirection.countLabel}
                  </span>
                  <Link
                    href={`/courses/category/${activeDirection.id}`}
                    className="landing-direction-link"
                  >
                    <span>{activeDirection.label}</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              ) : null}
            </div>

            {/* Integrated Directions 05 - 10 inside the laptop showcase */}
            <div className="mt-3">
              <div className="mb-2 flex items-center justify-between px-1">
                <h3 className="landing-direction-title">{directionTitle}</h3>
                <span className="landing-step-number">
                  0{steps.length + 1}–{String(totalSteps).padStart(2, '0')}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-2">
                {directions.map((category, idx) => {
                  const stepIdx = steps.length + idx;
                  const Icon = CATEGORY_ICONS[category.id];
                  const selected = activeIndex === stepIdx;
                  return (
                    <Link
                      key={category.id}
                      href={`/courses/category/${category.id}`}
                      onPointerMove={(event) => {
                        // Scrolling a card under a stationary pointer should not change the selection.
                        if (event.pointerType !== 'touch' && !selected) handleSelectStep(stepIdx);
                      }}
                      onFocus={() => handleSelectStep(stepIdx)}
                      className="landing-topic"
                      data-selected={selected || undefined}
                    >
                      <span className="landing-topic-icon">
                        <Icon size={16} aria-hidden="true" />
                      </span>
                      <span className="landing-topic-text">
                        <strong className="block text-[13px] font-semibold [overflow-wrap:anywhere]">
                          <span className="landing-step-number mr-1">
                            {String(stepIdx + 1).padStart(2, '0')}
                          </span>
                          {category.label}
                        </strong>
                        <small className="block text-xs">{category.countLabel}</small>
                      </span>
                      <ArrowRight size={14} aria-hidden="true" className="shrink-0" />
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
        {/* Balanced scroll track: enough travel for lid open + 10 steps without feeling endless or jumpy. */}
        <div aria-hidden="true" className="landing-travel" />
      </div>
    </section>
  );
}
