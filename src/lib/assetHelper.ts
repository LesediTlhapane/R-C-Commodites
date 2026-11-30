// Helper for resolving dynamic and uploaded assets in src/assets/ and public/
import { getBrandModels } from "../data/tyreCatalogueTaxonomy";

const assetModules = import.meta.glob<{ default: string }>("../assets/*", { eager: true });
const imageAssets = Object.entries(assetModules)
  .flatMap(([path, module]) => {
    const fileName = path.split("/").pop() || "";
    if (!/\.(avif|gif|jpe?g|png|webp)$/i.test(fileName) || typeof module?.default !== "string") {
      return [];
    }

    return [{
      normalizedName: normalizeAssetName(fileName.replace(/\.[^.]+$/, "")),
      url: module.default,
    }];
  });

function normalizeAssetName(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/**
 * Searches the bundled assets in `../assets/*` for an image matching any of the candidate names or patterns.
 * If found, returns the resolved URL. Otherwise, returns the specified fallback URL.
 */
export function resolveAsset(candidates: string | string[], fallback: string): string {
  const candidateList = Array.isArray(candidates) ? candidates : [candidates];

  for (const candidate of candidateList) {
    const cleanCandidate = normalizeAssetName(candidate);
    if (!cleanCandidate) continue;

    const exactMatch = imageAssets.find((asset) => asset.normalizedName === cleanCandidate);
    if (exactMatch) return exactMatch.url;

    const partialMatches = imageAssets.filter(
      (asset) =>
        asset.normalizedName.includes(cleanCandidate) ||
        cleanCandidate.includes(asset.normalizedName)
    );
    const partialMatch =
      partialMatches.find((asset) => asset.normalizedName.endsWith(cleanCandidate)) ||
      partialMatches.find((asset) => asset.normalizedName.startsWith(cleanCandidate)) ||
      partialMatches[0];
    if (partialMatch) return partialMatch.url;
  }

  return fallback;
}

export function getTyreModelImage(
  brand: string | null | undefined,
  name: string | null | undefined,
  fallback = ""
): string {
  if (!name?.trim()) return fallback;

  const productName = normalizeAssetName(name);
  const modelNames = getBrandModels(brand || "")
    .filter((model) => productName.includes(normalizeAssetName(model)))
    .sort((left, right) => normalizeAssetName(right).length - normalizeAssetName(left).length);
  const modelImage = resolveAsset(modelNames, "");

  return modelImage || resolveAsset(name, fallback);
}

/**
 * Resolves the specific profile photo for a tyre product if an uploaded photo matches its dimensions and range.
 * Specifically checks for uploaded photos like:
 * - "200-55-ZR-17-NS.png" -> 200/55 ZR 17 NS
 * - "190-50-ZR-17-ST.png" -> 190/50 ZR 17 ST
 * - "190-55-ZR-17-NS.png" -> 190/55 ZR 17 NS
 */
export function getTyreProfileImage(
  size: string,
  range: "NS" | "ST",
  fallback: string
): string {
  // e.g. "200/55 ZR 17" -> "200 55 zr 17"
  const cleanSize = size.toLowerCase().replace(/[^a-z0-9]/g, " ").trim();
  const searchPatterns = [
    `${cleanSize} ${range.toLowerCase()}`,
    `${cleanSize.replace(/\s+/g, "")}${range.toLowerCase()}`,
    `${size} ${range}`,
  ];

  return resolveAsset(searchPatterns, fallback);
}
