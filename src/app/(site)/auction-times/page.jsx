// src/app/auction-times/page.jsx
// /auction-times — upcoming auctions of properties for sale, grouped by day, 12 per page.
import SchedulePage from "@/components/pages/schedule-page";
import { pageNumber } from "@/lib/queries/listings";

export const metadata = {
  title: "Auction Times",
  description: "Upcoming auction times for properties for sale with Kieler Brown Realty in Melbourne's west.",
  alternates: { canonical: "/auction-times" },
};

export default async function Page({ searchParams }) {
  return <SchedulePage kind="auction" page={pageNumber((await searchParams).page)} />;
}
