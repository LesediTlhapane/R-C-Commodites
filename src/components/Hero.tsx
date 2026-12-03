import { useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, ShieldCheck, Truck, Phone } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { ShopButton } from "./ShopButton";
import { PERFORMANCE_EASE, TACTILE_EASE } from "../lib/motionTokens";

import logoAsset from "../assets/rc-logo.png";
import vredesteinLogoAsset from "../assets/vredestein-logo.png";
import pirelliLogoAsset from "../assets/pirelli logo.jpg";
import metzelerLogoAsset from "../assets/Screenshot 2026-12-03 151343.png";
import kendaLogoAsset from "../assets/kenda.jpg";
import tyre2Asset from "../assets/tyre2.jpg";
import superbikeAsset from "../assets/01ecd86a0585bbcc8e8bb93c9de047f7.jpg";
import tyreMacroAsset from "../assets/0203d32f4212b2e0b2a9df4b0f0db2f3.jpg";
import riderTrackAsset from "../assets/a2e33fb2f4a33ac97cd10c97f2d215ed.jpg";
import pirelliPromotionalAsset from "../assets/pr1.jpg";
import pirelliRossoIITreadAsset from "../assets/prd.jpg";
import pirelliRossoTyreAsset from "../assets/ros.jpg";
import tyreTreadMacroAsset from "../assets/p1.jpg";
import { resolveAsset } from "../lib/assetHelper";

interface HeroProps {
  onScrollTo: (id: string) => void;
}

const tyreBrands = [
  { name: "Vredestein", logo: vredesteinLogoAsset },
  { name: "Pirelli", logo: pirelliLogoAsset },
  { name: "Metzeler", logo: metzelerLogoAsset },
  { name: "Kenda", logo: kendaLogoAsset },
];

const heroMediaItems = [
  {
    src: resolveAsset(["cf1351f6", "cf13", "cornering"], riderTrackAsset),
    alt: "Superbike knee-down track cornering",
    label: "Cornering Grip",
    badge: "Track Attack",
    aspect: "object-cover",
    caption: "Extreme Lean Stability & Dual-Compound Shoulder Grip",
  },
  {
    src: vredesteinLogoAsset,
    alt: "Vredestein logo",
    label: "Vredestein",
    badge: "Since 1909",
    aspect: "object-contain p-8 sm:p-12 bg-neutral-950",
    caption: "Vredestein · European Premium Motorcycle Tyre Engineering Since 1909",
  },
  {
    src: pirelliPromotionalAsset,
    alt: "Pirelli motorcycle tyre promotional image",
    label: "Pirelli Performance",
    badge: "Pirelli",
    aspect: "object-cover",
    caption: "Pirelli motorcycle tyre performance",
  },
  {
    src: pirelliRossoIITreadAsset,
    alt: "Close-up of a Pirelli Rosso II motorcycle tyre",
    label: "Pirelli Rosso II",
    badge: "Sport Tread",
    aspect: "object-cover",
    caption: "Close-up of Pirelli Rosso II tread and sidewall",
  },
  {
    src: pirelliRossoTyreAsset,
    alt: "Pirelli Diablo Rosso motorcycle tyre",
    label: "Diablo Rosso",
    badge: "Pirelli",
    aspect: "object-cover",
    caption: "Pirelli Diablo Rosso motorcycle tyre",
  },
  {
    src: logoAsset,
    alt: "R&C Commodities logo",
    label: "R&C Commodities",
    badge: "Local Supply & Fitment",
    aspect: "object-contain p-8 sm:p-12 bg-neutral-950",
    caption: "R&C Commodities · Motorcycle tyre supply & fitting in Selby, Johannesburg",
  },
  {
    src: resolveAsset(["IMG_4936", "IMG4936", "4936", "warehouse"], tyre2Asset),
    alt: "Vredestein Centauro motorcycle tyre stock pair",
    label: "Centauro Tyre Stock",
    badge: "Official Stock",
    aspect: "object-contain p-4 sm:p-6",
    caption: "Centauro Sport Touring & Super Sport Profile Stock in Selby",
  },
  {
    src: resolveAsset(["IMG_4940", "IMG4940", "4940"], tyreMacroAsset),
    alt: "Macro close-up of motorcycle tyre tread and siping",
    label: "Tread Siping",
    badge: "Tread Detail",
    aspect: "object-cover",
    caption: "Tread patterns made for grip and confident water evacuation",
  },
  {
    src: tyreTreadMacroAsset,
    alt: "Dark macro photograph of motorcycle tyre tread",
    label: "Tread Detail",
    badge: "Performance",
    aspect: "object-cover",
    caption: "A close look at motorcycle tyre tread and compound texture",
  },
  {
    src: resolveAsset(["4441b341", "4441", "ducati", "superbike"], superbikeAsset),
    alt: "High-performance superbike ready for the road",
    label: "Superbike Stance",
    badge: "Ready to Fit",
    aspect: "object-cover",
    caption: "Zero-Degree Steel Belt Stability on Naked & Superbike Chassis",
  },
];

