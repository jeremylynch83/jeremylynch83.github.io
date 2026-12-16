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

    function similarDevices(devices, selected) {
        if (!selected) return [];
        const type = String(selected.type || "").trim().toLowerCase();
        const name = searchKey(selected.name);
        const manufacturer = searchKey(selected.manufacturer);
        const byInnerDiameter = ["microcatheter", "guide catheter", "long sheath",
            "catheter", "intermediate catheter", "balloon", "sheath"];
        const byOuterDiameter = ["stent", "coil", "select catheter", "wire",
            "stent retriever", "protection device"];
        const diameterField = byInnerDiameter.includes(type) ? "minid"
            : byOuterDiameter.includes(type) ? "maxod" : null;

        return devices.filter(candidate => {
            if (String(candidate.type || "").trim().toLowerCase() !== type) return false;
            // Selected devices may be copies read back from the sizing tree.
            if (searchKey(candidate.name) === name &&
                searchKey(candidate.manufacturer) === manufacturer) return false;
            if (type === "liquid embolic" || type === "intrasaccular device") return true;
            if (!diameterField) return false;
            const reference = selected[diameterField];
            const diameter = candidate[diameterField];
            return diameter > reference * 0.95 && diameter < reference * 1.05;
        });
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
    const angioReference = Object.freeze({
        name: "5 Fr Merit Impress angiography catheter",
        innerDiameter: 0.046,
        source: "https://www.merit.com/wp-content/uploads/2014/09/PI-Angiography.pdf#page=13"
    });

    function percentOfAngioReference(openAreaMm2) {
        const referenceArea = Math.PI / 4 * (angioReference.innerDiameter * mmPerInch) ** 2;
        return typeof openAreaMm2 === "number" && Number.isFinite(openAreaMm2) && openAreaMm2 >= 0 ?
            100 * openAreaMm2 / referenceArea : null;
    }

    function diagramLabelLayout(circles) {
        if (!circles.length) return null;
        const width = 430;
        const noteCount = Math.max(0, ...circles.map(c => c.notes?.length || 0));
        const spacing = 44 + 13 * noteCount;
        const margin = 19 + 7 * noteCount;
        const left = Math.min(...circles.map(c => c.x - c.radius));
        const right = Math.max(...circles.map(c => c.x + c.radius));
        const top = Math.min(...circles.map(c => c.y - c.radius));
        const bottom = Math.max(...circles.map(c => c.y + c.radius));
        const midX = (left + right) / 2;
        const midY = (top + bottom) / 2;
        const scale = 170 / Math.max(right - left, bottom - top);
        const footprints = circles.filter(c => c.kind === "footprint")
            .sort((a, b) => a.x - b.x || b.radius - a.radius);
        // Choose a divider by balancing label crowding against leader length.
        // Keep the x order so the left and right leaders cannot cross each other.
        let split = 0;
        let routeCost = 0;
        let bestScore = Infinity;
        for (let count = 0; count <= footprints.length; count++) {
            if (count) routeCost += 2 * (footprints[count - 1].x - midX) * scale;
            const imbalance = count - (footprints.length - count);
            const score = routeCost + 11 * imbalance ** 2;
            if (score <= bestScore) {
                split = count;
                bestScore = score;
            }
        }
        const banks = {left: footprints.slice(0, split), right: footprints.slice(split)};
        const height = Math.max(208, 2 * margin + spacing * (Math.max(banks.left.length, banks.right.length) - 1));
        const tx = width / 2 - midX * scale;
        const ty = height / 2 - midY * scale;
        const labels = [];

        for (const [side, bank] of Object.entries(banks)) {
            const direction = side === "left" ? -1 : 1;
            const elbowX = side === "left" ? tx + left * scale - 7 : tx + right * scale + 7;
            const endX = elbowX + direction * 14;
            const textX = endX + direction * 5;
            const taken = [];
            const withAnchors = bank.map(circle => {
                const radius = circle.radius * scale;
                const cx = tx + circle.x * scale;
                const cy = ty + circle.y * scale;
                // Keep starts on the device's own outline, with distinct heights.
                const shifts = [0, -0.4, 0.4, -0.68, 0.68];
                for (let i = 1; i <= bank.length + 1; i++) shifts.push(-0.65 + 1.3 * i / (bank.length + 2));
                const options = shifts.map(shift => cy + shift * radius);
                const anchorY = options.find(y => taken.every(other => Math.abs(y - other) >= 3)) ??
                    options.find(y => !taken.includes(y)) ?? cy;
                taken.push(anchorY);
                const anchorX = cx + direction * Math.sqrt(Math.max(0, radius ** 2 - (anchorY - cy) ** 2));
                return {id: circle.id, name: circle.name, notes: circle.notes || [], anchorX, anchorY};
            }).sort((a, b) => a.anchorY - b.anchorY);

            // Stable vertical order on each side means the sloped leads cannot cross.
            const rows = [];
            for (const [i, anchor] of withAnchors.entries()) {
                rows.push(Math.max(anchor.anchorY, i === 0 ? margin : rows[i - 1] + spacing));
            }
            for (let i = rows.length - 1; i >= 0; i--) {
                rows[i] = Math.min(rows[i], i === rows.length - 1 ? height - margin : rows[i + 1] - spacing);
            }
            const drift = rows.length ? rows.reduce((sum, y, i) => sum + withAnchors[i].anchorY - y, 0) / rows.length : 0;
            const shift = rows.length ? Math.min(height - margin - rows.at(-1), Math.max(margin - rows[0], drift)) : 0;
            withAnchors.forEach((anchor, i) => labels.push({
                ...anchor, side, elbowX, endX, textX, y: rows[i] + shift,
                maxTextWidth: (side === "left" ? textX : width - textX) - 7
            }));
        }
        return {width, height, tx, ty, scale, labels};
    }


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

    function diagramProfile(device, footprintRadius, basis) {
        const type = String(device?.type || "").trim().toLowerCase();
        const clearance = basis === "delivery-clearance";
        // Keep the solver coordinates, but never draw a delivery requirement
        // as if it were a physical shaft.
        const outerRadius = clearance ? recordedShaftDiameter(device) / 2 : footprintRadius;
        const validOutline = isDiameter(outerRadius) && outerRadius <= footprintRadius;
        const innerRadius = isDiameter(device.minid) ? device.minid / 2 : null;
        const catheter = lumenTypes.has(type) || type === "microcatheter";
        return {
            outerRadius: validOutline ? outerRadius : null,
            innerRadius,
            wall: catheter && validOutline && innerRadius !== null && innerRadius < outerRadius,
            wire: type === "wire" && validOutline,
            notes: catheter && innerRadius === null ? ["Lumen not recorded"] : []
        };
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

    return {parseLengths, compareLengths, fitStatus, rankDeviceMatches, findDeviceIndex, similarDevices,
        listedIncompatibility, dmsoStatus, aneurysmInputIssue, isDiameter, fitFootprint, packFit, canCompareLumen, rankOpenLumens,
        angioReference, percentOfAngioReference, diagramLabelLayout, diagramProfile};
}));
