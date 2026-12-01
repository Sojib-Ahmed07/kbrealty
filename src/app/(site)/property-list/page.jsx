// src/app/property-list/page.jsx
// /property-list?type=sale|rent&page=N — every property (sale → rent → sold → rented), 6 per page, with map.
import ListingPage from "@/components/listing/listing-page";
import { listing, pageNumber } from "@/lib/queries/listings";

export async function generateMetadata({ searchParams }) {
  const { type, page } = await searchParams;
  const kind = type === "sale" ? "for Sale" : type === "rent" ? "for Rent" : "";
  const p = pageNumber(page);
  return {
    title: `Property Listings ${kind}`.trim() + (p > 1 ? ` – Page ${p}` : ""),
    description: `Browse properties ${kind ? kind.toLowerCase() + " " : ""}with Kieler Brown Realty in Melbourne's west — photos, prices and a map of every listing.`,
    alternates: { canonical: `/property-list${type === "sale" || type === "rent" ? `?type=${type}` : ""}` },
  };
}

export default async function PropertyListPage({ searchParams }) {
  const sp = await searchParams;
  const type = sp.type === "sale" || sp.type === "rent" ? sp.type : null;
  const result = await listing({ listingType: type, page: pageNumber(sp.page) });
  return <ListingPage result={result} basePath="/property-list" params={{ type: sp.type ?? "" }} />;
}
