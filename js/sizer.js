    /* GENERIC FUNCTIONS */
    const pi = 3.14159;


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

    function check_multi_device(parent_od, children) {
        var it_fits = false;
        if (children.length > 0) {
            var child_array = JSON.parse(JSON.stringify(children));

            for (var n = 0; n < child_array.length; n++) {
                child_array[n].r = child_array[n].r;
            }
            child_array.sort((a, b) => b.r - a.r);
            d3.packSiblings(child_array);

            var needed_parent = d3.packEnclose(child_array);

            if (needed_parent.r <= parent_od) it_fits = true;
        }

        return it_fits;
    }


    function check_compatibility(parent, child) {
        var comment = "";

        parent_str = format_name(parent.name);
        child_str = format_name(child.name);

        // Names incompatibilities

        var parent_incompat = [];
        var child_incompat = [];

        if (parent.incompatibility != null) {
            parent_incompat = parent.incompatibility.split(/\//);
            for (var n = 0; n < parent_incompat.length; n++) {
                parent_incompat[n] = format_name(parent_incompat[n]);
            }
        }

        if (child.incompatibility != null) {
            child_incompat = child.incompatibility.split(/\//);
            for (var n = 0; n < parent_incompat.length; n++) {
                parent_incompat[n] = format_name(parent_incompat[n]);
            }
        }

        for (var x = 0; x < parent_incompat.length; x++) {
            if (child_str.includes(parent_incompat[x])) {
                comment = comment + "There is a possible incompatibility between the " + parent.name + " and the " +
                    child.name + ". ";
            }
        }

        for (var x = 0; x < child_incompat.length; x++) {
            if (parent_incompat.includes(child_incompat[x])) {
                comment = comment + "There is a possible incompatibility between the " + parent.name + " and the " +
                    child.name + ". ";
            }
        }

        // Parent sizes

        if (parent.minid < child.recommendedparentid) {
            comment += "The manufacturer recommends that " + child.name +
                " requires a larger inner diameter than that of " + parent.name + ". ";

        }


        //DMSO

        if (child_str.search("onyx") != -1 || child_str.search("phil") != -1 || child_str.search("squid") != -1) {
            if (parent.dmso != null) {
                if (parent.dmso != "yes") {
                    comment += parent.name + " is not DMSO compatible. ";
                }
            } else {
                comment += parent.name + " is not DMSO compatible. ";
            }
        }

        return comment;
    }

    /* GLOBAL VARIABLES */

    var tXML = "<root id=\"root\"></root>";
    var tree = (new DOMParser).parseFromString(tXML, "text/xml"); // Stores device info
    var deviceInputs = []; // Stores info about input boxes

    var version = setupDevices(deviceList);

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

                this.updateInfo(e);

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


drawDiagram: function() {
  const svg = document.getElementById("diagram");
  const g = svg.querySelector("g");
  // Clear previous drawing
  while (g.firstChild) {
    g.removeChild(g.firstChild);
  }

  // Ensure SVG has non-zero dimensions
  let svgWidth = parseFloat(svg.getAttribute("width"));
  let svgHeight = parseFloat(svg.getAttribute("height"));
  if (!svgWidth || svgWidth <= 0 || !svgHeight || svgHeight <= 0) {
    svgWidth = 250;
    svgHeight = 250;
    svg.setAttribute("width", svgWidth);
    svg.setAttribute("height", svgHeight);
  }

  // Get top-level device nodes
  const root = tree.getElementById("root");
  if (!root) return;
  const topDevices = [];
  Array.from(root.childNodes).forEach(child => {
    if (child.nodeType === 1 && child.tagName.toLowerCase() === "device") {
      topDevices.push(child);
    }
  });

  // Find the maximum outer diameter among top devices
  let maxOuter = 0;
  topDevices.forEach(device => {
    const dataStr = device.getAttribute("data");
    if (dataStr) {
      try {
        const deviceData = JSON.parse(dataStr);
        const od = parseFloat(deviceData.maxod) || 0;
        if (od > maxOuter) maxOuter = od;
      } catch (e) { }
    }
  });
  if (maxOuter <= 0) maxOuter = 1; // Fallback

  // Define your desired stroke width
  const strokeWidth = 1; // Adjust as needed

  // Center coordinates for the SVG
  const cx = svgWidth / 2 - 50;
  const cy = svgHeight / 2 - 50;

  // Compute available radius by subtracting half the stroke width
  // so the circle (including its stroke) is not clipped.
  const availableRadius = Math.min(cx, cy) - strokeWidth / 2;

  // Scale factor such that the largest circle (outer diameter) fits exactly
  const scale = availableRadius / (maxOuter / 2);

  // Recursive function to draw each device node
  function drawDevice(deviceNode, cx, cy) {
    const dataStr = deviceNode.getAttribute("data");
    if (!dataStr) return;
    let deviceData;
    try {
      deviceData = JSON.parse(dataStr);
    } catch (e) {
      return;
    }
    // Calculate circle radius from the device's outer diameter
    const outerDiameter = parseFloat(deviceData.maxod) || 0;
    const r = (outerDiameter / 2) * scale;

    // Create and append the circle
    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("cx", cx);
    circle.setAttribute("cy", cy);
    circle.setAttribute("r", r);
    circle.setAttribute("fill", "none");
    circle.setAttribute("stroke", "black");
    circle.setAttribute("stroke-width", strokeWidth);
    g.appendChild(circle);

    // Compute inner available radius using minid (or fallback to outerDiameter)
    let innerDiameter = parseFloat(deviceData.minid);
    if (!innerDiameter || innerDiameter <= 0) {
      innerDiameter = outerDiameter;
    }
    const innerR = (innerDiameter / 2) * scale;

    // Get child device nodes
    const children = [];
    Array.from(deviceNode.childNodes).forEach(child => {
      if (child.nodeType === 1 && child.tagName.toLowerCase() === "device") {
        children.push(child);
      }
    });
    if (children.length === 0) return;

    // If one child, center it; if multiple, arrange them evenly
    if (children.length === 1) {
      drawDevice(children[0], cx, cy);
    } else {
      // Compute child radii to find maximum radius for offset calculation
      const childRadii = children.map(child => {
        try {
          const childData = JSON.parse(child.getAttribute("data"));
          const childOd = childData.recommendedParentId ? parseFloat(childData.recommendedParentId) : parseFloat(childData.maxod);
          return (childOd / 2) * scale;
        } catch(e) {
          return 0;
        }
      });
      const maxChildR = Math.max(...childRadii);
      // Calculate offset so children fit within the parent's inner circle
      const offset = Math.max(0, innerR - maxChildR);
      const angleStep = 2 * Math.PI / children.length;
      children.forEach((child, i) => {
        const angle = i * angleStep;
        const childCx = cx + offset * Math.cos(angle);
        const childCy = cy + offset * Math.sin(angle);
        drawDevice(child, childCx, childCy);
      });
    }
  }

  // Draw the diagram: if a single top-level device, center it;
  // if multiple, arrange them around the center.
  if (topDevices.length === 1) {
    drawDevice(topDevices[0], cx, cy);
  } else {
    const angleStep = 2 * Math.PI / topDevices.length;
    const offset = Math.min(cx, cy) / 2;
    topDevices.forEach((device, i) => {
      const deviceCx = cx + offset * Math.cos(i * angleStep);
      const deviceCy = cy + offset * Math.sin(i * angleStep);
      drawDevice(device, deviceCx, deviceCy);
    });
  }
     },


            updateInfo: function(deviceInfo) {
                this.infoModal.device = deviceInfo;
                this.infoModal.device.type = this.infoModal.device.type.toLowerCase();

                this.info_table = [];
                this.sizes_table = [];
                this.tablecaption = "";


                if (deviceInfo.type != "liquid embolic") {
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

                var info_extra = "";

                for (let prop in deviceInfo) {
                    if (prop != "name" && prop != "type" && prop != "minid" && prop != "maxod" && prop !=
                        "length" && prop != "name_man" && prop != "manufacturer") {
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
                                info_extra += "<p><b>DMSO Compatibility: </b> Yes</p>";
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
                                    "<p><b>Image:</b><p></p><img class = \"device_img\" src=\"device_images\\" +
                                    deviceInfo[prop] + "\" ></p>";
                                break;

                            case "youtube":
                                info_extra += "<p><b>Preparation: </b></p>";
                                info_extra +=
                                    "<iframe width=\"100%\" height=\"315\" src=\"" + deviceInfo[prop] +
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

                this.similarModal.first_device = deviceInfo;
                var first_device = this.similarModal.first_device;
                this.similarModal.n = 0;
                this.similarModal.table = [];

                this.similarUpdateTable(first_device);
            },

            info: function(index) {
                var deviceInfo = JSON.parse(tree.getElementById(index).getAttribute("data"));
                this.updateInfo(deviceInfo);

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
                        this.fitModal.n++;
                    } else if (required_id < d.minid && dmso_compat_needed == true) {

                        if (d.dmso != null && (d.dmso == "yes" || d.dmso == "Yes" || d.dmso == "y" ||
                                d.dmso == "Y")) {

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

                this.fitModal.table.sort(function(a, b) {
                    return b[2] - a[2]
                });


                this.$root.$emit('bv::show::modal', this.fitModal.id);
            },

            checkSizes: function() {
                const minimum_run_area = 0;
                const five_fr = 0.0012566370614;

                var summary = {
                    blocked: false,
                    missing: false,
                    conditional: false,
                    incomplete: false,
                    pairs: 0,
                    sizes: "",
                    contrast_runs: [],
                    contrast_text: "",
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

                // Calculate fitting
                var x = tree.querySelectorAll("device");
                x.forEach(parent => {
                    var parent_data = "";
                    if (parent.getAttribute("data") != "") parent_data = JSON.parse(parent.getAttribute("data"));

                    // Only flag a truly top-level advisory device (no container)
                    if (parent_data && isAdvisoryType(parent_data.type)
                        && parent.parentNode && parent.parentNode.id === "root") {
                        summary.stent_used = true;
                    }

                    if (parent_data.minid_empirical !== undefined) {
                        parent_data.minid = parent_data.minid_empirical;
                        console.log("I have changed it");
                    }

                    var parent_area = pi * (parent_data.minid / 2) * (parent_data.minid / 2);

                    if (!parent.hasChildNodes() && parent_area > minimum_run_area &&
                        parent_data.type.toLowerCase() != "microcatheter" &&
                        parent_data.type.toLowerCase() != "balloon" &&
                        parent_data.type.toLowerCase() != "stent") {
                        summary.contrast_runs.push([ parent_data.name, parent_area ]);
                    }

                    if (parent.hasChildNodes() && !parent_data) summary.incomplete = true;

                    if (parent.hasChildNodes() && parent_data) {
                        const children = parent.childNodes;
                        var child_total_od = 0;
                        var child_list = [];
                        var length_txt = "";
                        var child_str = "";
                        var compat_str = "";
                        let missingDiameter = false;
                        const isDiameter = value => typeof value === "number" && Number.isFinite(value) && value > 0;

                        const parentNameNorm = normaliseName(parent_data.name);

                        children.forEach(child => {
                            if (child.getAttribute("data") != "") {

                                var child_od = 0;
                                const child_data = JSON.parse(child.getAttribute("data"));

                                // Advisory logic for stent or intrasaccular devices
                                if (child_data && isAdvisoryType(child_data.type)) {
                                    const rawRecommended = child_data.recommended || "";
                                    const recList = parseRecommended(rawRecommended);
                                    const parentListed = recMatchesParent(recList, parentNameNorm);
                                    if (!parentListed) summary.stent_used = true;
                                }

                                if (child_data.recommendedParentId != null) {
                                    child_od = child_data.recommendedParentId - 0.0001;
                                } else {
                                    child_od = (child_data.maxod_cat !== undefined) ? child_data.maxod_cat : child_data.maxod;
                                }
                                if (isDiameter(child_od)) child_total_od += child_od;
                                else missingDiameter = true;
                                child_list.push({ name: child_data.name, r: child_od });
                                summary.pairs++;

                                const length = NeuroToolChecks.compareLengths(parent_data.length, child_data.length);
                                const childName = escapeResultText(child_data.name);
                                const parentName = escapeResultText(parent_data.name);
                                if (length.status === "too-short") {
                                    summary.blocked = true;
                                    length_txt += `<p>Every listed length for ${childName} is too short for ${parentName}.</p>`;
                                } else if (length.status === "conditional") {
                                    summary.conditional = true;
                                    const allowed = length.allowed.map(({outer, inner}) =>
                                        `${parentName} ${outer} cm with ${childName} ${inner} cm`);
                                    length_txt += `<p>Length options that pass for this pair: ${allowed.join("; ")}.</p>`;
                                } else if (length.status === "missing") {
                                    summary.missing = true;
                                    const missing = [length.parentMissing && parentName, length.childMissing && childName].filter(Boolean);
                                    length_txt += `<p>Length could not be assessed for ${childName} inside ${parentName}. Missing or unrecognised length for ${missing.join(" and ")}.</p>`;
                                }

                                compat_str = compat_str + check_compatibility(parent_data, child_data);
                            } else summary.incomplete = true;
                        });

                        if (!child_list.length) return;
                        missingDiameter = missingDiameter || !isDiameter(parent_data.minid);
                        if (missingDiameter) {
                            summary.missing = true;
                            summary.sizes += `<p>Diameter could not be assessed for the devices inside ${escapeResultText(parent_data.name)}.</p>`;
                        }
                        summary.sizes += length_txt;
                        const diameterFails = !missingDiameter && !check_multi_device(parent_data.minid, child_list);
                        if (diameterFails) {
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
                        if (compat_str) {
                            summary.blocked = true;
                            summary.sizes += "<p>" + compat_str + "</p>";
                        }

                        // Calculate space left
                        var children_area = pi * (child_total_od / 2) * (child_total_od / 2);
                        var dif_area = parent_area - children_area;
                        if (!missingDiameter && dif_area > minimum_run_area &&
                            parent_data.type.toLowerCase() != "microcatheter" &&
                            parent_data.type.toLowerCase() != "balloon" &&
                            parent_data.type.toLowerCase() != "stent") {
                            summary.contrast_runs.push([ parent_data.name, dif_area ]);
                        }
                    }

                });

                function strength_calc(area) {
                    var strength = "";
                    ratio = parseInt((area / five_fr) * 100);
                    if (ratio < 20) {
                        strength = " (very little space)";
                    } else if (ratio >= 20 && ratio < 30) {
                        strength = " (not much space)";
                    } else if (ratio >= 30 && ratio < 75) {
                        strength = " (some space)";
                    } else if (ratio >= 75) {
                        strength = " (lots of space)";
                    }
                    return strength;
                }

                if (summary.contrast_runs.length != 0) {
                    summary.contrast_runs.sort(function(a, b) {
                        if (a[1] < b[1]) return 1;
                        if (a[1] > b[1]) return -1;
                    });

                    if (summary.contrast_runs.length == 1) {
                        summary.contrast_text += "You can do cerebral angiography through the " +
                            summary.contrast_runs[0][0] + strength_calc(summary.contrast_runs[0][1]) + ".";
                    } else {
                        summary.contrast_text += "The best device for cerebral angiography is the " +
                            summary.contrast_runs[0][0] + strength_calc(summary.contrast_runs[0][1]) + ". ";
                        summary.contrast_text += "Angiography strength through the remaining catheters is as follows: ";
                        for (var n = 1; n < summary.contrast_runs.length; n++) {
                            summary.contrast_text += summary.contrast_runs[n][0] + strength_calc(summary.contrast_runs[n][1]);
                            if (n < (summary.contrast_runs.length - 1)) summary.contrast_text += ", ";
                            else summary.contrast_text += ".";
                        }
                    }
                } else {
                }

                // Add advisory only if needed
                if (summary.stent_used) {
                    summary.stent_note = "Note: A stent or intrasaccular device is included. Whilst it may fit in the device, check the manufacturer’s Instructions for Use to confirm it can be reliably deployed.";
                }

                return summary;
            },


            updateSizer: function() {
                var result = this.checkSizes();
                var result_text = "";

                const status = NeuroToolChecks.fitStatus(result);
                const labels = {
                    fail: ["#a02424", "Fit check failed. See the details below."],
                    conditional: ["#745600", "Estimated fit depends on the device lengths. Check the exact variants together."],
                    missing: ["#745600", "Fit could not be confirmed from the available dimensions."],
                    incomplete: ["#415663", "Select all devices to complete the fit check."],
                    pass: ["#176236", "The recorded dimensions pass the fit check. Verify manufacturer compatibility for the exact devices."]
                };
                const [colour, label] = labels[status];
                result_text = `<p style="color:${colour}"><strong>${label}</strong></p>`;
                result_text += result.sizes;
                result_text += "<p style=\"font-size: medium\">" + result.contrast_text + "</p>";

                if (result.stent_note) {
                    result_text += "<p style=\"font-size: medium; color:#8a6d3b\">" + result.stent_note + "</p>";
                }

                document.getElementById("result").innerHTML = result_text;
                this.updateInfo(JSON.parse(tree.getElementById("device0").getAttribute("data")));
                this.drawDiagram();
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

                if (id != "device0") {
                    tree.getElementById(id).remove();
                    var index = deviceInputs.findIndex(
                        function(i) {
                            return i.id == id;
                        }
                    );
                    deviceInputs.splice(index, 1);
                    this.updateSizer();
                } else if (id == "device0") {
                    this.$refs.device0[0].inputValue = "";
                    this.updateSizer();

                }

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
