export const BRAND = process.env.NEXT_PUBLIC_BRAND || "Emerald";
export const IMPRINT = process.env.NEXT_PUBLIC_IMPRINT || "Emerald Labs";
export const TOOLS_DOMAIN = process.env.NEXT_PUBLIC_TOOLS_DOMAIN || "localhost:3000";

export function brandSlug() {
  return BRAND.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export function setupFileName() {
  return `${BRAND.replace(/[^A-Za-z0-9]/g, "")}Setup.exe`;
}
