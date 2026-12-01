// src/components/pages/schedule-page.jsx
// /inspection-times and /auction-times (old inspection-times / auction-times .blade.php): one table per day.
import Image from "next/image";
import Link from "next/link";
import Pagination from "@/components/ui/pagination";
import { getSchedule } from "@/lib/queries/pages";
import { media } from "@/lib/media";
import { isoLocal, time12 } from "@/lib/dates";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
/** PHP 'D F d, Y' → "Tue March 03, 2026" */
function dayHeading(day) {
  const [y, m, d] = day.split("-").map(Number);
  return `${DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${MONTHS[m - 1]} ${String(d).padStart(2, "0")}, ${y}`;
}
const money = (v) => "$" + Math.round(Number(v) || 0).toLocaleString("en-AU");

/** @param {{ kind: "inspection"|"auction", page: number }} props */
export default async function SchedulePage({ kind, page }) {
  const { groups, total, lastPage } = await getSchedule(kind, page);
  const auction = kind === "auction";
  const title = auction ? "Auction Times" : "Inspection Times";
  return (
    <>
      <div className="hero-inner-section-area">
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <div className="hero-header-area text-center">
                <div className="space24" />
                <h1>{title}</h1>
              </div>
              <div className="space80" />
            </div>
          </div>
        </div>
      </div>

      <div className="property-inner-section sp2">
        <div className="container">
          {groups.length ? (
            groups.map((g) => (
              <section className={auction ? "mb-5" : "mb-4"} key={g.day} aria-label={dayHeading(g.day)}>
                <div className={`d-flex justify-content-between align-items-center ${auction ? "mb-3" : "mb-2"}`}>
                  <h2 className="h5 m-0">{dayHeading(g.day)}</h2>
                </div>
                <div className="table-responsive schedule-table-wrap">
                  <table className="table mb-0 schedule-table">
                    <thead>
                      <tr>
                        <th scope="col">Photo</th>
                        <th scope="col">{auction ? "Auction Time" : "Time"}</th>
                        <th scope="col">{auction ? "Venue" : "Address"}</th>
                        <th scope="col">{auction ? "Price" : "Rent/Price"}</th>
                        <th scope="col">Property Type</th>
                        <th scope="col">Agent</th>
                      </tr>
                    </thead>
                    <tbody>
                      {g.rows.map((r) => {
                        const img = media(r.featuredImagePath, r.featuredImageCdn);
                        return (
                          <tr key={r.id}>
                            <td>
                              {img ? (
                                <Link href={`/property/${r.slug}`}>
                                  <Image src={img.src} alt={r.title} width={180} height={120} sizes="180px" className="schedule-photo" />
                                </Link>
                              ) : null}
                            </td>
                            <td>
                              <time dateTime={isoLocal(r.at)}>{time12(r.at)}</time>
                              {!auction && r.endsAt ? ` - ${time12(r.endsAt)}` : ""}
                            </td>
                            <td>
                              {auction ? (
                                r.venue || "N/A"
                              ) : (
                                <Link href={`/property/${r.slug}`} className="address-link">
                                  {r.address}
                                </Link>
                              )}
                            </td>
                            <td>{money(r.price)}</td>
                            <td>{r.typeName ?? "N/A"}</td>
                            <td>
                              {r.agent ? (
                                <>
                                  {r.agent.firstName} {r.agent.lastName}
                                  <br />
                                  {auction ? (
                                    <>
                                      {r.agent.phone ? (
                                        <>
                                          {r.agent.phone}
                                          <br />
                                        </>
                                      ) : null}
                                      {r.agent.email ?? ""}
                                    </>
                                  ) : (
                                    <>
                                      {r.agent.email ?? ""}
                                      <br />
                                      {r.agent.phone ?? ""}
                                    </>
                                  )}
                                </>
                              ) : (
                                "N/A"
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            ))
          ) : (
            <div className="text-center py-5">
              <h2 className="h4">No {auction ? "auction" : "inspection"} times available.</h2>
            </div>
          )}
          {total > 0 ? (
            <div className="mt-4">
              <Pagination page={page} lastPage={lastPage} basePath={auction ? "/auction-times" : "/inspection-times"} />
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}
