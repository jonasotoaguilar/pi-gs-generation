# Keyless stock providers — Wikimedia Commons, NASA, Internet Archive

Owner (L1): add the keyless stock sources that were the big free gap against OpenMontage; verify
which ones fit the plugin with the native web search/fetch tools before adding them.

## Specs

S1. Three keyless stock options join the `video` section of the closed catalog, after Pexels and
    Pixabay and before the Wan pool, as `kind: 'keyless'` (no install, no key; readiness is always
    `ready`): `wikimedia` = "Wikimedia Commons", `nasa` = "NASA Image and Video Library", `archive`
    = "Internet Archive". The other two sections are unchanged.

S2. Each provider is verified live before implementation (native web search/fetch):
    - Wikimedia Commons `GET https://commons.wikimedia.org/w/api.php` (no key; `generator=search`,
      `filetype:video|bitmap`, `prop=imageinfo&iiprop=url|mime|size|extmetadata`) returns
      `imageinfo[0]` with `url`, `mime`, `size`, `width`, `height`, `duration`, `descriptionurl`,
      `extmetadata.LicenseShortName|LicenseUrl|Artist`; sends an identifying User-Agent.
    - NASA `GET https://images-api.nasa.gov/search?q=&media_type=video|image&page_size=` returns
      `collection.items[]` with `data[0].nasa_id/title` and image `links[]`; video assets resolve
      through `GET https://images-api.nasa.gov/asset/<nasa_id>` to `collection.items[].href`
      (`~large.mp4`/`~medium.mp4`/...; http is upgraded to https).
    - Internet Archive `GET https://archive.org/advancedsearch.php?...&output=json` returns
      `response.docs[]` with `identifier/title/licenseurl/mediatype`; metadata comes from
      `GET https://archive.org/metadata/<identifier>` with `files[]` (`name/format/size/length/
      width/height/private`) and downloads from `https://archive.org/download/<id>/<name>` redirect
      to `*.archive.org` hosts.
    Rejected as not fitting: Mixkit/NOAA/Dareful/ESA/JAXA/NARA (scrapers or key-on-request), LOC
    (not audited for a per-file licence API), Openverse (images/audio only, anonymous fetch
    returned non-JSON HTML), Coverr (no verified keyless API).

S3. Search/fetch contract for the three providers:
    - `stock_search` works without `getKey` (no key resolution) and without a network header beyond
      Accept (plus the Wikimedia User-Agent). Candidates carry provider/id/kind/pageUrl/downloadUrl,
      width/height when the source states them, duration/bytes when stated, and the source's licence
      `{ licence, licenceUrl, author }`.
    - Only shareable licences are offered: Public Domain / CC0 / CC BY / CC BY-SA (per file for
      Wikimedia; NASA Media Usage Guidelines; item `licenseurl` for Archive); NC, ND and unknown are
      dropped before any candidate is returned. Wikimedia supports webm/ogv videos and
      jpeg/png/webp images; NASA picks the best linked image or an mp4 rendition; Archive picks an
      mp4/h.264 derivative under the 64 MiB cap (or the largest jpeg/png/webp image) and skips
      private/oversize files.
    - Media hosts stay pinned: `upload.wikimedia.org`, `images-assets.nasa.gov`,
      `archive.org` + `*.archive.org` (for its download redirects); a host outside the pins is
      refused by `stockFetch`. Keyless assets keep their real video extension (`webm`/`ogv`).

S4. Tests cover the three catalogs (payload parsing, licence filtering, rendition choice, User-Agent
    header, download URL shape, metadata/asset secondary calls), a keyless fetch with wildcard
    redirect and provenance, and a pinned-host refusal; all pinned option lists and invariants in
    the existing suites are updated to the new closed catalog (1615/1615 pass, typecheck, build).

## Tasks

| ID | What | Specs | Commit |
| --- | --- | --- | --- |
| T1 | Verify candidate keyless sources online (web_search/fetch_content): Wikimedia, NASA, Archive live APIs confirmed; Mixkit/NOAA/Dareful/ESA/JAXA/NARA/LOC/Openverse/Coverr rejected or unverified | S2 | evidence in this commit |
| T2 | Catalog `keyless` kind + providers in stock.ts + real video extension | S1–S3 | `ba6fd8f` |
| T3 | Tests for keyless providers + update pinned option lists | S4 | `ba6fd8f` |
| T4 | Skill docs (keyless stock, Wan/stock/TTS gaps) + verification: npm test 1615/1615, typecheck clean, build 73 files | S4 | `ba6fd8f` + this commit |

## Log

### L1 — verbatim (owner request)

```
agregarua lo de stock keylees que dices, el gap grande, ahi los verificas. Nose si todos, ahi ve cuales van o orian para nuestro plugin, igual recuerda que ya contamos con una tool para buscar en web nativa aca

la search y fetch creoq ue eran
```
