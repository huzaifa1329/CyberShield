import { useState } from "react";
import { Search, Globe, Network, Users, Building2, ShieldAlert, ExternalLink, RefreshCw, Database, Link2 } from "lucide-react";
import api from "../api/client";

const types = ["ALL", "DOMAIN", "SUBDOMAIN", "WEBSITE", "SOCIAL_PROFILE", "IP", "DNS_RECORD"];
const colors = {
  HIGH: "text-green-400", MEDIUM: "text-yellow-400", LOW: "text-orange-400", UNVERIFIED: "text-gray-400",
};
const labels = {
  DOMAIN: "Domains", SUBDOMAIN: "Subdomains", WEBSITE: "Websites", SOCIAL_PROFILE: "Social profiles",
  IP: "IP addresses", DNS_RECORD: "DNS records",
};
function Stat({ label, value, icon: Icon }) {
  return <div className="panel p-4"><div className="flex items-center gap-2 text-gray-400 text-xs"><Icon size={16}/>{label}</div><p className="mt-3 text-2xl font-bold">{value ?? 0}</p></div>;
}
export default function OsintDiscovery() {
  const [query, setQuery] = useState("");
  const [knownWebsite, setKnownWebsite] = useState("");
  const [queryType, setQueryType] = useState("ORGANIZATION");
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState(null);
  const [history, setHistory] = useState([]);

  async function runDiscovery(event) {
    event.preventDefault();
    setError(""); setReport(null); setLoading(true);
    try {
      const response = await api.post("/osint", { query, queryType, knownWebsite });
      setReport(response.data.data);
      const recent = await api.get("/osint");
      setHistory(recent.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Discovery failed.");
    } finally { setLoading(false); }
  }
  const assets = (report?.assets || []).filter((asset) => filter === "ALL" || asset.assetType === filter);
  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <header>
        <p className="text-xs font-bold tracking-[2px] text-[#f25c2a]">PASSIVE INTELLIGENCE</p>
        <h1 className="mt-2 text-3xl font-bold">Digital Footprint Discovery</h1>
        <p className="mt-2 max-w-3xl text-sm text-gray-400">Discover publicly indexed domains, subdomains, DNS information, linked social profiles and related websites for an organization or public domain. Results are source-attributed candidates, not a guaranteed complete inventory.</p>
      </header>
      <section className="panel p-6 md:p-8">
        <form onSubmit={runDiscovery} className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setQueryType("ORGANIZATION")} className={`secondary-button ${queryType === "ORGANIZATION" ? "border-[#f25c2a] text-[#f25c2a]" : ""}`}><Building2 size={16}/> Organization name</button>
            <button type="button" onClick={() => setQueryType("WEBSITE")} className={`secondary-button ${queryType === "WEBSITE" ? "border-[#f25c2a] text-[#f25c2a]" : ""}`}><Globe size={16}/> Website / domain</button>
          </div>
          <label className="block text-sm text-gray-300">{queryType === "ORGANIZATION" ? "Organization, company, university or brand" : "Public website URL or domain"}</label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input className="field flex-1" required minLength={2} maxLength={180} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={queryType === "ORGANIZATION" ? "e.g. COMSATS University Islamabad" : "e.g. https://example.com"}/>
            <button className="primary-button flex items-center justify-center gap-2 sm:min-w-44" disabled={loading || !query.trim()}>{loading ? <RefreshCw size={17} className="animate-spin"/> : <Search size={17}/>} {loading ? "Discovering..." : "Discover Assets"}</button>
          </div>
          {queryType === "ORGANIZATION" && <div><label className="mb-2 block text-xs text-gray-500">Known official website (optional, improves domain-based discovery)</label><input className="field w-full" value={knownWebsite} onChange={(e) => setKnownWebsite(e.target.value)} placeholder="e.g. https://example.edu"/></div>}
          <p className="text-xs text-gray-500">Passive public-source discovery only. Only scan websites and assets you own or are authorized to assess. This feature does not perform exploitation or broad port scanning.</p>
        </form>
        {error && <div className="mt-5 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">{error}</div>}
        {loading && <div className="mt-5 rounded-lg bg-[#252e3a] p-4 text-sm text-gray-300">Querying public search, DNS, RDAP and Certificate Transparency sources. Individual sources may fail or return partial data.</div>}
      </section>
      {report && <>
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Stat label="Domains" value={report.summary?.domains} icon={Globe}/>
          <Stat label="Subdomains" value={report.summary?.subdomains} icon={Network}/>
          <Stat label="Websites" value={report.summary?.websites} icon={Link2}/>
          <Stat label="Social profiles" value={report.summary?.socialProfiles} icon={Users}/>
          <Stat label="IP addresses" value={report.summary?.ipAddresses} icon={Database}/>
          <Stat label="DNS records" value={report.summary?.dnsRecords} icon={ShieldAlert}/>
        </section>
        <section className="panel p-5">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">Discovery Results</h2><p className="mt-1 text-xs text-gray-500">{report.organizationName} · {report.status} · {report.durationMs} ms</p></div><select className="field max-w-52" value={filter} onChange={(e) => setFilter(e.target.value)}>{types.map((type) => <option key={type} value={type}>{type === "ALL" ? "All asset types" : labels[type] || type}</option>)}</select></div>
          <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="text-xs text-gray-500"><tr><th className="p-3">TYPE</th><th className="p-3">ASSET / VALUE</th><th className="p-3">SOURCE</th><th className="p-3">CONFIDENCE</th><th className="p-3">STATUS</th></tr></thead><tbody>{assets.map((asset, index) => <tr key={`${asset.assetType}-${asset.normalizedValue}-${index}`} className="border-t border-[#2a323e]"><td className="p-3 text-gray-400">{asset.assetType}</td><td className="max-w-[380px] break-all p-3">{/^https?:\/\//i.test(asset.value) ? <a href={asset.value} target="_blank" rel="noreferrer" className="text-[#f25c2a] hover:underline">{asset.value}<ExternalLink size={13} className="ml-1 inline"/></a> : asset.value}<p className="mt-1 text-xs text-gray-500">{asset.notes}</p></td><td className="p-3 text-gray-400">{asset.source}</td><td className={`p-3 ${colors[asset.confidence] || "text-gray-400"}`}>{asset.confidence}</td><td className="p-3 text-gray-400">{asset.verification}</td></tr>)}{!assets.length && <tr><td colSpan="5" className="p-8 text-center text-gray-500">No assets found in this category.</td></tr>}</tbody></table></div>
        </section>
        <section className="panel p-5"><h2 className="font-semibold">Sources & Coverage Notes</h2><div className="mt-3 flex flex-wrap gap-2">{(report.sources || []).map((source) => <span key={source} className="rounded-full border border-[#343d49] px-3 py-1 text-xs text-gray-300">{source}</span>)}</div>{(report.warnings || []).length > 0 && <div className="mt-4 space-y-2 text-xs text-yellow-300">{report.warnings.map((warning, i) => <p key={i}>• {warning}</p>)}</div>}<p className="mt-4 text-xs text-gray-500">Discovery is incomplete by nature: search results can be stale, CT entries may be historical, DNS may be unavailable, and social profiles are not automatically confirmed as official. Review each candidate before treating it as an owned asset.</p></section>
      </>}
      {history.length > 0 && <section className="panel p-5"><h2 className="font-semibold">Recent Discovery Runs</h2><div className="mt-3 space-y-2">{history.slice(0,5).map((item) => <div key={item._id} className="flex flex-wrap justify-between gap-2 border-t border-[#2a323e] py-3 text-sm"><span>{item.query}</span><span className="text-xs text-gray-500">{item.status} · {new Date(item.createdAt).toLocaleString()}</span></div>)}</div></section>}
    </div>
  );
}
