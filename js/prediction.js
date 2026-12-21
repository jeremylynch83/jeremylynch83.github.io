/* Shared UI for generated prediction pages. scores.js remains the calculation source. */
(function () {
    "use strict";
    const configElement = document.getElementById("prediction-config");
    if (!configElement) return;
    const config = JSON.parse(configElement.textContent);
    const models = {aneurysm_risk, avf_risk, avm_risk, carotid_stenosis, i_hypotension};
    const score = models[config.model];
    if (!score) throw new Error("Unknown prediction model");
    if (config.score) {
        if (!score.types.some(type => type.value === config.score)) throw new Error("Unknown score");
        score.selected = [config.score];
    }
    // Required by the original calculation functions.
    window.get_var = (name, variables) => variables.find(variable => variable.name === name);
    const includes = (field, name) => field.score.split("/").map(x => x.trim()).includes(name);
    const missing = value => value === null || value === undefined || value === "";
    function issue(model, field) {
        if (missing(field.selected)) return true;
        if (field.type === "number") {
            const value = Number(field.selected);
            return !Number.isFinite(value) || value < 0 ||
                (model === "carotid_stenosis" && field.name === "normal" && value === 0);
        }
        return false;
    }
    window.predictionApp = new Vue({
        el: "#prediction-app",
        data: {score, comparison: !config.score, showResults: false, messages: []},
        computed: {
            fields() { return this.score.variables.filter(field => this.score.selected.some(name => includes(field, name))); }
        },
        methods: {
            displayName(value) { return String(value).replace(/Feliziano/g, "Feliciano"); },
            calculate() {
                this.showResults = true;
                this.refresh();
            },
            change() { if (this.showResults) this.refresh(); },
            refresh() {
                const selected = this.score.selected.slice();
                this.messages = [];
                // The aneurysm engine has its own validated score-specific input checks.
                // For the other models, withhold incomplete scores independently.
                const ready = selected.filter(name => {
                    if (config.model === "aneurysm_risk") return true;
                    const invalid = this.score.variables.filter(field => includes(field, name) && issue(config.model, field));
                    if (!invalid.length) return true;
                    this.messages.push(this.displayName(name) + ": complete valid values for " + invalid.map(field => field.text).join("; ") + ".");
                    return false;
                });
                this.score.results = [];
                if (ready.length) {
                    try {
                        this.score.selected = ready;
                        this.score.calculate();
                        this.score.results = this.score.results.filter(result => ready.includes(result.name));
                    } finally {
                        this.score.selected = selected;
                    }
                }
            },
            reset() {
                this.score.variables.forEach(field => { field.selected = null; });
                this.score.results = [];
                this.messages = [];
                this.showResults = false;
            }
        }
    });
}());
