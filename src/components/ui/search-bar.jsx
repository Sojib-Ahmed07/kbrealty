// src/components/ui/search-bar.jsx
"use client";
// Property search bar (home page and listing pages): For Sale / For Rent, suburb autocomplete, type, bedrooms,
// bathrooms → GET /property-filter-search. Same markup as the old search-bar.blade.php; the suburb box is an
// accessible combobox (arrow keys + Enter), results from /search-locations.
import { useEffect, useId, useRef, useState } from "react";
import { faSpinner } from "@fortawesome/free-solid-svg-icons";
import Icon from "@/components/ui/icon";
import NiceSelect from "@/components/ui/nice-select";
import { Svg } from "@/components/ui/svg";

const label = (l) => `${l.name}, ${l.state_code} ${l.postcode}`;

function LocationSearch({ defaultSuburbId }) {
  const [text, setText] = useState("");
  const [suburbId, setSuburbId] = useState(defaultSuburbId || "");
  const [results, setResults] = useState([]);
  const [state, setState] = useState("idle"); // idle | loading | done | error
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const wrap = useRef(null);
  const timer = useRef(null);
  const id = useId();

  // pre-fill the name when the page was opened with ?suburb_id=
  useEffect(() => {
    if (!defaultSuburbId || isNaN(Number(defaultSuburbId))) return;
    fetch(`/location-search-by-id?id=${encodeURIComponent(defaultSuburbId)}`)
      .then((r) => r.json())
      .then((l) => l?.name && setText(label(l)))
      .catch(() => {});
  }, [defaultSuburbId]);

  useEffect(() => {
    const close = (e) => !wrap.current?.contains(e.target) && setOpen(false);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);

  const search = (q) => {
    clearTimeout(timer.current);
    if (q.trim().length < 1) {
      setOpen(false);
      setSuburbId("");
      return;
    }
    setOpen(true);
    setState("loading");
    setResults([]);
    timer.current = setTimeout(() => {
      fetch(`/search-locations?query=${encodeURIComponent(q.trim())}`)
        .then((r) => r.json())
        .then((data) => {
          setResults(Array.isArray(data) ? data : []);
          setActive(-1);
          setState("done");
        })
        .catch(() => setState("error"));
    }, 100);
  };

  const select = (l) => {
    setText(label(l));
    setSuburbId(String(l.id));
    setOpen(false);
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown" && results.length) {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(results.length - 1, a + 1));
    } else if (e.key === "ArrowUp" && results.length) {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter") {
      // like the old site: Enter picks the (first) result instead of submitting
      e.preventDefault();
      const pick = results[active >= 0 ? active : 0];
      if (pick) select(pick);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className="location-search-wrapper" ref={wrap}>
      <input
        type="text"
        id="locationSearch"
        className="form-control"
        placeholder="Search location..."
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open && active >= 0 ? `${id}-${active}` : undefined}
        aria-labelledby="sb-location-label"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          search(e.target.value);
        }}
        onKeyDown={onKeyDown}
      />
      <input type="hidden" id="suburb_id" name="suburb_id" value={suburbId} />
      <div className="location-results-dropdown" style={{ display: open ? "block" : "none" }}>
        {state === "loading" ? (
          <div className="location-loading" role="status">
            <Icon icon={faSpinner} className="fa-spin" /> Searching...
          </div>
        ) : null}
        <div className="location-list" role="listbox" id={`${id}-list`} aria-label="Suburbs">
          {state === "done" && !results.length ? <div className="no-results">No locations found</div> : null}
          {state === "error" ? <div className="no-results text-danger">Search failed</div> : null}
          {results.map((l, k) => (
            <div
              key={l.id}
              id={`${id}-${k}`}
              role="option"
              aria-selected={k === active}
              className="location-item"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => select(l)}
            >
              <div className="location-details">
                {l.name} {l.state_code} {l.postcode}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * @param {{ types: {id:number,name:string}[], className?: string,
 *   current?: { listing_type?: string, suburb_id?: string, type_id?: string, bedrooms?: string, bathrooms?: string } }} props
 */
export default function SearchBar({ types, className = "others-section-area", current = {} }) {
  const [shown, setShown] = useState(false);
  const listing = current.listing_type === "rent" ? "rent" : "sale";
  return (
    <div className={className}>
      <div className="container">
        <div className="row">
          <div className="col-lg-12">
            <button
              type="button"
              className={`theme-btn1 open-search-filter-form${shown ? " active" : ""}`}
              aria-expanded={shown}
              aria-controls="search-filter-form"
              onClick={() => setShown((v) => !v)}
            >
              <p className="open-text">
                Open Search Form <Svg name="search" />
              </p>
              <p className="close-text">
                <Svg name="close" />
                Close
              </p>
            </button>
            <form action="/property-filter-search" method="GET" role="search" aria-label="Find a property">
              <div className={`property-tab-section search-filter-form${shown ? " active" : ""}`} id="search-filter-form">
                <div className="tab-header" role="radiogroup" aria-label="Listing type">
                  <label className="radio-option">
                    <input type="radio" name="listing_type" value="sale" defaultChecked={listing === "sale"} />
                    <span>For Sale</span>
                  </label>
                  <label className="radio-option">
                    <input type="radio" name="listing_type" value="rent" defaultChecked={listing === "rent"} />
                    <span>For Rent</span>
                  </label>
                </div>

                <div className="tab-content1" id="for-sale">
                  <div className="filters">
                    <div className="filter-group">
                      <label id="sb-location-label" htmlFor="locationSearch">
                        Location
                      </label>
                      <LocationSearch defaultSuburbId={current.suburb_id} />
                    </div>
                    <div className="filter-group">
                      <label id="sb-type-label">Types</label>
                      <NiceSelect
                        name="type_id"
                        labelId="sb-type-label"
                        defaultValue={current.type_id ?? ""}
                        options={[{ value: "", label: "All Types" }, ...types.map((t) => ({ value: String(t.id), label: t.name }))]}
                      />
                    </div>
                    <div className="filter-group">
                      <label id="sb-bed-label">Bedrooms</label>
                      <NiceSelect
                        name="bedrooms"
                        labelId="sb-bed-label"
                        defaultValue={current.bedrooms ?? ""}
                        options={[
                          { value: "", label: "Any" },
                          ...["1", "2", "3", "4", "5+"].map((v) => ({ value: v, label: v })),
                        ]}
                      />
                    </div>
                    <div className="filter-group">
                      <label id="sb-bath-label">Bathrooms</label>
                      <NiceSelect
                        name="bathrooms"
                        labelId="sb-bath-label"
                        defaultValue={current.bathrooms ?? ""}
                        options={[{ value: "", label: "Any" }, ...["1", "2", "3", "4+"].map((v) => ({ value: v, label: v }))]}
                      />
                    </div>
                    <div className="search-button">
                      <button id="search-sale" type="submit">
                        Search <Svg name="search" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
