import React, { useEffect, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import { RadarEvent } from '../../types';
import { formatCDF } from '../../utils/formatters';

const activityLabel = (event: RadarEvent) =>
  event.activityType || (event.sectionTag === 'FESTIVAL' ? 'Festival' : 'Concert');

export const FeaturedEventCarousel: React.FC<{
  events: RadarEvent[];
  onDetails: (event: RadarEvent) => void;
  onTickets: (event: RadarEvent) => void;
}> = ({ events, onDetails, onTickets }) => {
  const slides = events.slice(0, 5);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeEvent = slides.length ? slides[activeIndex % slides.length] : null;

  useEffect(() => {
    setActiveIndex((index) => (slides.length ? index % slides.length : 0));
    if (slides.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  if (!activeEvent) return null;

  const move = (direction: -1 | 1) => {
    setActiveIndex((index) => (index + direction + slides.length) % slides.length);
  };

  return (
    <section
      aria-label="Événements à la une"
      aria-roledescription="carrousel"
      className="relative isolate min-h-[25rem] overflow-hidden rounded-3xl border border-[#2B2B2B] bg-[#0A0A0A] sm:min-h-[30rem]"
    >
      <img
        key={activeEvent.id}
        src={activeEvent.imageUrl}
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-[#0A0A0A]/70" />

      <div className="relative z-10 flex min-h-[25rem] flex-col justify-between p-5 sm:min-h-[30rem] sm:p-8 lg:p-10">
        <div className="flex items-start justify-between gap-4">
          <span className="rounded-full border border-white/30 bg-[#0A0A0A]/75 px-3 py-1.5 text-[11px] font-heading font-semibold uppercase tracking-wide text-white">
            {activityLabel(activeEvent)} à la une
          </span>

          {slides.length > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => move(-1)}
                aria-label="Événement précédent"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-[#0A0A0A]/75 text-white transition-colors hover:border-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => move(1)}
                aria-label="Événement suivant"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-[#0A0A0A]/75 text-white transition-colors hover:border-white"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        <div className="min-w-0 max-w-3xl space-y-4 py-6 sm:py-8">
          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium uppercase tracking-wide text-white">
            <span className="inline-flex min-w-0 max-w-full items-start gap-2">
              <CalendarDays className="h-4 w-4 text-[#FF2E4D]" />
              <span className="min-w-0 break-words">{activeEvent.dateLabel}</span>
            </span>
            <span className="inline-flex min-w-0 max-w-full items-start gap-2">
              <MapPin className="h-4 w-4 text-[#FF2E4D]" />
              <span className="min-w-0 break-words">{activeEvent.venueName} · {activeEvent.commune}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => onDetails(activeEvent)}
            className="block text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            <h2 className="rf-display min-w-0 max-w-full break-words text-4xl uppercase leading-[1.05] text-white sm:text-5xl lg:text-6xl">
              {activeEvent.title}
            </h2>
          </button>
          <p className="max-w-2xl break-words text-sm font-medium text-white sm:text-lg">
            {activeEvent.description}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button type="button" onClick={() => onTickets(activeEvent)} className="btn-rf-primary">
              Réserver mon billet <span aria-hidden="true">→</span>
            </button>
            <span className="text-sm font-semibold text-white tnum">Dès {formatCDF(activeEvent.priceFromCDF)}</span>
          </div>
        </div>

        {slides.length > 1 && (
          <div className="flex items-center gap-2" aria-label="Choisir un événement à la une">
            {slides.map((event, index) => (
              <button
                key={event.id}
                type="button"
                aria-label={`Afficher ${event.title}`}
                aria-pressed={index === activeIndex % slides.length}
                onClick={() => setActiveIndex(index)}
                className={`h-1.5 rounded-full transition-all ${index === activeIndex % slides.length ? 'w-8 bg-white' : 'w-2 bg-white/45 hover:bg-white/80'}`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
