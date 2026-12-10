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

    function listedIncompatibility(parent, child) {
        const namesMatch = (rules, other) => {
            const name = searchKey(other.name);
            return name && typeof rules === "string" && rules.split("/").some(rule => {
                const key = searchKey(rule);
                return key && name.includes(key);
            });
        };
        return Boolean(namesMatch(parent.incompatibility, child) || namesMatch(child.incompatibility, parent));
    }

    function dmsoStatus(value) {
        const answer = String(value ?? "").trim().toLowerCase();
        if (answer === "yes" || answer === "y") return "yes";
        if (answer === "no" || answer === "n") return "no";
        return "unknown";
    }

    function aneurysmInputIssue(score, variables) {
        const fields = new Map(variables.map(field => [field.name, field]));
        const required = {
            PHASES: ["size", "site", "ethnicity", "hypertension", "Age", "other_sah"],
            ISUIA: ["size", "site", "other_sah"],
            UIATS: variables.filter(field => field.score?.split("/").includes("UIATS")).map(field => field.name)
        }[score];
        const missing = required.filter(name => {
            const field = fields.get(name);
            if (!field) return true;
            const value = field.selected;
            if (value == null || (typeof value === "string" && !value.trim())) return true;
            if (field.type === "number") {
                if (typeof value !== "number" && typeof value !== "string") return true;
                const number = Number(value);
                return !Number.isFinite(number) || number <= 0 || (name === "Age" && !Number.isInteger(number));
            }
            return !field.options?.some(option => option?.value === value);
        });
        if (missing.length) {
            return "Complete these fields before calculating: " + missing.map(name => fields.get(name)?.text || name).join(", ") + ".";
        }
        if (score === "PHASES") {
            if (fields.get("site").selected === "cavernous") return "PHASES is not calculated for a cavernous ICA aneurysm.";
            if (!["american", "japanese", "finnish"].includes(fields.get("ethnicity").selected)) {
                return "No PHASES estimate is available for the selected population.";
            }
        }
        return "";
    }

    const lumenTypes = new Set(["catheter", "guide catheter", "intermediate catheter",
        "angiographic catheter", "select catheter", "sheath", "long sheath"]);
    const shaftTypes = new Set([...lumenTypes, "microcatheter", "wire"]);
    const isDiameter = value => typeof value === "number" && Number.isFinite(value) && value > 0;
    const mmPerInch = 25.4;

    function fitFootprint(device) {
        if (device.recommendedParentId != null) {
            return {diameter: device.recommendedParentId - 0.0001, basis: "delivery-clearance"};
        }
        if (device.maxod_cat !== undefined) {
            return {diameter: device.maxod_cat, basis: "catheter-profile"};
        }
        return {diameter: device.maxod, basis: "outer-diameter"};
    }

    function packFit(innerDiameter, children, packer) {
        if (!isDiameter(innerDiameter) || !children.length ||
            children.some(child => !isDiameter(child.diameter))) return null;

        // Preserve the fit solver's established diameter units and tolerance.
        // Convert all coordinates and radii together to physical inches for drawing.
        const circles = children.map(child => ({...child, r: child.diameter})).sort((a, b) => b.r - a.r);
        packer.packSiblings(circles);
        const enclosure = packer.packEnclose(circles);
        return {
            fits: enclosure.r <= innerDiameter,
            lumenRadius: innerDiameter / 2,
            enclosingRadius: enclosure.r / 2,
            circles: circles.map(({id, basis, r, x, y}) => ({
                id, basis, radius: r / 2, x: (x - enclosure.x) / 2, y: (y - enclosure.y) / 2
            }))
        };
    }

    function canCompareLumen(device) {
        return lumenTypes.has(String(device?.type || "").trim().toLowerCase());
    }

    function recordedShaftDiameter(device) {
        if (!shaftTypes.has(String(device?.type || "").trim().toLowerCase())) return null;
        const measured = [device.maxod, device.maxod_cat].filter(isDiameter);
        // A minimum delivery-lumen requirement is not a physical shaft diameter.
        return measured.length ? Math.max(...measured) : null;
    }

    function rankOpenLumens(summary, lumens, canPack) {
        if (fitStatus(summary) !== "pass") return [];
        return lumens.flatMap(({device, containerName, children}) => {
            if (!canCompareLumen(device) || !isDiameter(device.minid)) return [];
            const shaftDiameters = children.map(recordedShaftDiameter);
            if (shaftDiameters.some(diameter => diameter === null)) return [];
            if (shaftDiameters.length && !canPack(device.minid, shaftDiameters)) return [];
            const idSquared = device.minid ** 2;
            const occupied = shaftDiameters.reduce((total, diameter) => total + diameter ** 2, 0);
            const available = idSquared - occupied;
            if (available <= 0) return [];
            return [{
                name: device.name,
                containerName,
                areaMm2: Math.PI / 4 * mmPerInch ** 2 * available,
                openFraction: available / idSquared
            }];
        }).sort((a, b) => b.areaMm2 - a.areaMm2);
    }

    return {parseLengths, compareLengths, fitStatus, rankDeviceMatches, findDeviceIndex,
        listedIncompatibility, dmsoStatus, aneurysmInputIssue, isDiameter, fitFootprint, packFit, canCompareLumen, rankOpenLumens};
}));
