import { Search, RotateCcw } from "lucide-react";
import { motion } from "motion/react";
import moodyBikeAsset from "../assets/4298f1d6724ee05cbb8ca427a0471e9c.jpg";
import { resolveAsset } from "../lib/assetHelper";
import { PERFORMANCE_EASE, TACTILE_EASE } from "../lib/motionTokens";
import type { TyreProduct } from "../types";

interface TyreFinderProps {
  products: TyreProduct[];
  finderPosition: string;
  finderWidth: string;
  finderProfile: string;
  finderRim: string;
  onPositionChange: (pos: string) => void;
  onWidthChange: (w: string) => void;
  onProfileChange: (p: string) => void;
  onRimChange: (rim: string) => void;
  onApply: () => void;
  onReset: () => void;
}

export function TyreFinder({
  products,
  finderPosition,
  finderWidth,
  finderProfile,
  finderRim,
  onPositionChange,
  onWidthChange,
  onProfileChange,
  onRimChange,
  onApply,
  onReset,
}: TyreFinderProps) {
  const finderBgPhoto = resolveAsset(["13cc2253", "4298f1d6", "swingarm", "moody"], moodyBikeAsset);
  const optionsFor = (facet: "width" | "profile" | "rim" | "position") => {
    const matchesSelection = (product: TyreProduct) =>
      (facet === "position" ||
        finderPosition === "All" ||
        product.position === finderPosition ||
        product.position === "Both") &&
      (facet === "width" || finderWidth === "All" || product.width === finderWidth) &&
      (facet === "profile" || finderProfile === "All" || product.profile === finderProfile) &&
      (facet === "rim" || finderRim === "All" || product.rim.replace(/\D/g, "") === finderRim);
    const values = products.filter(matchesSelection).flatMap((product) => {
      if (facet === "position") {
        return product.position === "Both" ? ["Front", "Rear", "Both"] : [product.position];
      }
      if (facet === "rim") return [product.rim.replace(/\D/g, "")];
      return [product[facet]];
    });
    return Array.from(new Set(values.filter(Boolean))).sort((a, b) => Number(a) - Number(b));
  };
  const widthOptions = optionsFor("width");
  const profileOptions = optionsFor("profile");
  const rimOptions = optionsFor("rim");
  const positionOptions = optionsFor("position");

  return (
    <motion.section
      id="finder"
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.7, ease: PERFORMANCE_EASE }}
      className="relative overflow-hidden bg-neutral-950 text-white py-12 sm:py-16 shadow-2xl border-y border-neutral-800"
    >
      {/* Full background picture with tuned opacity for optimal readability and black theme */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <img
          src={finderBgPhoto}
          alt=""
          aria-hidden="true"
          className="h-full w-full object-cover object-center opacity-60 filter contrast-105"
        />
        {/* Balanced dark overlay ensuring the form fields and text are sharp and effortlessly readable */}
        <div className="absolute inset-0 bg-neutral-950/60" />
        <div className="absolute inset-0 bg-gradient-to-r from-neutral-950/95 via-neutral-950/70 to-neutral-950/85" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_2.5fr] lg:items-end">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: PERFORMANCE_EASE }}
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-neutral-800 bg-neutral-900 px-3 py-1 text-xs font-semibold text-neutral-300">
              <span className="size-1.5 rounded-full bg-primary" />
              Fitment Tool
            </div>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl uppercase tracking-tight text-white">
              Find Your Tyre
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-neutral-400 leading-relaxed">
              Select available Vredestein motorcycle dimensions to match listed products.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.65, delay: 0.1, ease: PERFORMANCE_EASE }}
            className="grid grid-cols-2 gap-3 sm:grid-cols-5 items-end"
          >
            <label className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
              Position
              <select
                value={finderPosition}
                onChange={(e) => onPositionChange(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 text-xs sm:text-sm text-white outline-none focus:border-primary font-medium transition-colors"
              >
                <option value="All">All Positions</option>
                {positionOptions.map((position) => (
                  <option key={position} value={position}>{position} Tyre</option>
                ))}
              </select>
            </label>

            <label className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
              Width (mm)
              <select
                value={finderWidth}
                onChange={(e) => onWidthChange(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 text-xs sm:text-sm text-white outline-none focus:border-primary font-medium transition-colors"
              >
                <option value="All">All Widths</option>
                {widthOptions.map((width) => <option key={width} value={width}>{width} mm</option>)}
              </select>
            </label>

            <label className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
              Profile (%)
              <select
                value={finderProfile}
                onChange={(e) => onProfileChange(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 text-xs sm:text-sm text-white outline-none focus:border-primary font-medium transition-colors"
              >
                <option value="All">All Profiles</option>
                {profileOptions.map((profile) => <option key={profile} value={profile}>{profile}</option>)}
              </select>
            </label>

            <label className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
              Rim Diameter
              <select
                value={finderRim}
                onChange={(e) => onRimChange(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 text-xs sm:text-sm text-white outline-none focus:border-primary font-medium transition-colors"
              >
                <option value="All">All rims</option>
                {rimOptions.map((rim) => <option key={rim} value={rim}>{rim}"</option>)}
              </select>
            </label>

            <div className="col-span-2 sm:col-span-1 flex gap-2">
              <motion.button
                whileHover={{ scale: 1.025, transition: { duration: 0.15, ease: PERFORMANCE_EASE } }}
                whileTap={{ scale: 0.96, transition: { duration: 0.1, ease: TACTILE_EASE } }}
                onClick={onApply}
                className="h-11 flex-1 rounded-md bg-primary px-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-primary-hover transition-colors shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Search size={14} />
                <span className="truncate">Find Tyres</span>
              </motion.button>
              <motion.button
                whileHover={{ rotate: -45, scale: 1.06, transition: { duration: 0.2, ease: PERFORMANCE_EASE } }}
                whileTap={{ scale: 0.94 }}
                onClick={onReset}
                title="Reset finder"
                aria-label="Reset tyre finder filters"
                className="h-11 px-3 rounded-md border border-neutral-700 bg-neutral-900 text-neutral-400 hover:text-white hover:border-neutral-500 transition-colors cursor-pointer"
              >
                <RotateCcw size={15} />
              </motion.button>
            </div>
          </motion.div>
        </div>
      </div>
    </motion.section>
  );
}
