'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import {
  EmblaCarouselType,
  EmblaEventType,
  EmblaOptionsType,
} from 'embla-carousel';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ScaleCarouselProps {
  children: React.ReactNode;
  options?: EmblaOptionsType;
  className?: string;
  viewportClassName?: string;
  containerClassName?: string;
  slideClassName?: string;
  slideInnerClassName?: string;
  desktopGridClassName?: string;
  desktopBreakpoint?: 'md' | 'lg';
  minScale?: number;
  minOpacity?: number;
  showControls?: boolean;
  showArrows?: boolean;
  showDots?: boolean;
  ariaLabel?: string;
}

const numberWithinRange = (number: number, min: number, max: number): number =>
  Math.min(Math.max(number, min), max);

export function ScaleCarousel({
  children,
  options,
  className,
  viewportClassName,
  containerClassName,
  slideClassName,
  slideInnerClassName,
  desktopGridClassName = 'lg:grid-cols-3',
  desktopBreakpoint = 'lg',
  minScale = 0.90,
  minOpacity = 0.75,
  showControls = true,
  showArrows = true,
  showDots = true,
  ariaLabel,
}: ScaleCarouselProps) {
  const slides = React.Children.toArray(children);

  const breakpointQuery =
    desktopBreakpoint === 'md' ? '(min-width: 768px)' : '(min-width: 1024px)';

  const emblaOptions: EmblaOptionsType = {
    loop: false,
    align: 'center',
    containScroll: false,
    dragThreshold: 10,
    breakpoints: {
      [breakpointQuery]: { active: false },
      ...(options?.breakpoints || {}),
    },
    ...options,
  };

  const [emblaRef, emblaApi] = useEmblaCarousel(emblaOptions);
  const tweenNodes = useRef<HTMLElement[]>([]);

  // Navigation states
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [scrollSnaps, setScrollSnaps] = useState<number[]>([]);
  const [prevBtnDisabled, setPrevBtnDisabled] = useState(true);
  const [nextBtnDisabled, setNextBtnDisabled] = useState(true);

  // Set tween nodes from slide inner wrappers
  const setTweenNodes = useCallback((api: EmblaCarouselType): void => {
    tweenNodes.current = api.slideNodes().map((slideNode) => {
      const inner = slideNode.querySelector('.bookify-scale-slide-inner') as HTMLElement;
      return inner || (slideNode as HTMLElement);
    });
  }, []);

  // Scale tween calculation following Embla scroll progress
  const tweenScale = useCallback(
    (api: EmblaCarouselType, eventName?: EmblaEventType) => {
      const snapList = api.scrollSnapList();
      if (!snapList || snapList.length <= 1) {
        tweenNodes.current.forEach((node) => {
          if (node) {
            node.style.transform = '';
            node.style.opacity = '';
            node.style.zIndex = '';
          }
        });
        return;
      }

      // Respect prefers-reduced-motion
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (prefersReducedMotion) {
        tweenNodes.current.forEach((node) => {
          if (node) {
            node.style.transform = '';
            node.style.opacity = '';
            node.style.zIndex = '';
          }
        });
        return;
      }

      const engine = api.internalEngine();
      const scrollProgress = api.scrollProgress();
      const slidesInView = api.slidesInView();
      const isScrollEvent = eventName === 'scroll';

      // Snap distance between adjacent slides
      const snapDistance =
        snapList.length > 1 ? Math.abs(snapList[1] - snapList[0]) || 1 : 1;

      snapList.forEach((scrollSnap, snapIndex) => {
        let diffToTarget = scrollSnap - scrollProgress;
        const slidesInSnap = engine.slideRegistry[snapIndex];
        if (!slidesInSnap) return;

        slidesInSnap.forEach((slideIndex) => {
          if (isScrollEvent && !slidesInView.includes(slideIndex)) return;

          if (engine.options.loop) {
            engine.slideLooper.loopPoints.forEach((loopItem) => {
              const target = loopItem.target();

              if (slideIndex === loopItem.index && target !== 0) {
                const sign = Math.sign(target);

                if (sign === -1) {
                  diffToTarget = scrollSnap - (1 + scrollProgress);
                }
                if (sign === 1) {
                  diffToTarget = scrollSnap + (1 - scrollProgress);
                }
              }
            });
          }

          // Normalized distance: 0 = active / centered, 1 = 1 snap away
          const normalizedDiff = Math.abs(diffToTarget) / snapDistance;

          // Scale & opacity interpolation
          const scaleDrop = normalizedDiff * (1 - minScale);
          const scaleVal = numberWithinRange(1 - scaleDrop, minScale, 1);

          const opacityDrop = normalizedDiff * (1 - minOpacity);
          const opacityVal = numberWithinRange(1 - opacityDrop, minOpacity, 1);

          const tweenNode = tweenNodes.current[slideIndex];
          if (tweenNode) {
            tweenNode.style.transform = `scale(${scaleVal.toFixed(4)})`;
            tweenNode.style.opacity = opacityVal.toFixed(3);
            tweenNode.style.zIndex = normalizedDiff < 0.5 ? '2' : '1';
          }
        });
      });
    },
    [minScale, minOpacity]
  );

  // Arrow & Dot button handlers
  const onPrevButtonClick = useCallback(() => {
    if (!emblaApi) return;
    emblaApi.scrollPrev();
  }, [emblaApi]);

  const onNextButtonClick = useCallback(() => {
    if (!emblaApi) return;
    emblaApi.scrollNext();
  }, [emblaApi]);

  const onDotButtonClick = useCallback(
    (index: number) => {
      if (!emblaApi) return;
      emblaApi.scrollTo(index);
    },
    [emblaApi]
  );

  const onSelect = useCallback((api: EmblaCarouselType) => {
    setSelectedIndex(api.selectedScrollSnap());
    setPrevBtnDisabled(!api.canScrollPrev());
    setNextBtnDisabled(!api.canScrollNext());
  }, []);

  const onInit = useCallback((api: EmblaCarouselType) => {
    setScrollSnaps(api.scrollSnapList());
  }, []);

  useEffect(() => {
    if (!emblaApi) return;

    onInit(emblaApi);
    onSelect(emblaApi);
    setTweenNodes(emblaApi);
    tweenScale(emblaApi);

    const onReInit = () => {
      onInit(emblaApi);
      onSelect(emblaApi);
      setTweenNodes(emblaApi);
      tweenScale(emblaApi);
    };

    const onScroll = () => {
      tweenScale(emblaApi, 'scroll');
    };

    const onSlideFocus = () => {
      tweenScale(emblaApi, 'slideFocus');
    };

    emblaApi
      .on('reInit', onReInit)
      .on('select', onSelect)
      .on('scroll', onScroll)
      .on('slideFocus', onSlideFocus);

    return () => {
      emblaApi
        .off('reInit', onReInit)
        .off('select', onSelect)
        .off('scroll', onScroll)
        .off('slideFocus', onSlideFocus);
    };
  }, [emblaApi, onInit, onSelect, setTweenNodes, tweenScale]);

  // Re-init when slide count changes
  useEffect(() => {
    if (emblaApi) {
      emblaApi.reInit();
    }
  }, [emblaApi, slides.length]);

  return (
    <div
      className={cn(
        'bookify-scale-carousel w-full max-w-full',
        desktopBreakpoint === 'md'
          ? 'bookify-scale-carousel-md'
          : 'bookify-scale-carousel-lg',
        className
      )}
      role="region"
      aria-label={ariaLabel || 'Carousel'}
    >
      <div className={cn('bookify-scale-viewport', viewportClassName)} ref={emblaRef}>
        <div
          className={cn(
            'bookify-scale-container',
            desktopBreakpoint === 'md' ? 'md:grid md:gap-6' : 'lg:grid lg:gap-6',
            desktopGridClassName,
            containerClassName
          )}
        >
          {slides.map((slide, index) => (
            <div
              className={cn('bookify-scale-slide', slideClassName)}
              key={index}
              role="group"
              aria-roledescription="slide"
              aria-label={`Slide ${index + 1} of ${slides.length}`}
            >
              <div
                className={cn('bookify-scale-slide-inner', slideInnerClassName)}
              >
                {slide}
              </div>
            </div>
          ))}
        </div>
      </div>

      {showControls && slides.length > 1 && (
        <div
          className={cn(
            'bookify-scale-controls flex items-center justify-between sm:justify-center gap-3 sm:gap-4 mt-2 px-2',
            desktopBreakpoint === 'md' ? 'md:hidden' : 'lg:hidden'
          )}
        >
          {showArrows && (
            <button
              type="button"
              onClick={onPrevButtonClick}
              disabled={prevBtnDisabled}
              aria-label="Previous slide"
              className="h-9 w-9 rounded-full clay-sm flex items-center justify-center text-primary transition-all duration-200 hover:scale-105 active:scale-95 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}

          {showDots && (
            <div
              className="flex items-center gap-2"
              role="tablist"
              aria-label={ariaLabel ? `${ariaLabel} slides` : 'Slide navigation'}
            >
              {scrollSnaps.map((_, index) => {
                const isSelected = index === selectedIndex;
                return (
                  <button
                    key={index}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-label={`Go to slide ${index + 1}`}
                    onClick={() => onDotButtonClick(index)}
                    className={cn(
                      'h-2.5 rounded-full transition-all duration-300 cursor-pointer',
                      isSelected
                        ? 'w-7 bg-primary shadow-xs'
                        : 'w-2.5 bg-[#E6D2B8] hover:bg-[#D6A84B]/70'
                    )}
                  />
                );
              })}
            </div>
          )}

          {showArrows && (
            <button
              type="button"
              onClick={onNextButtonClick}
              disabled={nextBtnDisabled}
              aria-label="Next slide"
              className="h-9 w-9 rounded-full clay-sm flex items-center justify-center text-primary transition-all duration-200 hover:scale-105 active:scale-95 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
