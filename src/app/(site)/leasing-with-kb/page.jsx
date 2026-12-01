// src/app/leasing-with-kb/page.jsx
import InfoPage from "@/components/pages/info-page";

export const revalidate = 600;
export const metadata = {
  title: "Leasing With kbrealty",
  description: "Leasing with KB Realty: tenant selection, marketing, systems, maintenance and stress-free property management.",
  alternates: { canonical: "/leasing-with-kb" },
};

export default function Page() {
  return <InfoPage which="leasing" />;
}
