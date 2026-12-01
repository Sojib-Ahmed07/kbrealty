// src/app/property-filter-search/page.jsx
// Search bar results: /property-filter-search?listing_type=sale|rent&suburb_id=&type_id=&bedrooms=1..5+&bathrooms=1..4+
// Only available, active properties (old SearchController@propertyFilterSearch). Invalid values are ignored.
import { redirect } from "next/navigation";
import ListingPage from "@/components/listing/listing-page";
import { filterSearch, pageNumber } from "@/lib/queries/listings";

export const metadata = {
  title: "Property Search",
  robots: { index: false, follow: true },
};

const id = (v) => (/^\d{1,9}$/.test(String(v ?? "")) ? Number(v) : null);
const pick = (v, allowed) => (allowed.includes(String(v ?? "")) ? String(v) : null);

export default async function FilterSearchPage({ searchParams }) {
  const sp = await searchParams;
  const listingType = pick(sp.listing_type, ["sale", "rent"]);
  if (!listingType) redirect("/property-list");
  const f = {
    listingType,
    suburbId: id(sp.suburb_id),
    typeId: id(sp.type_id),
    bedrooms: pick(sp.bedrooms, ["1", "2", "3", "4", "5+"]),
    bathrooms: pick(sp.bathrooms, ["1", "2", "3", "4+"]),
    page: pageNumber(sp.page),
  };
  const result = await filterSearch(f);
  const params = {
    listing_type: listingType,
    suburb_id: sp.suburb_id ?? "",
    type_id: sp.type_id ?? "",
    bedrooms: sp.bedrooms ?? "",
    bathrooms: sp.bathrooms ?? "",
  };
  return <ListingPage result={result} basePath="/property-filter-search" params={params} searchCurrent={params} />;
}
