    /* GENERIC FUNCTIONS */


    function toTitleCase(str) {
        str = str.replaceAll("_", " ");
        return str.toLowerCase().split(' ').map(function(word) {
            return (word.charAt(0).toUpperCase() + word.slice(1));
        }).join(' ');
    }

    function strip_man(text) {
        return (text.replace(/\s\(([^)]+)\)/, ""));
    }

    function in_to_mm(inches) {
        return inches * 25.4;
    }

    function in_to_fr(inches) {
        return inches * 76.2;
    }

    function in_to_all(inches) {
        var text = "";
        if (inches != null || inches == "0") {
            var in_short = inches.toFixed(4) + "\"";
            var mm = in_to_mm(inches).toFixed(2) + " mm";
            var fr = in_to_fr(inches).toFixed(1) + " Fr";
            text = in_short + " (" + mm + ", " + fr + ")";
        } else {
            text = "N/A"
        }
        return text;
    }

    function format_name(name) {
        return name.toLowerCase().replace(/\s+/g, '');
    }

    function escapeResultText(value) {
        holdResultText.textContent = value;
        return holdResultText.innerHTML;
    }

    const holdResultText = document.createElement("span");

    /* SPECIFIC FUNCTIONS */

    function setupDevices(data) {

        var n = 0;
        for (; data[n].type != "date"; n++) {}
        var version = data[n].name;
        data.splice(n, 1);

        data.forEach(device => {
            //console.log(device.name);
            device.name = device.name.trim();
            device.type = toTitleCase(device.type.trim());
            device.name_man = device.name + " (" + device.type + ", " + device.manufacturer + ")";
        })

        return version;
    }

    function check_compatibility(parent, child) {
        const issues = [];
        const unknown = [];
        if (NeuroToolChecks.listedIncompatibility(parent, child)) {
            issues.push(`A recorded incompatibility was found between ${parent.name} and ${child.name}.`);
        }
        const required = child.recommendedParentId;
        if (typeof required === "number" && required > 0 && parent.minid > 0 && parent.minid < required) {
            issues.push(`The listed minimum inner diameter for delivering ${child.name} exceeds the inner diameter of ${parent.name}.`);
        }
        const childName = format_name(child.name);
        if (["onyx", "phil", "squid"].some(name => childName.includes(name))) {
            const dmso = NeuroToolChecks.dmsoStatus(parent.dmso);
            if (dmso === "no") issues.push(`${parent.name} is listed as incompatible with DMSO.`);
            if (dmso === "unknown") unknown.push(`DMSO compatibility is not recorded for ${parent.name}.`);
        }
        return {issues, unknown};
    }

    /* GLOBAL VARIABLES */

    var tXML = "<root id=\"root\"></root>";
    var tree = (new DOMParser).parseFromString(tXML, "text/xml"); // Stores device info
    var deviceInputs = []; // Stores info about input boxes

    const deviceList = window.NeuroToolCatalogue.devices;
    var version = setupDevices(deviceList);
    const detailGroups = new Map();
    let infoRequest = 0;

    function loadDeviceDetails(key) {
        const group = key[0];
        if (!detailGroups.has(group)) {
            const version = window.NeuroToolCatalogue.version;
            const request = fetch(`data/device-details/${group}.json?v=${version}`)
                .then(response => {
                    if (!response.ok) throw new Error("Device details unavailable");
                    return response.json();
                })
                .catch(error => {
                    detailGroups.delete(group);
                    throw error;
                });
            detailGroups.set(group, request);
        }
        return detailGroups.get(group).then(records => {
            if (!Object.prototype.hasOwnProperty.call(records, key)) {
                throw new Error("Device details unavailable for this catalogue version");
            }
            return records[key];
        });
    }

    /* Specific functions */

    const deviceTypeahead = {
        extends: VueBootstrapTypeahead,
        components: {
            VueBootstrapTypeaheadList: {
                extends: VueBootstrapTypeahead.components.VueBootstrapTypeaheadList,
                computed: {
                    matchedItems() {
                        return NeuroToolChecks.rankDeviceMatches(
                            this.data, this.query, this.minMatchingChars, this.maxMatches
                        );
                    }
                }
            }
        }
    };

    window.app = new Vue({
        components: {
            VueBootstrapTypeahead: deviceTypeahead
        },
        el: '#app',
        data: {
            convert_unit: {
                inches: null,
                french: null,
                mm: null
            },
            access: 'Access (optional)',
            devices: deviceList,
            deviceInputs: deviceInputs,
            id_count: 0,
            infoModal: {
                id: 'info-modal',
                device: {
                    name: null,
                    type: null,
                    manufacturer: null
                }

            },
            fitModal: {
                id: 'fit-modal',
                title: 'Fit Inside',
                first_device: "",
                n: 0,
                table: [],
                fields: [{
                        key: 'Name',
                        sortable: false
                    },
                    {
                        key: 'Type',
                        sortable: false
                    },
                    {
                        key: 'minid',
                        label: "Minimum inner diameter (inches)",
                        sortable: true
                    },
                    {
                        key: 'maxod',
                        label: "Maximum outer diameter (inches)",
                        sortable: true
                    },
                    {
                        key: 'Lengths',
                        sortable: false
                    },
                ],
                sortBy: 'minid',
                sortDesc: false,
            },
            similarModal: {
                id: 'similar-modal',
                title: 'Similar Devices',
                first_device: "",
                n: 0,
                table: [],
                fields: [{
                        key: 'Name',
                        sortable: false
                    },


                    {
                        key: 'minid',
                        label: "Minimum inner diameter (inches)",
                        sortable: true
                    },
                    {
                        key: 'maxod',
                        label: "Maximum outer diameter (inches)",
                        sortable: true
                    },
                    {
                        key: 'Lengths',
                        sortable: false
                    },
                ],
                sortBy: 'minid',
                sortDesc: false,
            },
            compareModal: {
                id: 'compare-modal',
                title: 'Compare',
                first_device: "",
                second_device: "",
                table: []
            },

            info_table: [],
            infoDetailsStatus: "",
            sizes_table: [],
            tablecaption: ""
        },

        methods: {
            convertFunction: function(unit) {
                if (unit == "inches") {
                    this.convert_unit.french = (this.convert_unit.inches * 76.2).toFixed(1);
                    this.convert_unit.mm = (this.convert_unit.inches * 25.4).toFixed(3);
                }
                if (unit == "french") {
                    this.convert_unit.inches = (this.convert_unit.french / 76.2).toFixed(3);
                    this.convert_unit.mm = (this.convert_unit.french / 3).toFixed(3);
                }
                if (unit == "mm") {
                    this.convert_unit.inches = (this.convert_unit.mm / 25.4).toFixed(3);
                    this.convert_unit.french = (this.convert_unit.mm * 3).toFixed(1);
                }
                return unit;
            },
            feedbackSubmit: function() {
                if (document.getElementById("message").value == "") {
                    document.getElementById("message").value = "No comment. ";
                }
                document.getElementById("submit_button").click();
            },

            updateDevice: function(passed, e) {

                tree.getElementById(passed).setAttribute("data", JSON.stringify(e));

                var index = deviceInputs.findIndex(
                    function(i) {
                        return i.id == passed;
                    }
                );

                deviceInputs[index].display_info = "OD: " + e.maxod.toFixed(4) + "\" (" + in_to_fr(e
                        .maxod)
                    .toFixed(1) +
                    " Fr).";

                if (e.minid != null && e.minid != 0) deviceInputs[index].display_info += " ID: " + e.minid
                    .toFixed(4) + "\".";
                if (e.length != null && e.length != "?") deviceInputs[index].display_info += " " + e
                    .length +
                    " cm";
                deviceInputs[index].active = "true";

                var xmlText = new XMLSerializer().serializeToString(tree);

            },

            changeDevice(input_name, new_device) {
                var index = deviceInputs.findIndex(
                    function(i) {
                        return i.id == input_name;
                    }
                );

                for (var p in this.$refs) {
                }

            },


            drawDiagram: function(diagram) {
                const svg = document.getElementById("diagram");
                const group = svg.querySelector("g");
                const labelGroup = document.getElementById("diagram-labels");
                group.replaceChildren();
                labelGroup.replaceChildren();

                const circles = [];
                const drawn = new Set();
                let nextLeft = 0;
                const labels = {
                    "outer-diameter": "recorded outer diameter",
                    "catheter-profile": "catheter profile used for fit",
                    "recorded-shaft": "recorded shaft diameter"
                };

                const place = (id, x, y, fitRadius, fitBasis, assembly) => {
                    const device = diagram.devices.get(id);
                    if (!device || !NeuroToolChecks.isDiameter(fitRadius)) return;
                    const profile = NeuroToolChecks.diagramProfile(device, fitRadius, fitBasis);
                    const radius = profile.outerRadius;
                    if (radius === null) return;
                    const basis = fitBasis === "delivery-clearance" ? "recorded-shaft" : fitBasis;
                    drawn.add(id);
                    const packing = diagram.packings.get(id);
                    const notes = packing && !packing.fits ? [...profile.notes, "Packing too wide"] : profile.notes;
                    assembly.push({id, name: device.name, x, y, radius, kind: "footprint", basis, profile, notes, style: "diagram-device",
                        title: `${device.name} - ${labels[basis]} ${(2 * radius).toFixed(4)} in`});

                    const lumenRadius = packing?.lumenRadius ?? (profile.wall ? profile.innerRadius : null);
                    if (NeuroToolChecks.isDiameter(lumenRadius)) {
                        const overflow = packing?.fits === false;
                        assembly.push({id, x, y, radius: lumenRadius, kind: "lumen", state: packing && (overflow ? "overflow" : "fit"),
                            style: overflow ? "diagram-overflow" : "diagram-lumen",
                            wallRim: profile.wall && !overflow,
                            title: `${device.name} - inner lumen ${(2 * lumenRadius).toFixed(4)} in${overflow ? " (packing exceeds this lumen)" : ""}`});
                    }
                    if (packing) {
                        for (const child of packing.circles) {
                            place(child.id, x + child.x, y + child.y, child.radius, child.basis, assembly);
                        }
                    }
                };

                for (const id of diagram.roots) {
                    const device = diagram.devices.get(id);
                    const assembly = [];
                    place(id, 0, 0, device.maxod / 2, "outer-diameter", assembly);
                    if (!assembly.length) continue;
                    const left = Math.min(...assembly.map(circle => circle.x - circle.radius));
                    const right = Math.max(...assembly.map(circle => circle.x + circle.radius));
                    const offset = nextLeft - left;
                    for (const circle of assembly) circles.push({...circle, x: circle.x + offset});
                    nextLeft += (right - left) * 1.18;
                }

                document.getElementById("diagram-missing").hidden = drawn.size === diagram.devices.size;
                svg.toggleAttribute("hidden", !circles.length);
                if (!circles.length) return;
                const layout = NeuroToolChecks.diagramLabelLayout(circles);
                document.getElementById("diagram-description").textContent = layout.labels.map(
                    label => [label.name, ...label.notes].join(", ")
                ).join(". ") + ".";
                svg.setAttribute("width", layout.width);
                svg.setAttribute("height", layout.height);
                svg.setAttribute("viewBox", `0 0 ${layout.width} ${layout.height}`);
                group.setAttribute("transform", `translate(${layout.tx},${layout.ty}) scale(${layout.scale})`);

                const ns = "http://www.w3.org/2000/svg";
                const palette = ["#006ab4", "#b9490e", "#007451", "#7d39bd", "#896000", "#ba2067", "#394cbe", "#a23e2c"];
                const deviceColours = new Map([...diagram.devices.keys()].map((id, i) =>
                    [id, palette[i] ?? `hsl(${(i * 137.508) % 360} 75% 24%)`]));
                const setColour = (element, id) => element.style.setProperty("--diagram-ink", deviceColours.get(id));
                const ringPath = (x, y, radius) =>
                    `M ${x - radius} ${y} a ${radius} ${radius} 0 1 0 ${2 * radius} 0 a ${radius} ${radius} 0 1 0 ${-2 * radius} 0 Z`;
                for (const item of circles) {
                    if (item.profile?.wall) {
                        const wall = document.createElementNS(ns, "path");
                        wall.setAttribute("d", ringPath(item.x, item.y, item.profile.outerRadius) +
                            " " + ringPath(item.x, item.y, item.profile.innerRadius));
                        wall.setAttribute("fill-rule", "evenodd");
                        wall.setAttribute("class", "diagram-wall");
                        wall.setAttribute("data-device-id", item.id);
                        setColour(wall, item.id);
                        group.appendChild(wall);
                    }
                    const circle = document.createElementNS(ns, "circle");
                    circle.setAttribute("cx", item.x);
                    circle.setAttribute("cy", item.y);
                    circle.setAttribute("r", item.radius);
                    circle.setAttribute("class", item.style + (item.profile?.wire ? " diagram-wire" : ""));
                    if (item.profile?.wall || item.wallRim) circle.classList.add("diagram-wall-rim");
                    circle.setAttribute("vector-effect", "non-scaling-stroke");
                    circle.setAttribute("data-device-id", item.id);
                    circle.setAttribute("data-kind", item.kind);
                    setColour(circle, item.id);
                    if (item.basis) circle.setAttribute("data-basis", item.basis);
                    if (item.state) circle.setAttribute("data-state", item.state);
                    const title = document.createElementNS(ns, "title");
                    title.textContent = item.title;
                    circle.appendChild(title);
                    group.appendChild(circle);
                }

                const canvas = document.createElement("canvas");
                const pen = canvas.getContext("2d");
                pen.font = "600 13px system-ui, sans-serif";
                const labelLines = (name, maxWidth) => {
                    let remainder = name.trim();
                    const result = [];
                    for (let i = 0; i < 2 && remainder; i++) {
                        if (pen.measureText(remainder).width <= maxWidth) {
                            result.push(remainder);
                            break;
                        }
                        const suffix = i === 1 ? "…" : "";
                        let cut = remainder.length;
                        while (cut > 1 && pen.measureText(remainder.slice(0, cut).trimEnd() + suffix).width > maxWidth) cut--;
                        if (!suffix) {
                            const boundary = remainder.lastIndexOf(" ", cut);
                            if (boundary > 0) cut = boundary;
                        }
                        result.push(remainder.slice(0, cut).trimEnd() + suffix);
                        remainder = remainder.slice(cut).trimStart();
                    }
                    return result;
                };
                for (const label of layout.labels) {
                    const link = document.createElementNS(ns, "polyline");
                    link.setAttribute("class", "diagram-leader");
                    link.setAttribute("data-device-id", label.id);
                    link.setAttribute("points", `${label.anchorX},${label.anchorY} ${label.elbowX},${label.anchorY} ${label.endX},${label.y}`);
                    link.setAttribute("vector-effect", "non-scaling-stroke");
                    setColour(link, label.id);
                    labelGroup.appendChild(link);

                    const text = document.createElementNS(ns, "text");
                    text.setAttribute("class", "diagram-label");
                    text.setAttribute("data-device-id", label.id);
                    text.setAttribute("text-anchor", label.side === "left" ? "end" : "start");
                    setColour(text, label.id);
                    const lines = labelLines(label.name, label.maxTextWidth).map(value => ({value}));
                    lines.push(...label.notes.map(value => ({value, note: true})));
                    lines.forEach(({value, note}, i) => {
                        const span = document.createElementNS(ns, "tspan");
                        span.setAttribute("x", label.textX);
                        span.setAttribute("y", label.y + 4 + (i - (lines.length - 1) / 2) * 13);
                        if (note) span.setAttribute("class", "diagram-label-note");
                        span.textContent = value;
                        text.appendChild(span);
                    });
                    const title = document.createElementNS(ns, "title");
                    title.textContent = [label.name, ...label.notes].join(" — ");
                    text.appendChild(title);
                    labelGroup.appendChild(text);
                }
            },

            updateInfo: function(deviceInfo, loadDetails = false) {
                const request = ++infoRequest;
                this.infoDetailsStatus = "";
                this.infoModal.device = deviceInfo ? {...deviceInfo, type: deviceInfo.type.toLowerCase()} : {name: "", type: "", manufacturer: ""};

                this.info_table = [];
                this.sizes_table = [];
                this.tablecaption = "";


                if (deviceInfo && deviceInfo.type.toLowerCase() !== "liquid embolic") {
                    this.info_table = [{
                        'Maximum outer diameter': in_to_all(deviceInfo.maxod),
                        ...(deviceInfo.minid != 0 && {
                            'Minimum inner diameter': in_to_all(deviceInfo.minid)
                        }),
                        ...(deviceInfo.length != "?" && {
                            'Lengths': deviceInfo.length + " cm"
                        })
                    }];
                }

                this.renderInfoExtra(deviceInfo);

                if (loadDetails && deviceInfo?.detailKey) {
                    this.infoDetailsStatus = "Loading additional device details…";
                    loadDeviceDetails(deviceInfo.detailKey).then(details => {
                        if (request !== infoRequest) return;
                        this.renderInfoExtra({...details, ...deviceInfo});
                        this.infoDetailsStatus = "";
                    }).catch(() => {
                        if (request === infoRequest) {
                            this.infoDetailsStatus = "Additional device details could not load. Dimensions are still available.";
                        }
                    });
                }

                this.similarModal.first_device = deviceInfo;
                this.similarModal.n = 0;
                this.similarModal.table = [];
                if (deviceInfo && this.deviceInputs.length === 1) this.similarUpdateTable(deviceInfo);
            },

            renderInfoExtra: function(deviceInfo) {
                var info_extra = "";

                for (let prop in (deviceInfo || {})) {
                    if (prop != "name" && prop != "type" && prop != "minid" && prop != "maxod" && prop !=
                        "length" && prop != "name_man" && prop != "manufacturer" && prop != "detailKey") {
                        switch (prop) {
                            case "url1":
                                info_extra += "<p><b>Manufacturer Information: </b>" + "<a href = \"" +
                                    deviceInfo[prop] + "\" target=\"_blank\">Link</a></p>";
                                "</p>";
                                break;
                            case "url2":
                                info_extra += "<p><b>Manufacturer Information 2: </b>" + "<a href = \"" +
                                    deviceInfo[prop] + "\" target=\"_blank\">Link</a></p>";
                                "</p>";
                                break;
                            case "ifu":
                                info_extra += "<p><b>Instructions For Use: </b>" + "<a href = \"" +
                                    deviceInfo[prop] + "\" target=\"_blank\">Link</a></p>";
                                "</p>";
                                break;
                            case "recommended":
                                info_extra += "<p><b>Recommended Catheter: </b>" + deviceInfo[prop] +
                                    "</p>";

                                break;
                            case "dmso":
                                const dmso = NeuroToolChecks.dmsoStatus(deviceInfo[prop]);
                                const dmsoLabel = {yes: "Yes", no: "No", unknown: "Not recorded"};
                                info_extra += "<p><b>DMSO compatibility: </b>" + dmsoLabel[dmso] + "</p>";
                                break;
                            case "vesselDiameters":
                                info_extra += "<p><b>Vessel diameters: </b>" + deviceInfo[prop] + "</p>";
                                break;
                            case "ctArtefacts":
                                info_extra += "<p><b>CT Artefact: </b>" + deviceInfo[prop] + "</p>";
                                break;
                            case "tipLengths":
                                info_extra += "<p><b>Tip lengths: </b>" + deviceInfo[prop] + "</p>";
                                break;
                            case "surfaceCoating":
                                info_extra += "<p><b>Surface Coating: </b>" + deviceInfo[prop] + "</p>";
                                break;
                            case "recommendedParentId":
                                info_extra +=
                                    "<p><b>Recommended parent device inner dimensions: </b>" +
                                    deviceInfo[prop] + "\"</p>";
                                break;
                            case "image":
                                info_extra +=
                                    "<p><b>Image:</b><p></p><img loading=\"lazy\" class = \"device_img\" src=\"device_images\\" +
                                    deviceInfo[prop] + "\" ></p>";
                                break;

                            case "youtube":
                                info_extra += "<p><b>Preparation: </b></p>";
                                info_extra +=
                                    "<iframe loading=\"lazy\" width=\"100%\" height=\"315\" src=\"" + deviceInfo[prop] +
                                    "\" title=\"YouTube video player\" frameborder=\"0\" allow=\"accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; cture-in-picture\" allowfullscreen></iframe>";
                                break;
                            case "tablecaption":
                                break;
                            case "sizetable":
                                var sizes = JSON.parse(deviceInfo[prop]);
                                this.sizes_table = sizes;
                                if (deviceInfo.tablecaption != null) this.tablecaption = deviceInfo
                                    .tablecaption;
                                break;
                            case "balt":
                                break;

                            default:
                                info_extra += "<p><b>" + toTitleCase(prop) + ": " + "</b>" + deviceInfo[
                                        prop] +
                                    "</p>";
                                break;

                        }
                    }
                }

                document.getElementById("info_extra").innerHTML = info_extra;
                document.getElementById("info_extra2").innerHTML = info_extra;
            },

            info: function(index) {
                var deviceInfo = JSON.parse(tree.getElementById(index).getAttribute("data"));
                this.updateInfo(deviceInfo, true);

                this.$root.$emit('bv::show::modal', this.infoModal.id);
            },
            resetInfoModal() {
                this.infoModal.title = ''
            },

            compareLaunch: function(index) {
                this.compareModal.first_device = JSON.parse(tree.getElementById(index).getAttribute(
                    "data"));
                var second_device = index;
                this.compareModal.table = [];
                this.$root.$emit('bv::show::modal', this.compareModal.id);
            },

            compare_device: function(index) {
                var second_device = index;
                this.compareModal.table = [];

                this.compareModal.table.push({
                    Name: this.compareModal.first_device.name + " (" + this.compareModal
                        .first_device
                        .manufacturer + ")",
                    'Maximum outer diameter': in_to_all(this.compareModal.first_device.maxod),
                    'Minimum inner diameter': in_to_all(this.compareModal.first_device.minid),
                    Lengths: this.compareModal.first_device.length + " cm"
                }, {
                    Name: second_device.name + " (" + second_device.manufacturer + ")",
                    'Maximum outer diameter': in_to_all(second_device.maxod),
                    'Minimum inner diameter': in_to_all(second_device.minid),
                    Lengths: second_device.length + " cm"
                });
            },

            similarUpdateTable: function(first_device) {

                deviceList.forEach(d => {
                    var required_id = null;

                    switch (d.type) {
                        case "Microcatheter":
                        case "Guide Catheter":
                        case "Long Sheath":
                        case "Catheter":
                        case "Intermediate Catheter":
                        case "Balloon":
                        case "Sheath":

                            if (d.minid < (first_device.minid * 1.05) &&
                                d.minid > (first_device.minid * 0.95) &&
                                d.type.toLowerCase() == first_device.type.toLowerCase()
                            ) {

                                this.similarModal.table.push({
                                    Name: d.name_man,
                                    minid: d.minid.toFixed(4),
                                    maxod: d.maxod.toFixed(4),
                                    Lengths: d.length + " cm",
                                    url: "/?search=" + encodeURIComponent(d.name)
                                });
                                this.similarModal.n++;

                            }
                            break;
                        case "Stent":
                        case "Coil":
                        case "Select Catheter":
                        case "Wire":
                        case "Stent Retriever":
                        case "Protection Device":
                            if (d.maxod < (first_device.maxod * 1.05) &&
                                d.maxod > (first_device.maxod * 0.95) &&
                                d.type.toLowerCase() == first_device.type.toLowerCase()
                            ) {
                                this.similarModal.table.push({
                                    Name: d.name_man,
                                    minid: d.minid.toFixed(3),
                                    maxod: d.maxod.toFixed(3),
                                    Lengths: d.length + " cm",
                                    url: "/?search=" + encodeURIComponent(d.name)
                                });
                                this.similarModal.n++;
                            }
                            break;
                        case "Liquid Embolic":
                            if (
                                d.type.toLowerCase() == first_device.type.toLowerCase()) {

                                this.similarModal.table.push({
                                    Name: d.name_man,
                                    url: "/?search=" + encodeURIComponent(d.name)
                                });
                                this.similarModal.n++;
                            }
                            break;
                        case "Intrasaccular Device":
                            if (
                                d.type.toLowerCase() == first_device.type.toLowerCase()) {

                                this.similarModal.table.push({
                                    Name: d.name_man,
                                    minid: d.minid.toFixed(3),
                                    maxod: d.maxod.toFixed(3),
                                    Lengths: d.length + " cm",
                                    url: "/?search=" + encodeURIComponent(d.name)
                                });
                                this.similarModal.n++;
                            }
                            break;
                        default:
                            break
                    }
                });

                this.similarModal.table.sort(function(a, b) {
                    return b[2] - a[2]
                });

            },

            similarLaunch: function(index) {
                this.similarModal.first_device = JSON.parse(tree.getElementById(index).getAttribute(
                    "data"));
                var first_device = this.similarModal.first_device;
                this.similarModal.n = 0;
                this.similarModal.table = [];

                this.similarUpdateTable(first_device);

                this.$root.$emit('bv::show::modal', this.similarModal.id);

            },

            fitLaunch: function(index) {
                this.fitModal.first_device = JSON.parse(tree.getElementById(index).getAttribute(
                    "data"));
                var first_device = this.fitModal.first_device;
                this.fitModal.n = 0;
                this.fitModal.table = [];

                var required_id = null;
                if (first_device.recommendedParentId != null) {
                    required_id = first_device.recommendedParentId;
                } else {
                    required_id = (first_device.maxod_cat !== undefined) ? first_device.maxod_cat : first_device.maxod;
                }

                var dmso_compat_needed = false;
                var dmso_string = first_device.name.toLowerCase();
                if (dmso_string.search("onyx") != -1 || dmso_string.search("phil") != -1 ||
                    dmso_string.search("squid") != -1) dmso_compat_needed = true;

                deviceList.forEach(d => {
                    if (required_id < d.minid && dmso_compat_needed == false) {

                        this.fitModal.table.push({
                            Name: d.name + " (" + d.manufacturer + ")",
                            Type: d.type,
                            minid: d.minid.toFixed(3),
                            maxod: d.maxod.toFixed(3),
                            Lengths: d.length + " cm"
                        });
                    } else if (required_id < d.minid && dmso_compat_needed == true) {

                        if (NeuroToolChecks.dmsoStatus(d.dmso) === "yes") {

                            this.fitModal.table.push({
                                Name: d.name + " (" + d.manufacturer + ")",
                                Type: d.type,
                                minid: d.minid.toFixed(3),
                                maxod: d.maxod.toFixed(3),
                                Lengths: d.length + " cm"
                            });

                        }
                    }
                });

                this.fitModal.n = this.fitModal.table.length;
                this.fitModal.table.sort(function(a, b) {
                    return b[2] - a[2]
                });


                this.$root.$emit('bv::show::modal', this.fitModal.id);
            },

            checkSizes: function() {
                var summary = {
                    blocked: false,
                    missing: false,
                    conditional: false,
                    incomplete: false,
                    pairs: 0,
                    sizes: "",
                    openLumens: [],
                    diagram: {roots: [], devices: new Map(), packings: new Map()},
                    stent_used: false,   // true for stent or intrasaccular
                    stent_note: ""
                };

                // Helpers
                function normaliseName(s) {
                    if (!s) return "";
                    return strip_man(String(s))
                        .replace(/\([^)]*\)/g, "")
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "")
                        .trim();
                }
                function parseRecommended(str) {
                    if (!str || typeof str !== "string") return [];
                    return str.split("/").map(s => normaliseName(s.trim())).filter(Boolean);
                }
                function recMatchesParent(recList, parentNameNorm) {
                    return recList.some(r =>
                        r === parentNameNorm || r.startsWith(parentNameNorm) || parentNameNorm.startsWith(r)
                    );
                }
                function isAdvisoryType(t) {
                    if (!t) return false;
                    const lt = String(t).toLowerCase();
                    return lt === "stent" || lt.startsWith("intrasaccular");
                }

                // Calculate fitting and collect lumen geometry for the comparison.
                const lumens = [];
                var x = tree.querySelectorAll("device");
                x.forEach(parent => {
                    var parent_data = "";
                    if (parent.getAttribute("data") != "") parent_data = JSON.parse(parent.getAttribute("data"));
                    if (parent_data) {
                        summary.diagram.devices.set(parent.id, parent_data);
                        if (parent.parentNode?.id === "root") summary.diagram.roots.push(parent.id);
                    }

                    // Only flag a truly top-level advisory device (no container)
                    if (parent_data && isAdvisoryType(parent_data.type)
                        && parent.parentNode && parent.parentNode.id === "root") {
                        summary.stent_used = true;
                    }

                    if (parent_data.minid_empirical !== undefined) {
                        parent_data.minid = parent_data.minid_empirical;
                    }

                    const shaftChildren = [];
                    if (NeuroToolChecks.canCompareLumen(parent_data)) {
                        const containerData = parent.parentNode?.getAttribute("data");
                        lumens.push({
                            device: parent_data,
                            containerName: containerData ? JSON.parse(containerData).name : null,
                            children: shaftChildren
                        });
                    }

                    if (parent.hasChildNodes() && !parent_data) summary.incomplete = true;

                    if (parent.hasChildNodes() && parent_data) {
                        const children = parent.childNodes;
                        var child_list = [];
                        var detailText = "";
                        var child_str = "";
                        const compatibilityIssues = [];
                        let missingDiameter = false;
                        const {isDiameter, fitFootprint, packFit} = NeuroToolChecks;

                        const parentNameNorm = normaliseName(parent_data.name);

                        children.forEach(child => {
                            if (child.getAttribute("data") != "") {

                                const child_data = JSON.parse(child.getAttribute("data"));
                                shaftChildren.push(child_data);

                                // Advisory logic for stent or intrasaccular devices
                                if (child_data && isAdvisoryType(child_data.type)) {
                                    const rawRecommended = child_data.recommended || "";
                                    const recList = parseRecommended(rawRecommended);
                                    const parentListed = recMatchesParent(recList, parentNameNorm);
                                    if (!parentListed) summary.stent_used = true;
                                }

                                const footprint = fitFootprint(child_data);
                                if (!isDiameter(footprint.diameter)) missingDiameter = true;
                                child_list.push({id: child.id, name: child_data.name, ...footprint});
                                summary.pairs++;

                                const length = NeuroToolChecks.compareLengths(parent_data.length, child_data.length);
                                const childName = escapeResultText(child_data.name);
                                const parentName = escapeResultText(parent_data.name);
                                if (length.status === "too-short") {
                                    summary.blocked = true;
                                    detailText += `<p>Every listed length for ${childName} is too short for ${parentName}.</p>`;
                                } else if (length.status === "conditional") {
                                    summary.conditional = true;
                                    const allowed = length.allowed.map(({outer, inner}) =>
                                        `${parentName} ${outer} cm with ${childName} ${inner} cm`);
                                    detailText += `<p>Length options that pass for this pair: ${allowed.join("; ")}.</p>`;
                                } else if (length.status === "missing") {
                                    summary.missing = true;
                                    const missing = [length.parentMissing && parentName, length.childMissing && childName].filter(Boolean);
                                    detailText += `<p>Length could not be assessed for ${childName} inside ${parentName}. Missing or unrecognised length for ${missing.join(" and ")}.</p>`;
                                }

                                const compatibility = check_compatibility(parent_data, child_data);
                                compatibilityIssues.push(...compatibility.issues);
                                if (compatibility.unknown.length) {
                                    summary.missing = true;
                                    detailText += compatibility.unknown.map(text => "<p>" + escapeResultText(text) + "</p>").join("");
                                }
                            } else summary.incomplete = true;
                        });

                        if (!child_list.length) return;
                        missingDiameter = missingDiameter || !isDiameter(parent_data.minid);
                        if (missingDiameter) {
                            summary.missing = true;
                            summary.sizes += `<p>Diameter could not be assessed for the devices inside ${escapeResultText(parent_data.name)}.</p>`;
                        }
                        summary.sizes += detailText;
                        const packing = missingDiameter ? null : packFit(parent_data.minid, child_list, d3);
                        if (packing) summary.diagram.packings.set(parent.id, packing);
                        if (packing && !packing.fits) {
                            summary.blocked = true;

                            switch (child_list.length) {
                                case 1:
                                    child_str = child_list[0].name;
                                    break;
                                case 2:
                                    child_str = "The combination of " + child_str + child_list[0].name + " and " + child_list[1].name;
                                    break;
                                default:
                                    child_str = child_str + "The combination of ";
                                    for (var n = 0; n < child_list.length; n++) {
                                        if (n < (child_list.length - 1)) child_str = child_str + child_list[n].name + ", ";
                                        if (n == (child_list.length - 1)) child_str = child_str + " and " + child_list[n].name + ",";
                                    }
                                    break;
                            }
                            summary.sizes += "<p style=\"color:#a02424\">" + escapeResultText(child_str) +
                                " does not fit inside " + escapeResultText(parent_data.name) + " by diameter.</p>";
                        }
                        if (compatibilityIssues.length) {
                            summary.blocked = true;
                            summary.sizes += compatibilityIssues.map(text => "<p>" + escapeResultText(text) + "</p>").join("");
                        }
                    }
                });

                summary.openLumens = NeuroToolChecks.rankOpenLumens(summary, lumens, (innerDiameter, shaftDiameters) =>
                    NeuroToolChecks.packFit(innerDiameter, shaftDiameters.map(diameter => ({diameter})), d3)?.fits === true
                );

                // Add advisory only if needed
                if (summary.stent_used) {
                    summary.stent_note = "Note: A stent or intrasaccular device is included. Whilst it may fit in the device, check the manufacturer’s Instructions for Use to confirm it can be reliably deployed.";
                }

                return summary;
            },


            updateSizer: function() {
                var result = this.checkSizes();
                const status = NeuroToolChecks.fitStatus(result);
                const labels = {
                    fail: ["", "Fit check failed. See the details below."],
                    conditional: ["Length-dependent", "Estimated fit depends on the device lengths. Check the exact variants together."],
                    missing: ["Insufficient data", "Fit could not be confirmed from the available device data."],
                    incomplete: ["Awaiting devices", "Select all devices to complete the fit check."],
                    pass: ["", "Everything fits ok."]
                };
                const [badge, label] = labels[status];
                document.getElementById("fit-card").dataset.status = status;
                const fitBadge = document.getElementById("fit-status-badge");
                fitBadge.textContent = badge;
                fitBadge.parentElement.hidden = !badge;

                let details = label ? `<p class="fit-verdict"><strong>${label}</strong></p>` : "";
                if (result.sizes) details += `<div class="fit-result-details">${result.sizes}</div>`;
                if (result.stent_note) details += `<p class="fit-advisory">${result.stent_note}</p>`;
                document.getElementById("result").innerHTML = details;
                document.querySelector(".fit-card-summary").hidden = !details;

                const angio = document.getElementById("fit-angiography");
                angio.hidden = !result.openLumens.length;
                angio.innerHTML = "";
                if (!angio.hidden) {
                    const entries = result.openLumens.map(({name, containerName, areaMm2}) => {
                        const position = containerName ? " (inside " + escapeResultText(containerName) + ")" : "";
                        const area = areaMm2 < 0.01 ? "&lt;0.01" : areaMm2.toFixed(2);
                        const percent = NeuroToolChecks.percentOfAngioReference(areaMm2);
                        const comparison = percent < 1 ? "&lt;1%" : Math.round(percent) + "%";
                        return `<li>${escapeResultText(name)}${position} <strong>${area} mm²</strong> <span class="angio-comparison">(${comparison} of 5 Fr angiography catheter)</span></li>`;
                    }).join("");
                    angio.innerHTML = '<section id="angiography-planning" aria-labelledby="angiography-planning-title">' +
                        '<h3 id="angiography-planning-title">Angiography planning</h3>' +
                        `<ol>${entries}</ol></section>`;
                }

                const rootData = tree.getElementById("device0")?.getAttribute("data");
                this.updateInfo(rootData ? JSON.parse(rootData) : null, this.deviceInputs.length === 1);
                this.drawDiagram(result.diagram);
            },


            addInput: function(where, text, type, parent, device) {

                id = "device" + this.id_count;
                this.id_count++;

                // Set up GUI
                var node = {};
                node.child_id = id;

                var n = {
                    'id': id,
                    'text': text,
                    'type': type,
                    'parent': parent,
                    'hierarchy': 0,
                    'hierarchy_text': '',
                    'display_info': "",
                    'input_text': "",
                    active: null
                };

                // Set up data structure
                var struct = tree.createElement("device");
                struct.setAttribute("id", id);
                struct.setAttribute("type", type);
                struct.setAttribute("data", "");

                // Get where in parent hierarchy
                var a = tree.getElementById(parent);
                var els = [];
                while (a) {
                    els.unshift(a);
                    a = a.parentNode;
                }

                // First element
                if (parent == null) {
                    deviceInputs.splice(0, 0, n);
                    tree.getElementById("root").appendChild(struct);
                } else {

                    if (where == "inside") { // Add below target device
                        n.hierarchy = els.length - 2;

                        var index = deviceInputs.findIndex(
                            function(i) {
                                return i.id == parent;
                            }
                        );
                        deviceInputs.splice(index + 1, 0, n);

                        tree.getElementById(parent).appendChild(struct);

                    } else { // Add beside target device
                        if (parent != "device0") {
                            n.hierarchy = els.length - 3;
                            n.parent = tree.getElementById(parent).parentNode.id;

                            var index = deviceInputs.findIndex(
                                function(i) {
                                    return i.id == parent;
                                }
                            );
                            deviceInputs.splice(index, 0, n);

                            tree.getElementById(parent).parentNode.appendChild(struct);

                        }
                    }
                }

                for (var i = 0; i < n.hierarchy; i++) {
                    n.hierarchy_text = n.hierarchy_text + '◼   ';
                }

                if (device) {
                    const index = NeuroToolChecks.findDeviceIndex(deviceList, device);

                    if (index != -1) {

                        this.updateDevice(id, deviceList[index]);
                        this.updateSizer();
                        this.$nextTick(() => {
                            this.$refs[id][0].inputValue = deviceList[index].name_man;
                        });

                    }

                }

                return id;
            },
            removeInput: function(id) {
                const node = tree.getElementById(id);
                if (!node) return;
                const removed = new Set(Array.from(node.querySelectorAll("device"), child => child.id));
                if (id === "device0") {
                    node.replaceChildren();
                    node.setAttribute("data", "");
                    const root = deviceInputs[0];
                    root.input_text = "";
                    root.display_info = "";
                    root.active = null;
                    const input = this.$refs.device0?.[0];
                    if (input) input.inputValue = "";
                    this.access = "Access (optional)";
                } else {
                    removed.add(id);
                    node.remove();
                }
                for (let i = deviceInputs.length - 1; i >= 0; i--) {
                    if (removed.has(deviceInputs[i].id)) deviceInputs.splice(i, 1);
                }
                this.updateSizer();
            }
        },

        created: function() {
            // Format is: ?search=neuron max
            const urlSearchParams = new URLSearchParams(window.location.search);
            const params = Object.fromEntries(urlSearchParams.entries());
            if (params.search == "conversion") {
                window.addEventListener('load', (event) => {
                    this.$root.$emit('bv::show::modal', "conversion_modal");
                });

            }

            var newInput1 = this.addInput("inside",
                "Enter device e.g. catheter, balloon, stent, flow-diverter, Onyx, wire ...",
                "guide catheters", null, params.search);


        }
    })
