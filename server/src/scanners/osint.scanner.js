import dns from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import { validateTarget } from "./website.scanner.js";

const REQUEST_TIMEOUT_MS = 9000;
const MAX_ASSETS = 250;
const SOCIAL_HOSTS = new Set([
  "linkedin.com", "www.linkedin.com", "facebook.com", "www.facebook.com",
  "instagram.com", "www.instagram.com", "x.com", "twitter.com", "www.twitter.com",
  "youtube.com", "www.youtube.com", "tiktok.com", "www.tiktok.com",
]);

function cleanHost(value) {
  return String(value || "").trim().toLowerCase().replace(/^\*\./, "").replace(/\.$/, "");
}
function rootDomain(host) {
  const parts = cleanHost(host).split(".");
  // Conservative fallback: do not guess public-suffix boundaries.
  return parts.length >= 2 ? parts.slice(-2).join(".") : cleanHost(host);
}
function safeUrl(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password ? url : null;
  } catch { return null; }
}
function decodeHtml(value = "") {
  return value.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}
function addAsset(assets, item) {
  if (!item?.value || assets.length >= MAX_ASSETS) return;
  const normalized = (item.normalizedValue || item.value).toLowerCase().replace(/\/$/, "");
  if (assets.some((asset) => asset.assetType === item.assetType && asset.normalizedValue.toLowerCase() === normalized)) return;
  assets.push({ ...item, normalizedValue: normalized });
}
async function fetchText(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "CyberShield-OSINT/1.0 (public passive asset discovery)", "Accept": "text/html,application/json,*/*" },
      redirect: "follow",
    });
    if (!response.ok) throw new Error(`Source returned HTTP ${response.status}`);
    return await response.text();
  } finally { clearTimeout(timer); }
}
async function searchWeb(query) {
  const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
  const html = await fetchText(url);
  const results = [];
  const regex = /<a[^>]+class=["']result__a["'][^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = regex.exec(html)) && results.length < 12) {
    let href = decodeHtml(match[1]);
    try {
      const parsed = new URL(href, "https://duckduckgo.com");
      const redirect = parsed.searchParams.get("uddg");
      if (redirect) href = redirect;
    } catch {}
    const safe = safeUrl(href);
    if (!safe) continue;
    const title = decodeHtml(match[2].replace(/<[^>]+>/g, "").trim());
    results.push({ url: safe.toString(), title });
  }
  return results;
}
async function fetchValidatedHomepage(input) {
  const { url, records } = await validateTarget(input);
  const client = url.protocol === "https:" ? https : http;
  return new Promise((resolve, reject) => {
    let body = "";
    const request = client.request(url, {
      method: "GET",
      timeout: REQUEST_TIMEOUT_MS,
      maxHeaderSize: 16 * 1024,
      headers: { "User-Agent": "CyberShield-OSINT/1.0", Accept: "text/html,application/xhtml+xml" },
      lookup: (_hostname, options, callback) => {
        if (options?.all) callback(null, records);
        else callback(null, records[0].address, records[0].family);
      },
    }, (response) => {
      if ([301, 302, 303, 307, 308].includes(response.statusCode || 0)) {
        response.resume();
        reject(new Error("Homepage redirect not followed by passive OSINT fetch."));
        return;
      }
      const contentType = String(response.headers["content-type"] || "");
      if (!contentType.includes("text/html") && !contentType.includes("application/xhtml+xml")) {
        response.resume();
        reject(new Error("Target did not return an HTML page."));
        return;
      }
      response.setEncoding("utf8");
      response.on("data", (chunk) => {
        body += chunk;
        if (body.length > 1_000_000) request.destroy(new Error("Homepage response exceeded 1 MB limit."));
      });
      response.on("end", () => resolve(body));
      response.on("error", reject);
    });
    request.on("timeout", () => request.destroy(new Error("Homepage request timed out.")));
    request.on("error", reject);
    request.end();
  });
}

function classifySocial(url) {
  const host = cleanHost(new URL(url).hostname);
  if (!SOCIAL_HOSTS.has(host)) return null;
  const path = new URL(url).pathname;
  if (!path || path === "/" || /^\/(login|share|intent|watch|search|hashtag|explore)(\/|$)/i.test(path)) return null;
  return host.replace(/^www\./, "");
}
function domainFromUrl(url) {
  const host = cleanHost(new URL(url).hostname);
  if (host === "duckduckgo.com" || host.endsWith(".duckduckgo.com")) return "";
  if (SOCIAL_HOSTS.has(host)) return "";
  if (/\.(pdf|jpg|jpeg|png|gif|svg|zip|exe)$/i.test(url)) return "";
  return host;
}

