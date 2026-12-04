#!/usr/bin/env python3
"""
Fetch publications from ORCID, OpenAlex and Semantic Scholar, merge them with
data/publications_manual.json, and write data/publications.json.

Configure the IDs in data/site.json -> "publications_sources".
Uses only the Python standard library, so no installs are needed.

Run locally:   python scripts/fetch_publications.py
"""
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "data" / "site.json"
MANUAL = ROOT / "data" / "publications_manual.json"
OUT = ROOT / "data" / "publications.json"

UA = "personal-academic-site/1.0 (+https://github.com)"


# ---------------------------------------------------------------- helpers
def get_json(url, headers=None, retries=3):
    hdrs = {"User-Agent": UA, "Accept": "application/json"}
    hdrs.update(headers or {})
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers=hdrs)
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.loads(r.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code == 429 or e.code >= 500:
                time.sleep(2 * (attempt + 1) ** 2)
                continue
            print(f"  ! HTTP {e.code} for {url}", file=sys.stderr)
            return None
        except Exception as e:  # network hiccup
            print(f"  ! {e} for {url}", file=sys.stderr)
            time.sleep(2)
    return None


def norm_doi(doi):
    if not doi:
        return ""
    doi = doi.strip().lower()
    doi = re.sub(r"^(https?://)?(dx\.)?doi\.org/", "", doi)
    return doi.removeprefix("doi:")


def norm_title(t):
    return re.sub(r"[^a-z0-9]", "", (t or "").lower())


def clean_text(t):
    t = re.sub(r"<[^>]+>", "", t or "")  # strip tags such as <i>
    return re.sub(r"\s+", " ", t).strip()


TYPE_MAP = {
    "journal-article": "journal", "article": "journal", "journalarticle": "journal",
    "review": "journal", "letter": "journal", "editorial": "journal",
    "conference-paper": "conference", "conference": "conference", "proceedings-article": "conference",
    "preprint": "preprint", "posted-content": "preprint", "working-paper": "preprint",
    "book-chapter": "book", "book": "book", "monograph": "book", "edited-book": "book",
    "dissertation": "thesis", "dissertation-thesis": "thesis",
}


def norm_type(t):
    t = (t or "").lower().replace("_", "-")
    return TYPE_MAP.get(t, TYPE_MAP.get(t.replace("-", ""), "other"))


def pub(**kw):
    base = dict(title="", authors=[], venue="", year=None, type="other",
                doi="", url="", pdf="", citations=None, sources=[])
    base.update({k: v for k, v in kw.items() if v not in (None, "", [])})
    return base


# ---------------------------------------------------------------- sources
def from_orcid(orcid):
    print(f"ORCID {orcid}")
    data = get_json(f"https://pub.orcid.org/v3.0/{orcid}/works")
    if not data:
        return []
    summaries = [g["work-summary"][0] for g in data.get("group", []) if g.get("work-summary")]
    # Bulk-fetch full records (100 at a time) to get author lists.
    full = {}
    codes = [str(s["put-code"]) for s in summaries]
    for i in range(0, len(codes), 100):
        bulk = get_json(f"https://pub.orcid.org/v3.0/{orcid}/works/{','.join(codes[i:i+100])}")
        for item in (bulk or {}).get("bulk", []):
            w = item.get("work")
            if w:
                full[str(w["put-code"])] = w
    out = []
    for s in summaries:
        w = full.get(str(s["put-code"]), s)
        title = ((w.get("title") or {}).get("title") or {}).get("value", "")
        year = (((w.get("publication-date") or {}).get("year")) or {}).get("value")
        venue = (w.get("journal-title") or {}).get("value", "") if w.get("journal-title") else ""
        doi, url = "", (w.get("url") or {}).get("value", "") if w.get("url") else ""
        for eid in ((w.get("external-ids") or {}).get("external-id") or []):
            if eid.get("external-id-type") == "doi":
                doi = norm_doi(eid.get("external-id-value"))
        authors = []
        for c in ((w.get("contributors") or {}).get("contributor") or []):
            name = (c.get("credit-name") or {}).get("value")
            if name:
                authors.append(name)
        out.append(pub(title=clean_text(title), authors=authors, venue=venue,
                       year=int(year) if year else None, type=norm_type(w.get("type")),
                       doi=doi, url=url, sources=["orcid"]))
    print(f"  {len(out)} works")
    return out


def from_openalex(author_id):
    author_id = author_id.rstrip("/").split("/")[-1]
    print(f"OpenAlex {author_id}")
    out, cursor = [], "*"
    while cursor:
        url = ("https://api.openalex.org/works?per-page=200&cursor=" + urllib.parse.quote(cursor) +
               f"&filter=author.id:{author_id}")
        data = get_json(url)
        if not data:
            break
        for w in data.get("results", []):
            loc = w.get("primary_location") or {}
            src = loc.get("source") or {}
            oa = w.get("open_access") or {}
            out.append(pub(
                title=clean_text(w.get("title") or w.get("display_name")),
                authors=[a["author"]["display_name"] for a in w.get("authorships", []) if a.get("author")],
                venue=src.get("display_name", ""),
                year=w.get("publication_year"),
                type=norm_type(w.get("type")) if w.get("type") != "article" or src.get("type") != "repository"
                     else "preprint",
                doi=norm_doi(w.get("doi")),
                url=loc.get("landing_page_url") or "",
                pdf=oa.get("oa_url") or "",
                citations=w.get("cited_by_count"),
                sources=["openalex"]))
        cursor = (data.get("meta") or {}).get("next_cursor")
    print(f"  {len(out)} works")
    return out


def from_semantic_scholar(author_id):
    print(f"Semantic Scholar {author_id}")
    fields = "title,year,venue,authors,externalIds,citationCount,url,openAccessPdf,publicationTypes,journal"
    out, offset = [], 0
    while offset is not None:
        data = get_json(f"https://api.semanticscholar.org/graph/v1/author/{author_id}/papers"
                        f"?fields={fields}&limit=500&offset={offset}")
        if not data:
            break
        for p in data.get("data", []):
            types = [t.lower() for t in (p.get("publicationTypes") or [])]
            ptype = "conference" if "conference" in types else "journal" if "journalarticle" in types else "other"
            venue = p.get("venue") or ((p.get("journal") or {}).get("name") or "")
            if venue.lower() in ("arxiv", "biorxiv", "medrxiv", "ssrn") or "rxiv" in venue.lower():
                ptype = "preprint"
            out.append(pub(
                title=clean_text(p.get("title")),
                authors=[a.get("name") for a in p.get("authors", []) if a.get("name")],
                venue=venue, year=p.get("year"), type=ptype,
                doi=norm_doi((p.get("externalIds") or {}).get("DOI")),
                url=p.get("url") or "",
                pdf=(p.get("openAccessPdf") or {}).get("url") or "",
                citations=p.get("citationCount"),
                sources=["semanticscholar"]))
        offset = data.get("next")
        time.sleep(1)  # be polite to the unauthenticated rate limit
    print(f"  {len(out)} works")
    return out


# ---------------------------------------------------------------- merge
def merge(lists):
    """Merge publications by DOI, then by normalized title. Earlier lists win on conflicts."""
    merged, by_doi, by_title = [], {}, {}
    for lst in lists:
        for p in lst:
            if not p.get("title"):
                continue
            d, t = norm_doi(p.get("doi")), norm_title(p["title"])
            existing = (by_doi.get(d) if d else None) or by_title.get(t)
            if existing is None:
                merged.append(p)
                existing = p
            else:
                for k, v in p.items():
                    if k == "sources":
                        existing["sources"] = sorted(set(existing["sources"]) | set(v))
                    elif k == "citations":
                        if v is not None:
                            existing["citations"] = max(existing.get("citations") or 0, v)
                    elif k == "type":
                        if existing.get("type") in (None, "", "other"):
                            existing["type"] = v
                    elif not existing.get(k) and v:
                        existing[k] = v
            if d:
                by_doi[d] = existing
            by_title[t] = existing
    return merged


def main():
    site = json.loads(SITE.read_text(encoding="utf-8"))
    cfg = site.get("publications_sources", {})
    manual = []
    if MANUAL.exists():
        manual = [pub(**{k: v for k, v in m.items() if not k.startswith("_")}, sources=["manual"])
                  for m in json.loads(MANUAL.read_text(encoding="utf-8"))
                  if not m.get("title", "").startswith("Example:")]

    fetched = []
    if cfg.get("orcid"):
        fetched.append(from_orcid(cfg["orcid"].strip()))
    if cfg.get("openalex_author_id"):
        fetched.append(from_openalex(cfg["openalex_author_id"].strip()))
    if cfg.get("semantic_scholar_author_id"):
        fetched.append(from_semantic_scholar(str(cfg["semantic_scholar_author_id"]).strip()))

    if not any(fetched) and OUT.exists() and not manual:
        print("No sources returned data; keeping the existing publications.json.")
        return

    # Manual entries first so they override automatic ones.
    pubs = merge([manual] + fetched)

    ex_doi = {norm_doi(d) for d in cfg.get("exclude_dois", [])}
    ex_title = {norm_title(t) for t in cfg.get("exclude_titles", [])}
    pubs = [p for p in pubs if norm_doi(p["doi"]) not in ex_doi and norm_title(p["title"]) not in ex_title]
    for p in pubs:
        p["doi"] = norm_doi(p["doi"])
        if p["doi"] and not p["url"]:
            p["url"] = f"https://doi.org/{p['doi']}"
    pubs.sort(key=lambda p: (-(p.get("year") or 0), p["title"].lower()))

    OUT.write_text(json.dumps({
        "updated": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "count": len(pubs),
        "publications": pubs,
    }, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {len(pubs)} publications to {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
