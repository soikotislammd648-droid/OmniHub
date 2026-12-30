# Google Search Console setup

The OmniHub website is already published with GitHub Pages. Search indexing is a separate Google process and is not guaranteed by publishing the site or submitting a sitemap.

## Owner steps

1. Sign in to the Google account that should own the website's Search Console property.
2. Open https://search.google.com/search-console and choose **Add property**.
3. Select **URL prefix** (not Domain) and enter exactly:
   `https://soikotislammd648-droid.github.io/OmniHub/`
4. Choose **HTML file** verification. Google will provide a uniquely named verification file. The repository currently contains `google298867d5316a18d9.html`, but use it only if its filename and token exactly match the file Google currently provides for this Google account. If Google provides a different file, replace the repository file with Google's exact file and publish it.
5. After the file is available at the website root, return to Search Console and press **Verify**.
6. In Search Console, open **Sitemaps** and submit:
   `sitemap.xml`
7. Open **URL inspection**, enter the homepage URL and choose **Request indexing**.
8. Check **Pages / Indexing** and URL Inspection over the following days and weeks. Fix any reported access, canonical or crawl errors.

## Files already in the repository

- `robots.txt` allows crawling and points to the sitemap.
- `sitemap.xml` lists the canonical homepage URL.
- `index.html` contains a title, description, canonical URL, robots directive and WebSite structured data.
- A Google HTML verification file exists, but its token must match the file issued inside the owner's Search Console account.

## Important

Do not share your Google password, recovery codes or one-time verification codes. The owner must complete the Search Console verification while signed in. A successful verification and sitemap submission still do not guarantee when or whether Google will index the site.
