/* Pure sizing and search rules shared with the regression tests. */
(function (root, factory) {
    if (typeof module === "object" && module.exports) module.exports = factory();
    else root.NeuroToolChecks = factory();
}(typeof globalThis !== "undefined" ? globalThis : this, function () {
    function parseLengths(value) {
        if (typeof value !== "number" && typeof value !== "string") return [];
        const parts = String(value).split("/").map(part => part.trim());
        if (!parts.every(part => /^(?:\d+\.?\d*|\.\d+)$/.test(part))) return [];
        const lengths = parts.map(Number);
        if (!lengths.every(n => Number.isFinite(n) && n > 0)) return [];
        return Array.from(new Set(lengths)).sort((a, b) => a - b);
    }

    function compareLengths(parent, child) {
        const outerLengths = parseLengths(parent);
        const innerLengths = parseLengths(child);
        if (!outerLengths.length || !innerLengths.length) {
            return {
                status: "missing",
                parentMissing: !outerLengths.length,
                childMissing: !innerLengths.length
            };
        }
        const allowed = [];
        for (const outer of outerLengths) {
            for (const inner of innerLengths) {
                if (inner > outer) allowed.push({outer, inner});
            }
        }
        if (!allowed.length) return {status: "too-short"};
        if (allowed.length === outerLengths.length * innerLengths.length) return {status: "pass"};
        return {status: "conditional", allowed};
    }

    function fitStatus(summary) {
        if (summary.blocked) return "fail";
        if (summary.missing) return "missing";
        if (summary.conditional) return "conditional";
        if (summary.pairs && !summary.incomplete) return "pass";
        return "incomplete";
    }

    function searchWords(value) {
        return String(value || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
            .toLowerCase().match(/[a-z0-9]+/g) || [];
    }

    function searchKey(value) {
        return searchWords(value).join("");
    }

    function rankDeviceMatches(items, query, minimum = 2, limit = 10) {
        const words = searchWords(query);
        const key = words.join("");
        if (key.length < minimum) return [];
        return items.map((item, index) => {
            const name = searchKey(item.data.name);
            const label = searchKey(item.text);
            let score = Infinity;
            if (name === key) score = 0;
            else if (name.startsWith(key)) score = 1;
            else if (name.includes(key)) score = 2;
            else if (label.includes(key)) score = 3;
            else if (words.length > 1 && words.every(word => label.includes(word))) score = 4;
            return {item, score, index};
        }).filter(match => Number.isFinite(match.score))
            .sort((a, b) => a.score - b.score || a.index - b.index)
            .slice(0, limit).map(match => match.item);
    }

    function findDeviceIndex(devices, value) {
        const name = String(value || "").trim();
        const exact = devices.findIndex(device => device.name === name);
        if (exact !== -1) return exact;
        const key = searchKey(name);
        if (!key) return -1;
        const matches = devices.flatMap((device, index) => searchKey(device.name) === key ? [index] : []);
        return matches.length === 1 ? matches[0] : -1;
    }

    return {parseLengths, compareLengths, fitStatus, rankDeviceMatches, findDeviceIndex};
}));
