// src/components/pages/info-page.jsx
// "Selling With KB" / "Leasing With KB" (old selling-with-kb / leasing-with-kb .blade.php). Text from lib/content.js.
import Link from "next/link";
import PageBanner from "@/components/ui/page-banner";
import { getInfoPage } from "@/lib/content";

/** @param {{ which: "selling"|"leasing" }} props */
export default async function InfoPage({ which }) {
  const c = await getInfoPage(which);
  return (
    <>
      <PageBanner title={c.title} />
      <div className="contact-inner-section sp1" style={{ paddingBottom: 50, paddingTop: 50 }}>
        <div className="container">
          <div className="row">
            <div className="col-12" style={{ textAlign: "justify" }}>
              {c.intro.map((p, k) => (
                <div key={k}>
                  {k ? <div className="space24" /> : null}
                  <p>{p}</p>
                </div>
              ))}
            </div>
          </div>
          {c.button ? (
            <div className="row mt-3">
              <div className="col-12" style={{ textAlign: "center" }}>
                <Link href={c.button.href} className="theme-btn1">
                  {c.button.text}
                </Link>
              </div>
            </div>
          ) : null}
        </div>
      </div>
      <div className="property-inner-section sp2" style={{ background: "#f8f9fa" }}>
        <div className="container">
          <div className="row">
            {c.blocks.map(([h, p]) => (
              <div className="col-xl-4 col-lg-4 col-md-6 col-12 mb-5" key={h}>
                <h2 className="h4 mb-3">{h}</h2>
                <p>{p}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
