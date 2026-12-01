// src/app/recently-sold/page.jsx
// /recently-sold — sold sale properties, newest first, 12 per page.
import { SoldListingPage } from "@/components/listing/listing-page";
import { pageNumber, recentlySold } from "@/lib/queries/listings";

export async function generateMetadata({ searchParams }) {
  const p = pageNumber((await searchParams).page);
  return {
    title: "Recently Sold" + (p > 1 ? ` – Page ${p}` : ""),
    description: "Homes recently sold by Kieler Brown Realty in Melbourne's west.",
    alternates: { canonical: "/recently-sold" },
  };
}

export default async function RecentlySoldPage({ searchParams }) {
  const result = await recentlySold(pageNumber((await searchParams).page));
  return <SoldListingPage result={result} />;
}