export async function runOsintDiscovery({ query, queryType, knownWebsite = "" }) {
  const started = Date.now();
  const assets = [];
  const sources = [];
  const warnings = [];
  let primaryDomain = "";
  let organizationName = query.trim();

  const inputUrl = safeUrl(/^https?:\/\//i.test(query) ? query : `https://${query}`);
  if (queryType === "WEBSITE" || inputUrl) {
    if (!inputUrl) throw Object.assign(new Error("Please enter a valid public website URL or domain."), { statusCode: 400 });
    primaryDomain = cleanHost(inputUrl.hostname);
    organizationName = primaryDomain;
    addAsset(assets, { assetType: "DOMAIN", value: primaryDomain, source: "User supplied target", sourceUrl: inputUrl.toString(), confidence: "HIGH", verification: "VERIFIED", notes: "User-provided domain; ownership is not independently confirmed." });
    addAsset(assets, { assetType: "WEBSITE", value: inputUrl.toString(), source: "User supplied target", sourceUrl: inputUrl.toString(), confidence: "HIGH", verification: "VERIFIED" });
  } else if (knownWebsite) {
    const known = safeUrl(/^https?:\/\//i.test(knownWebsite) ? knownWebsite : `https://${knownWebsite}`);
    if (known) {
      primaryDomain = cleanHost(known.hostname);
      addAsset(assets, { assetType: "DOMAIN", value: primaryDomain, source: "User supplied website", sourceUrl: known.toString(), confidence: "HIGH", verification: "VERIFIED", notes: "User-provided website; organization association not independently confirmed." });
    } else warnings.push("The optional known website was not a valid public URL.");
  }

  const queryRoot = primaryDomain ? rootDomain(primaryDomain) : "";
  const queries = queryType === "WEBSITE" || inputUrl
    ? [
        `${primaryDomain} subdomains`,
        `site:${queryRoot} ${organizationName}`,
        `${organizationName} LinkedIn Facebook Instagram YouTube`,
      ]
    : [
        `"${organizationName}" official website`,
        `"${organizationName}" domains websites`,
        `"${organizationName}" LinkedIn Facebook Instagram`,
        `"${organizationName}" YouTube X official`,
      ];
  const jobs = queries.map(async (q) => {
    try {
      const results = await searchWeb(q);
      sources.push("DuckDuckGo HTML search");
      for (const result of results) {
        const social = classifySocial(result.url);
        if (social) {
          addAsset(assets, { assetType: "SOCIAL_PROFILE", value: result.url, source: "DuckDuckGo search result", sourceUrl: `https://html.duckduckgo.com/html/?q=${encodeURIComponent(q)}`, confidence: "LOW", verification: "POTENTIAL_MATCH", notes: `${result.title}. Search result; profile affiliation needs manual verification.` });
          continue;
        }
        const host = domainFromUrl(result.url);
        if (!host) continue;
        if (primaryDomain && host !== queryRoot && !host.endsWith(`.${queryRoot}`)) {
          // Keep relevant organization-name search discoveries as potential matches, not verified assets.
          if (queryType === "WEBSITE") continue;
        }
        const isSubdomain = primaryDomain && (host === primaryDomain || host.endsWith(`.${queryRoot}`));
        addAsset(assets, { assetType: isSubdomain && host !== queryRoot ? "SUBDOMAIN" : "DOMAIN", value: host, source: "DuckDuckGo search result", sourceUrl: result.url, confidence: isSubdomain ? "MEDIUM" : "LOW", verification: isSubdomain ? "POTENTIAL_MATCH" : "POTENTIAL_MATCH", notes: `${result.title}. Search-discovered association; ownership needs verification.` });
        addAsset(assets, { assetType: "WEBSITE", value: result.url, source: "DuckDuckGo search result", sourceUrl: result.url, confidence: "LOW", verification: "POTENTIAL_MATCH", notes: "Publicly indexed result; organization relationship not confirmed." });
      }
    } catch (error) {
      warnings.push(`Web search source unavailable for one query: ${error.message}`);
    }
  });

  if (primaryDomain) {
    jobs.push((async () => {
      try {
        const crt = await fetchText(`https://crt.sh/?q=${encodeURIComponent(`%.${queryRoot}`)}&output=json`);
        const entries = JSON.parse(crt);
        for (const entry of entries) {
          for (const name of String(entry.name_value || "").split(/\n/)) {
            const host = cleanHost(name);
            if (!host || host === queryRoot || !host.endsWith(`.${queryRoot}`)) continue;
            addAsset(assets, { assetType: "SUBDOMAIN", value: host, source: "crt.sh Certificate Transparency", sourceUrl: `https://crt.sh/?q=${encodeURIComponent(host)}`, confidence: "MEDIUM", verification: "POTENTIAL_MATCH", notes: "Listed in a public TLS certificate; may be historical and does not prove the host is currently live." });
          }
        }
        sources.push("crt.sh Certificate Transparency");
      } catch (error) { warnings.push(`Certificate Transparency lookup unavailable: ${error.message}`); }
    })());
    jobs.push((async () => {
      const records = [];
      const checks = [
        ["A", () => dns.resolve4(queryRoot)],
        ["AAAA", () => dns.resolve6(queryRoot)],
        ["MX", () => dns.resolveMx(queryRoot)],
        ["NS", () => dns.resolveNs(queryRoot)],
        ["TXT", () => dns.resolveTxt(queryRoot)],
        ["CAA", () => dns.resolveCaa(queryRoot)],
      ];
      for (const [type, resolver] of checks) {
        try {
          const values = await resolver();
          const formatted = values.map((value) => Array.isArray(value) ? value.join("") : typeof value === "object" ? JSON.stringify(value) : String(value));
          records.push({ type, values: formatted });
          for (const value of formatted.slice(0, 10)) addAsset(assets, { assetType: "DNS_RECORD", value: `${type}: ${value}`, source: "Node.js DNS resolver", sourceUrl: `https://dns.google/resolve?name=${encodeURIComponent(queryRoot)}&type=${type}`, confidence: "HIGH", verification: "VERIFIED" });
          if (type === "A" || type === "AAAA") for (const value of formatted) addAsset(assets, { assetType: "IP", value, source: "DNS resolution", sourceUrl: `https://dns.google/resolve?name=${encodeURIComponent(queryRoot)}&type=${type}`, confidence: "HIGH", verification: "VERIFIED" });
        } catch (error) {
          if (!["ENODATA", "ENOTFOUND", "ENODOMAIN"].includes(error.code)) warnings.push(`${type} DNS lookup: ${error.message}`);
        }
      }
      sources.push("Node.js DNS resolver");
      return records;
    })());
    jobs.push((async () => {
      try {
        const rdap = await fetchText(`https://rdap.org/domain/${encodeURIComponent(queryRoot)}`);
        const parsed = JSON.parse(rdap);
        const registrar = parsed.entities?.find((entity) => entity.roles?.includes("registrar"));
        addAsset(assets, { assetType: "DOMAIN", value: queryRoot, source: "RDAP public registration data", sourceUrl: `https://rdap.org/domain/${encodeURIComponent(queryRoot)}`, confidence: "HIGH", verification: "VERIFIED", notes: `Registration data retrieved. Registrar entity: ${registrar?.vcardArray?.[1]?.find((item) => item[0] === "fn")?.[3] || "Not disclosed"}.` });
        sources.push("RDAP domain registration");
      } catch (error) { warnings.push(`RDAP lookup unavailable: ${error.message}`); }
    })());
    jobs.push((async () => {
      try {
        const response = await fetchValidatedHomepage(`https://${primaryDomain}`);
        const links = [...response.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].map((match) => match[1]).slice(0, 500);
        for (const link of links) {
          try {
            const url = new URL(decodeHtml(link), `https://${primaryDomain}`);
            const social = classifySocial(url.toString());
            if (social) addAsset(assets, { assetType: "SOCIAL_PROFILE", value: url.toString(), source: "Target website outbound link", sourceUrl: `https://${primaryDomain}`, confidence: "HIGH", verification: "POTENTIAL_MATCH", notes: "Linked from target website; account ownership should still be checked." });
            else if (url.hostname === primaryDomain || url.hostname.endsWith(`.${queryRoot}`)) addAsset(assets, { assetType: "SUBDOMAIN", value: cleanHost(url.hostname), source: "Target website link", sourceUrl: `https://${primaryDomain}`, confidence: "MEDIUM", verification: "POTENTIAL_MATCH", notes: "Hostname linked from the supplied website." });
          } catch {}
        }
        sources.push("Target website public links");
      } catch (error) { warnings.push(`Homepage link extraction unavailable: ${error.message}`); }
    })());
  }

  await Promise.all(jobs);
  const counts = (type) => assets.filter((asset) => asset.assetType === type).length;
  const status = warnings.length && !assets.length ? "FAILED" : warnings.length ? "PARTIAL" : "COMPLETED";
  return {
    query, queryType, organizationName, primaryDomain, status,
    summary: {
      domains: counts("DOMAIN"), subdomains: counts("SUBDOMAIN"), websites: counts("WEBSITE"),
      socialProfiles: counts("SOCIAL_PROFILE"), ipAddresses: counts("IP"), dnsRecords: counts("DNS_RECORD"),
    },
    assets, sources: [...new Set(sources)], warnings: [...new Set(warnings)],
    durationMs: Date.now() - started,
  };
}
