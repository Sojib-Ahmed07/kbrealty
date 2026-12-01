// src/app/rent/[category]/page.jsx
// /rent/<category-slug> — properties of that category with listing type 'rent' (any status, like the old site).
import { notFound } from "next/navigation";
import ListingPage from "@/components/listing/listing-page";
import { getCategoryBySlug, listing, pageNumber } from "@/lib/queries/listings";

export async function generateMetadata({ params, searchParams }) {
  const [{ category: slug }, { page }] = await Promise.all([params, searchParams]);
  const category = await getCategoryBySlug(slug);
  if (!category) return { title: "Not found" };
  const p = pageNumber(page);
  return {
    title: `${category.name} Properties for Rent` + (p > 1 ? ` – Page ${p}` : ""),
    description: `${category.name} properties for Rent with Kieler Brown Realty in Melbourne's west.`,
    alternates: { canonical: `/rent/${category.slug}` },
  };
}

export default async function Page({ params, searchParams }) {
  const [{ category: slug }, sp] = await Promise.all([params, searchParams]);
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();
  const result = await listing({ categoryId: category.id, listingType: "rent", page: pageNumber(sp.page) });
  return <ListingPage result={result} basePath={`/rent/${category.slug}`} />;
}
