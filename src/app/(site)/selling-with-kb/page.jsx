// src/app/selling-with-kb/page.jsx
import InfoPage from "@/components/pages/info-page";

export const revalidate = 600;
export const metadata = {
  title: "Selling With kbrealty",
  description: "Selling with KB Realty: presentation, marketing, buyer database, social media, signage and the right method of sale.",
  alternates: { canonical: "/selling-with-kb" },
};

export default function Page() {
  return <InfoPage which="selling" />;
}
