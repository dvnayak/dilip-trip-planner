"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

type Slide = {
  src: string;
  place: string;
  city: string;
  /** The photographer, as Wikimedia Commons credits them. */
  artist: string;
  license: string;
  licenseUrl: string;
  /** The photo's page on Wikimedia Commons. */
  source: string;
};

/** Free-licensed photos from Wikimedia Commons, one per region of India. */
const SLIDES: Slide[] = [
  {
    src: "/images/destinations/taj-mahal.jpg",
    place: "Taj Mahal",
    city: "Agra",
    artist: "Yann; edited by King of Hearts",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    source: "https://commons.wikimedia.org/wiki/File:Taj_Mahal,_Agra,_India_edit2.jpg",
  },
  {
    src: "/images/destinations/hawa-mahal.jpg",
    place: "Hawa Mahal",
    city: "Jaipur",
    artist: "Chainwit.",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    source: "https://commons.wikimedia.org/wiki/File:Hawa_Mahal_east_facade_(14-07-2022).jpg",
  },
  {
    src: "/images/destinations/golden-temple.jpg",
    place: "Golden Temple",
    city: "Amritsar",
    artist: "Bernard Gagnon",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    source: "https://commons.wikimedia.org/wiki/File:Golden_Temple,_Amritsar_01.jpg",
  },
  {
    src: "/images/destinations/gateway-of-india.jpg",
    place: "Gateway of India",
    city: "Mumbai",
    artist: "Joe Ravi",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    source: "https://commons.wikimedia.org/wiki/File:Gateway_Of_India.jpg",
  },
  {
    src: "/images/destinations/mysore-palace.jpg",
    place: "Mysore Palace",
    city: "Mysuru",
    artist: "Whistleraja",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    source: "https://commons.wikimedia.org/wiki/File:Mysore_Palace_-_Amba_Vilas_Palace.jpg",
  },
  {
    src: "/images/destinations/victoria-memorial.jpg",
    place: "Victoria Memorial",
    city: "Kolkata",
    artist: "Bernard Gagnon",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    source: "https://commons.wikimedia.org/wiki/File:Victoria_Memorial,_Kolkata_-_West_facade_01.jpg",
  },
];

/** How long each photo stays before fading to the next. */
const SLIDE_MS = 6000;

/**
 * Full-window background that crossfades between photos of top destinations,
 * with a caption crediting the current photo (the licenses require it).
 * Visitors who ask for reduced motion get one still photo; anyone can pause.
 */
export function DestinationSlideshow() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Follow the device's "reduce motion" setting, including if it changes.
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (paused || reducedMotion) return;
    const timer = setInterval(
      () => setIndex((i) => (i + 1) % SLIDES.length),
      SLIDE_MS,
    );
    return () => clearInterval(timer);
  }, [paused, reducedMotion]);

  const current = SLIDES[index];

  return (
    <>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0">
        {SLIDES.map((slide, i) => (
          <Image
            key={slide.src}
            src={slide.src}
            alt=""
            fill
            sizes="100vw"
            preload={i === 0}
            className={`object-cover object-center transition-opacity duration-[1500ms] ease-in-out ${
              i === index ? "opacity-100" : "opacity-0"
            }`}
          />
        ))}
        {/* Dark wash so white text stays readable over bright photos */}
        <div className="bg-photo-wash absolute inset-0" />
      </div>

      <div className="fixed bottom-3 right-3 z-10 flex max-w-[calc(100vw-1.5rem)] items-center gap-2 rounded-full border border-white/15 bg-slate-950/60 py-1 pl-3 pr-1 text-xs text-white/70 backdrop-blur-sm">
        <p className="truncate">
          <span className="font-medium text-white/90">
            {current.place}, {current.city}
          </span>{" "}
          · Photo:{" "}
          <a href={current.source} className="underline hover:text-white">
            {current.artist}
          </a>
          ,{" "}
          <a href={current.licenseUrl} className="underline hover:text-white">
            {current.license}
          </a>
        </p>
        {!reducedMotion && (
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Play background slideshow" : "Pause background slideshow"}
            className="shrink-0 rounded-full px-2 py-0.5 text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-200"
          >
            {paused ? "▶" : "❚❚"}
          </button>
        )}
      </div>
    </>
  );
}
