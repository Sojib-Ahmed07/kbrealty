// src/app/inspection-times/page.jsx
// /inspection-times — upcoming inspections of properties for sale, grouped by day, 12 per page.
import SchedulePage from "@/components/pages/schedule-page";
import { pageNumber } from "@/lib/queries/listings";

export const metadata = {
  title: "Inspection Times",
  description: "Upcoming inspection times for properties for sale with Kieler Brown Realty in Melbourne's west.",
  alternates: { canonical: "/inspection-times" },
};

export default async function Page({ searchParams }) {
  return <SchedulePage kind="inspection" page={pageNumber((await searchParams).page)} />;
}
