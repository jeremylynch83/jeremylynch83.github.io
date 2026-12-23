/* ONS National life tables: UK, 2023–2025, released 10 December 2026.
 * Source: https://www.ons.gov.uk/peoplepopulationandcommunity/birthsdeathsandmarriages/lifeexpectancies/datasets/nationallifetablesunitedkingdomreferencetables
 * Worksheet 2023-2025, qx ages 18–99 (C25:C106 and J25:J106), ex at 100 (F107 and M107).
 * Extracted workbook SHA256: c4c4446248f4f38c3f9c8b2d0e46e6dc394e1c26f7748d270fc38acc4b068787
 * All qx values cross-checked against the separate ONS qx time-series workbook.
 * Crown copyright, Open Government Licence v3.0. */
(function (root, factory) {
    if (typeof module === "object" && module.exports) module.exports = factory();
    else root.NeuroToolAneurysmProjection = factory();
}(typeof self !== "undefined" ? self : this, function () {
    "use strict";
    const FIRST_AGE = 18;
    const TAIL_AGE = 100;
    const mortality = {
        male: {qx: [
            0.000461, 0.000499, 0.000494, 0.000469, 0.000511, 0.000515, 0.000536, 0.000524, 0.000617, 0.000574,
            0.000662, 0.000718, 0.000756, 0.000819, 0.000844, 0.000927, 0.001004, 0.001115, 0.001222, 0.001272,
            0.001337, 0.001431, 0.00158, 0.001731, 0.001901, 0.002079, 0.002188, 0.002339, 0.002557, 0.002826,
            0.002981, 0.003367, 0.003636, 0.004001, 0.004293, 0.004569, 0.004886, 0.005326, 0.005765, 0.006081,
            0.00667, 0.007179, 0.007692, 0.008417, 0.00905, 0.009772, 0.010859, 0.011649, 0.012838, 0.014413,
            0.015623, 0.017297, 0.019036, 0.020727, 0.022777, 0.02497, 0.027394, 0.030185, 0.03288, 0.035929,
            0.040736, 0.045803, 0.051411, 0.057473, 0.065262, 0.072915, 0.08283, 0.092404, 0.103148, 0.114781,
            0.13058, 0.146832, 0.160395, 0.178354, 0.201178, 0.221091, 0.244037, 0.271491, 0.291584, 0.32412,
            0.342596, 0.361196
        ], remainingAt100: 1.83},
        female: {qx: [
            0.000198, 0.000201, 0.00023, 0.00023, 0.000211, 0.000217, 0.000233, 0.000229, 0.000241, 0.000286,
            0.000289, 0.000319, 0.000355, 0.000387, 0.000433, 0.000488, 0.000497, 0.000602, 0.000649, 0.000712,
            0.00074, 0.000873, 0.000924, 0.001006, 0.001133, 0.001212, 0.001351, 0.001375, 0.001521, 0.001646,
            0.001856, 0.002063, 0.002315, 0.002462, 0.00254, 0.002827, 0.003029, 0.003249, 0.003574, 0.00399,
            0.004191, 0.004588, 0.004964, 0.005264, 0.005905, 0.006652, 0.007122, 0.007736, 0.008671, 0.009663,
            0.010432, 0.011372, 0.012451, 0.0136, 0.015234, 0.016511, 0.018325, 0.020786, 0.022455, 0.025222,
            0.028432, 0.032683, 0.037043, 0.04172, 0.047638, 0.054589, 0.062542, 0.068893, 0.078645, 0.089242,
            0.100648, 0.113669, 0.130437, 0.147371, 0.167052, 0.184976, 0.203778, 0.224294, 0.24787, 0.271236,
            0.297993, 0.32014
        ], remainingAt100: 2.12},

    };
    // Illustrative competing-risks scenario, not a validated long-term PHASES model.
    // Convert published five-year net rupture probability into a fixed hazard.
    // For each age use piecewise constant independent rupture and mortality hazards,
    // with the ONS all-cause mortality hazard as a proxy for non-rupture mortality.
    // At age 100 use an exponential residual lifetime with the published mean ex.
    function cumulativeIncidence(p5, age, sex, years = Infinity) {
        if (!Number.isFinite(p5) || p5 < 0 || p5 >= 1 ||
            !Number.isInteger(age) || age < FIRST_AGE || age > TAIL_AGE ||
            !Object.prototype.hasOwnProperty.call(mortality, sex) ||
            !(years === Infinity || (Number.isFinite(years) && years >= 0))) return null;
        const data = mortality[sex];
        const rupture = -Math.log1p(-p5) / 5;
        let eventFree = 1, probability = 0, remaining = years;
        for (let a = age; a < TAIL_AGE && remaining > 0; a++) {
            const death = -Math.log1p(-data.qx[a - FIRST_AGE]);
            const total = rupture + death;
            const dt = Math.min(remaining, 1);
            probability += eventFree * rupture / total * -Math.expm1(-total * dt);
            eventFree *= Math.exp(-total * dt);
            remaining -= dt;
        }
        if (remaining > 0) {
            const total = rupture + 1 / data.remainingAt100;
            probability += eventFree * rupture / total * -Math.expm1(-total * remaining);
        }
        return probability;
    }

    function project(p5, age, sex = null) {
        if (sex !== null && sex !== "male" && sex !== "female") return null;
        const sexes = sex === null ? ["male", "female"] : [sex];
        const rows = sexes.map(sex => ({
            sex,
            tenYear: cumulativeIncidence(p5, age, sex, 10),
            lifetime: cumulativeIncidence(p5, age, sex)
        }));
        return rows.some(row => row.tenYear === null || row.lifetime === null) ? null : rows;
    }
    return {cumulativeIncidence, project};
}));
