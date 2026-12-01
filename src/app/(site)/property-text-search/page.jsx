// src/app/property-text-search/page.jsx
// Header search pop-up results: /property-text-search?q=… — available properties whose title, address or
// description match every word (best match first).
import { redirect } from "next/navigation";
import ListingPage from "@/components/listing/listing-page";
import { pageNumber, textSearch } from "@/lib/queries/listings";

export async function generateMetadata({ searchParams }) {
  const { q } = await searchParams;
  return { title: q ? `Search: ${String(q).slice(0, 60)}` : "Search", robots: { index: false, follow: true } };
}

export default async function TextSearchPage({ searchParams }) {
  const sp = await searchParams;
  const q = String(sp.q ?? "").trim().slice(0, 200);
  if (!q) redirect("/property-list");
  const result = await textSearch(q, pageNumber(sp.page));
  return <ListingPage result={result} basePath="/property-text-search" params={{ q }} />;
}