export function Hero({ onScrollTo }: HeroProps) {
  const [photoIdx, setPhotoIdx] = useState(0);

  const prevPhoto = () => {
    setPhotoIdx((curr) => (curr === 0 ? heroMediaItems.length - 1 : curr - 1));
  };

  const nextPhoto = () => {
    setPhotoIdx((curr) => (curr === heroMediaItems.length - 1 ? 0 : curr + 1));
  };

  return (
    <section className="relative overflow-hidden border-b border-border bg-background/50">
      <div className="hero-particles" aria-hidden="true">
        {Array.from({ length: 32 }, (_, index) => (
          <span className="hero-particle" key={index} />
        ))}
      </div>
      <div className="relative z-10 mx-auto max-w-[1400px] px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          {/* Left Hero Narrative — 4-Stage Performance Entrance */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            {/* Stage 1: Brand badge / Origin */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08, ease: PERFORMANCE_EASE }}
              className="mb-5 flex flex-wrap items-center gap-3"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs sm:text-[13px] font-bold uppercase tracking-[0.16em] text-foreground-muted shadow-xs">
                <span className="size-2 rounded-full bg-primary animate-pulse" />
                Four established tyre brands
              </div>
              <div className="grid w-full max-w-xl grid-cols-4 gap-2 sm:w-auto">
                {tyreBrands.map((brand) => (
                  <div
                    key={brand.name}
                    className="flex min-w-0 flex-col items-center justify-center gap-1 rounded-lg border border-neutral-800 bg-neutral-950 px-2 py-1.5 shadow-md"
                  >
                    <img
                      src={brand.logo}
                      alt=""
                      aria-hidden="true"
                      className="h-6 w-full object-contain"
                    />
                    <span className="text-[9px] font-bold uppercase tracking-wide text-neutral-300">
                      {brand.name}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Narrative */}
            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.18, ease: PERFORMANCE_EASE }}
              className="mt-2 max-w-xl text-base sm:text-lg leading-relaxed text-foreground-muted"
            >
              Explore motorcycle tyres from <strong className="text-foreground font-bold">Vredestein, Pirelli, Metzeler and Kenda</strong>, with professional supply and fitment from Selby, Johannesburg. Discover Vredestein Centauro ST and NS alongside a broader choice for sport, touring and adventure riding.
            </motion.p>

            {/* Stage 4: Quick Action CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.38, ease: PERFORMANCE_EASE }}
              className="mt-8 flex flex-wrap items-center gap-3.5"
            >
              <ShopButton onClick={() => onScrollTo("finder")}>
                Find Your Tyre <ArrowRight size={17} />
              </ShopButton>

              <ShopButton variant="outline" onClick={() => onScrollTo("tyres")}>
                Shop Tyres
              </ShopButton>

              <motion.button
                whileHover={{ x: 3, transition: { duration: 0.18, ease: TACTILE_EASE } }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onScrollTo("combos")}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold tracking-wider text-foreground-muted hover:text-foreground transition-colors cursor-pointer"
              >
                <span>Matched Combos (Save up to R650)</span>
                <ArrowRight size={13} />
              </motion.button>
            </motion.div>

            {/* Range Quick Badges Matrix */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.48, ease: PERFORMANCE_EASE }}
              className="mt-10 grid max-w-xl grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-0 border-y border-border py-4 text-xs"
            >
              <div className="sm:pr-3">
                <span className="block font-display text-base text-steel">Centauro ST</span>
                <span className="text-foreground-muted text-[11px] block mt-0.5">From R1,350 (Touring)</span>
              </div>
              <div className="sm:border-l sm:border-border sm:px-3">
                <span className="block font-display text-base text-primary">Centauro NS</span>
                <span className="text-foreground-muted text-[11px] block mt-0.5">From R1,900 (Sport)</span>
              </div>
              <div className="sm:border-l sm:border-border sm:px-3">
                <span className="block font-display text-base text-amber-500 font-black">Combos</span>
                <span className="text-foreground-muted text-[11px] block mt-0.5">From R2,940 (Pairs)</span>
              </div>
              <div className="sm:border-l sm:border-border sm:pl-3">
                <span className="block font-display text-base text-foreground">17-inch</span>
                <span className="text-foreground-muted text-[11px] block mt-0.5">120 to 200 sizes</span>
              </div>
            </motion.div>
          </div>

          {/* Right Showcase: Interactive Multi-Angle Gallery */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97, x: 24 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            transition={{ duration: 0.75, delay: 0.2, ease: PERFORMANCE_EASE }}
            className="lg:col-span-6 flex flex-col gap-3.5"
          >
            <div className="group relative aspect-[16/11] overflow-hidden rounded-2xl border border-border bg-neutral-950 shadow-2xl">
              <AnimatePresence mode="wait">
                <motion.img
                  key={photoIdx}
                  src={heroMediaItems[photoIdx].src}
                  alt={heroMediaItems[photoIdx].alt}
                  initial={{ opacity: 0, scale: 1.03 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.99 }}
                  transition={{ duration: 0.35, ease: PERFORMANCE_EASE }}
                  className={`h-full w-full ${heroMediaItems[photoIdx].aspect}`}
                />
              </AnimatePresence>

              {/* Photo Badge */}
              <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
                <span className="rounded-md bg-neutral-900/90 backdrop-blur-sm px-3 py-1 text-[10px] font-black uppercase tracking-wider text-amber-400 border border-neutral-700 shadow-md">
                  {heroMediaItems[photoIdx].badge}
                </span>
                <span className="rounded-md bg-neutral-950/80 backdrop-blur-sm px-2.5 py-1 text-[10px] font-bold text-neutral-300">
                  {photoIdx + 1} / {heroMediaItems.length}
                </span>
              </div>

              {/* Prev / Next Arrows */}
              <motion.button
                type="button"
                aria-label="Previous view"
                onClick={prevPhoto}
                whileHover={{ scale: 1.1, backgroundColor: "var(--color-primary)" }}
                whileTap={{ scale: 0.92 }}
                transition={{ duration: 0.15, ease: TACTILE_EASE }}
                className="absolute left-3 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-neutral-900/80 text-white backdrop-blur-sm shadow-lg cursor-pointer"
              >
                <ChevronLeft size={22} />
              </motion.button>
              <motion.button
                type="button"
                aria-label="Next view"
                onClick={nextPhoto}
                whileHover={{ scale: 1.1, backgroundColor: "var(--color-primary)" }}
                whileTap={{ scale: 0.92 }}
                transition={{ duration: 0.15, ease: TACTILE_EASE }}
                className="absolute right-3 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-neutral-900/80 text-white backdrop-blur-sm shadow-lg cursor-pointer"
              >
                <ChevronRight size={22} />
              </motion.button>

              {/* Bottom Caption Overlay */}
              <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-neutral-950 via-neutral-950/80 to-transparent p-4 sm:p-5">
                <motion.p
                  key={`label-${photoIdx}`}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className="font-display text-sm sm:text-base font-bold text-white tracking-wide uppercase"
                >
                  {heroMediaItems[photoIdx].label}
                </motion.p>
                <motion.p
                  key={`caption-${photoIdx}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3 }}
                  className="mt-0.5 text-xs text-neutral-300 line-clamp-1"
                >
                  {heroMediaItems[photoIdx].caption}
                </motion.p>
              </div>
            </div>

            {/* Gallery Thumbnails row */}
            <div className="grid grid-cols-5 gap-2">
              {heroMediaItems.map((item, idx) => (
                <motion.button
                  key={idx}
                  onClick={() => setPhotoIdx(idx)}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ duration: 0.15, ease: TACTILE_EASE }}
                  className={`group relative aspect-[4/3] overflow-hidden rounded-lg border cursor-pointer ${
                    photoIdx === idx
                      ? "border-primary ring-2 ring-primary/40 shadow-md bg-neutral-900"
                      : "border-border bg-surface-soft hover:border-neutral-400 opacity-70 hover:opacity-100"
                  }`}
                >
                  <img
                    src={item.src}
                    alt={item.label}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-neutral-950/20 group-hover:bg-transparent" />
                </motion.button>
              ))}
            </div>

            {/* Quick trust strip under gallery */}
            <div className="rounded-xl border border-border bg-card p-3.5 shadow-xs flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="inline-block rounded bg-amber-400 px-2 py-0.5 text-[10px] font-black uppercase text-neutral-950">
                  Four tyre brands
                </span>
                <span className="font-bold text-foreground">Supply &amp; fitment</span>
              </div>
              <div className="text-right">
                <span className="font-display font-bold text-primary mr-2">ST from R1,350</span>
                <span className="text-amber-500 font-bold">NS from R1,900</span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* High-Impact Trust & Conversion Pillars Strip with Staggered Entrance */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.65, ease: PERFORMANCE_EASE }}
          className="mt-12 grid gap-3 sm:grid-cols-3 lg:grid-cols-3 pt-6 border-t border-border"
        >
          <motion.div
            whileHover={{ y: -3, transition: { duration: 0.18, ease: PERFORMANCE_EASE } }}
            className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 shadow-xs"
          >
            <span className="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary shrink-0">
              <ShieldCheck size={19} />
            </span>
            <div>
              <strong className="block font-display text-sm uppercase text-foreground">100% Genuine Tyres</strong>
              <span className="text-xs text-foreground-muted leading-relaxed">Direct Dutch European factory import with verified date codes.</span>
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -3, transition: { duration: 0.18, ease: PERFORMANCE_EASE } }}
            className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 shadow-xs"
          >
            <span className="grid size-9 place-items-center rounded-lg bg-emerald-500/10 text-emerald-600 shrink-0">
              <Truck size={19} />
            </span>
            <div>
              <strong className="block font-display text-sm uppercase text-foreground">Fast Courier Nationwide</strong>
              <span className="text-xs text-foreground-muted leading-relaxed">Safe, reliable courier dispatch across South Africa.</span>
            </div>
          </motion.div>

          <motion.div
            whileHover={{ y: -3, transition: { duration: 0.18, ease: PERFORMANCE_EASE } }}
            className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 shadow-xs"
          >
            <span className="grid size-9 place-items-center rounded-lg bg-steel/10 text-steel shrink-0">
              <Phone size={19} />
            </span>
            <div>
              <strong className="block font-display text-sm uppercase text-foreground">Talk to Costa or Dhevan</strong>
              <span className="text-xs text-foreground-muted leading-relaxed">Direct expert sizing advice via phone or WhatsApp.</span>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}