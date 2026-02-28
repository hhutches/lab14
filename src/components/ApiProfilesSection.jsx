import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Card from "./Card.jsx";
import useDebouncedValue from "../hooks/useDebouncedValue.js";

const TITLES_URL = "https://web.ics.purdue.edu/~zong6/profile-app/get-titles.php";
const FILTER_URL =
  "https://web.ics.purdue.edu/~zong6/profile-app/fetch-data-with-filter.php";

export default function ApiProfilesSection({ mode }) {
  const [titles, setTitles] = useState(["All"]);
  const [filterTitle, setFilterTitle] = useState("All");
  const [searchText, setSearchText] = useState("");

  // ✅ custom hook: debounce typing
  const debouncedSearch = useDebouncedValue(searchText, 350);

  const [page, setPage] = useState(1);
  const limit = 10;

  const [profiles, setProfiles] = useState([]);
  const [loadingTitles, setLoadingTitles] = useState(false);
  const [loadingProfiles, setLoadingProfiles] = useState(false);
  const [error, setError] = useState("");

  // Fetch titles for dropdown
  useEffect(() => {
    let ignore = false;

    async function loadTitles() {
      setLoadingTitles(true);
      setError("");

      try {
        const res = await fetch(TITLES_URL);
        if (!res.ok) throw new Error("Failed to load titles");
        const data = await res.json();

        const extracted = Array.isArray(data)
          ? data
              .map((t) => (typeof t === "string" ? t : t?.title))
              .filter(Boolean)
          : [];

        const unique = Array.from(new Set(extracted));
        if (!ignore) setTitles(["All", ...unique.sort()]);
      } catch (e) {
        if (!ignore) setError("Could not load title options from the API.");
      } finally {
        if (!ignore) setLoadingTitles(false);
      }
    }

    loadTitles();
    return () => {
      ignore = true;
    };
  }, []);

  // Reset to page 1 when filter/search changes
  useEffect(() => {
    setPage(1);
  }, [filterTitle, debouncedSearch]);

  // ✅ Fetch filtered profiles WITH page + limit (matches the lab API signature)
  useEffect(() => {
    let ignore = false;

    async function loadProfiles() {
      setLoadingProfiles(true);
      setError("");

      try {
        const params = new URLSearchParams({
          title: filterTitle === "All" ? "" : filterTitle,
          name: debouncedSearch.trim(),
          page: String(page),
          limit: String(limit),
        });

        const url = `${FILTER_URL}?${params.toString()}`;

        const res = await fetch(url);
        if (!res.ok) throw new Error("Failed to load profiles");

        const data = await res.json();

        // Handle common API shapes:
        // 1) [ ... ]
        // 2) { data: [ ... ] }
        // 3) { profiles: [ ... ] }
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.data)
          ? data.data
          : Array.isArray(data?.profiles)
          ? data.profiles
          : [];

        if (!ignore) setProfiles(list);
      } catch (e) {
        if (!ignore) setError("Could not load profiles from the API.");
      } finally {
        if (!ignore) setLoadingProfiles(false);
      }
    }

    loadProfiles();
    return () => {
      ignore = true;
    };
  }, [filterTitle, debouncedSearch, page]);

  // Convert API profiles into Card props
  const cardsFromApi = useMemo(() => {
    return profiles.map((p, idx) => {
      const id = p?.id ?? p?.profile_id ?? p?.ID ?? String(idx);

      const name = p?.name ?? "Unknown";
      const title = p?.title ?? "No Title";
      const email = p?.email ?? "";
      const bio = p?.bio ?? "";

      const image = p?.image ?? p?.image_url ?? p?.photo ?? p?.img ?? "";

      return {
        id,
        title: name,
        description: `${title}${email ? ` • ${email}` : ""}${
          bio ? `\n\n${bio}` : ""
        }`,
        image: image || "",
      };
    });
  }, [profiles]);

  const canGoPrev = page > 1;
  const canGoNext = profiles.length === limit; // if we got a full page, assume there may be another

  return (
    <div>
      <div className="controls">
        <label className="control">
          Filter (API Titles)
          <select
            value={filterTitle}
            onChange={(e) => setFilterTitle(e.target.value)}
            disabled={loadingTitles}
          >
            {titles.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>

        <label className="control">
          Search (Name)
          <input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search by name..."
          />
          {searchText !== debouncedSearch && (
            <small style={{ display: "block", opacity: 0.7 }}>Searching…</small>
          )}
        </label>

        <div className="control" style={{ alignSelf: "end" }}>
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={!canGoPrev}
          >
            Prev
          </button>

          <span style={{ padding: "0 10px" }}>Page {page}</span>

          <button onClick={() => setPage((p) => p + 1)} disabled={!canGoNext}>
            Next
          </button>
        </div>
      </div>

      {error && <p className="error">{error}</p>}

      {loadingProfiles ? (
        <p>Loading profiles...</p>
      ) : (
        <div className="cardGrid">
          {cardsFromApi.map((card) => (
            <Link
              key={card.id}
              to={`/profiles/${card.id}`}
              style={{ textDecoration: "none", color: "inherit" }}
            >
              <Card
                {...card}
                isSelected={false}
                isSpinning={false}
                onClick={() => {}}
                mode={mode}
              />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}