// src/components/listing/listing-page.jsx
// One layout for every listing URL (old property-list.blade.php / recently-sold.blade.php):
// banner + search bar, "Properties (N)", cards (left) + sticky map (right), page numbers.
import Image from "next/image";
import PropertyCard from "@/components/ui/property-card";
import Pagination from "@/components/ui/pagination";
import SearchBar from "@/components/ui/search-bar";
import PropertyMap from "@/components/listing/property-map";
import { getSettings, getSiteData } from "@/lib/queries/site";
import { media } from "@/lib/media";

import { ListingBanner } from "@/components/listing/listing-banner";

export { ListingBanner };

/**
 * @param {{ result: { rows: object[], total: number, page: number, lastPage: number },
 *   basePath: string, params?: Record<string,string|undefined>, searchCurrent?: object, bannerTitle?: string }} props
 */
export default async function ListingPage({ result, basePath, params = {}, searchCurrent = {}, bannerTitle }) {
  const [{ types }, settings] = await Promise.all([getSiteData(), getSettings()]);
  const title = bannerTitle ?? settings.property_listing_banner_title ?? "";
  return (
    <>
      <ListingBanner title={title}>
        <SearchBar types={types} className="others-section-area-inner" current={searchCurrent} />
        <div className="space60" />
      </ListingBanner>

      <div className="property-inner-section sp2">
        <div className="container">
          <div className="row">
            <div className="col-lg-6">
              <div className="property-mapgrid-area">
                <div className="heading1">
                  <h2 className="h3-like">Properties ({result.total})</h2>
                </div>
                <div className="space32" />
                <div className="tab-content" id="pills-tabContent">
                  <div className="tab-pane fade show active" id="pills-home">
                    <div className="row">
                      {result.rows.length ? (
                        result.rows.map((p, k) => (
                          <PropertyCard key={p.id} property={p} className="col-lg-6 col-md-6" priority={k < 2} />
                        ))
                      ) : (
                        <p>No properties found.</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="col-lg-6">
              {result.total > 0 ? (
                <div className="wrap-right" style={{ position: "sticky", top: 20, overflow: "hidden", height: "calc(100vh - 40px)" }}>
                  <PropertyMap />
                </div>
              ) : null}
            </div>
            <div className="space32" />
            <Pagination page={result.page} lastPage={result.lastPage} basePath={basePath} params={params} />
          </div>
        </div>
      </div>
    </>
  );
}

/** Recently sold: no search bar, no map, 4 cards per row, SOLD cards. */
export async function SoldListingPage({ result }) {
  return (
    <>
      <ListingBanner title="Recently Sold" />
      <div className="property-inner-section sp2">
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <div className="property-mapgrid-area">
                <div className="heading1">
                  <h2 className="h3-like">Properties ({result.total})</h2>
                </div>
                <div className="space32" />
                <div className="tab-content" id="pills-tabContent">
                  <div className="tab-pane fade show active" id="pills-home">
                    <div className="row">
                      {result.rows.length ? (
                        result.rows.map((p, k) => (
                          <PropertyCard
                            key={p.id}
                            property={p}
                            variant="sold"
                            className="col-xl-3 col-lg-4 col-md-6 col-12"
                            priority={k < 4}
                          />
                        ))
                      ) : (
                        <p>No properties found.</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="space32" />
            <Pagination page={result.page} lastPage={result.lastPage} basePath="/recently-sold" />
          </div>
        </div>
      </div>
    </>
  );
}
