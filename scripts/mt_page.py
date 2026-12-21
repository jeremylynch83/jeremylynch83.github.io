"""Render the MT source reference and case-comparison form from the imported source."""
import json
from html import escape as e
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
PATH = "/prediction/mechanical-thrombectomy/"
TITLE = "Mechanical thrombectomy decision support"
DESC = "Compare mechanical thrombectomy guideline classes, trial populations, outcomes and edge-case evidence for acute ischaemic stroke."
TRISTATES = [
    ("mass","Significant mass effect"),("salvage","Potentially salvageable tissue"),
    ("limited","Limited established infarct core (source-specific assessment)"),
    ("favourable","Favourable tissue imaging (clinical assessment)"),("largeTerritory","Large threatened territory"),
    ("brainstem","Very extensive bilateral and/or brainstem injury"),("flair","No corresponding FLAIR hyperintensity"),
    ("collaterals","CTA collaterals present"),("pmiFavourable","Favourable PMI (clinical assessment)"),
    ("aphasiaVision","Aphasia and/or hemianopia"),("isolated","Isolated culprit occlusion"),
    ("function","Good / independent baseline function"),("accessibility","Accessible target"),
    ("clinicalStatus","Overall clinical status and infarct extent assessed"),
    ("strokeCentre","Direct admission to MT centre"),("canadaTissue","Canadian guideline tissue criteria satisfied"),
    ("mismatchDistal","DISTAL protocol-specific late mismatch satisfied"),("ivtDistals","DISTALS protocol-specific IVT ineligibility satisfied"),
]

def field_html(key,label):
    return f'<label for="{key}">{e(label)}<select id="{key}" name="{key}"><option value="">Unknown</option><option value="yes">Yes</option><option value="no">No</option></select></label>'

def record_html(sheet,row,quote_ids):
    headers = sheet["headers"]
    values = row["values"]
    title = str(values[headers[0]])
    if sheet["id"] == "guide":
        title += " · " + str(values["Location"])
    elif sheet["id"] == "trial":
        title += " · " + str(values["Group"])
    elif sheet["id"] == "extra":
        title += " · " + str(values["Topic"])
    elif sheet["id"] == "note":
        title += " · " + str(values["Field"])
    elif sheet["id"] == "result":
        title += " · " + str(values["Outcome"])
    elif sheet["id"] == "edge":
        title += " · " + str(values["Anatomy or setting"])
    grade = values.get("Class / evidence") or values.get("Grade or design")
    fields = []
    for header in headers:
        v = values[header]
        value = e(str(v)) if v is not None else "·"
        if header in row["links"]:
            value = f'<a href="{e(row["links"][header],quote=True)}">{value}</a>'
        if header == "Quote IDs":
            value = " + ".join(f'<a href="#{quote_ids[q]}">{e(q)}</a>' for q in str(v).split(" + "))
        if header == "Direct quotation":
            value = f'<blockquote>{value}</blockquote>'
        fields.append(f'<div><dt>{e(header)}</dt><dd>{value}</dd></div>')
    grade_html = f'<span class="mt-grade">{e(str(grade))}</span>' if grade else ""
    return f'<article class="mt-record" id="{row["id"]}" data-row="{row["id"]}"><h3>{e(title)}</h3>{grade_html}<dl>{"".join(fields)}</dl><p class="mt-provenance">{e(sheet["name"])} · workbook row {row["row"]}</p></article>'


def build_mt(page):
    data = json.loads((ROOT/"data/mt/evidence.json").read_text())
    sheets = {s["id"]:s for s in data["sheets"]}
    quote_ids = {r["values"]["Quote ID"]:r["id"] for r in sheets["gquote"]["rows"]}
    form = (ROOT/"scripts/mt-form.html").read_text().replace("{{TRISTATES}}","".join(field_html(*x) for x in TRISTATES))
    order = ["guide","trial","result","edge","extra","gquote","tquote","ongoing","note"]
    lib = []
    for key in order:
        sheet = sheets[key]
        records = "".join(record_html(sheet,r,quote_ids) for r in sheet["rows"])
        lib.append(f'<details class="mt-library-group" id="library-{key}"><summary>{e(sheet["name"])} <span class="mt-count">({len(sheet["rows"])})</span></summary><p class="mt-muted">{e(sheet["description"])}</p><div>{records}</div></details>')
    # Static source links, all rows and citations remain readable without JS.
    sources={}
    for r in sheets["guide"]["rows"]:
        sources.setdefault(r["values"]["Guideline"],r["links"]["Guideline"])
    source_links=" · ".join(f'<a href="{e(u,quote=True)}">{e(k)}</a>' for k,u in sources.items())
    count=sum(len(s["rows"]) for s in data["sheets"])
    content=f"""<div id="mt-tool">
    <p class="small"><a href="/prediction/">Prediction tools</a> / Acute ischaemic stroke</p>
    <h1>{TITLE}</h1><p>{DESC}</p>
    <aside class="mt-review-notice"><strong>Draft for independent clinical review.</strong> Evidence snapshot: 21 December 2026. This is a source index, not a validated eligibility algorithm or a patient-specific recommendation. The result does not establish an indication or contraindication. Confirm full source criteria, local policy and current imaging. Do not enter patient identifiers or delay acute stroke care to use this page.</aside>
    {form}
    <section id="mt-library" aria-label="Complete evidence library">
      <h2>Complete evidence library</h2>
      <p>{count} entries from every worksheet of <em>NeuroTool_MT_Evidence.xlsx</em>. Quotation marks indicate verbatim excerpts from the saved evidence review. All other clinical fields are indexed criteria, metadata or numerical extraction. Read complete original sources, including footnotes, before use.</p>
      <p class="mt-source-links">{source_links}</p>
      <div id="mt-library-search" hidden><label for="mt-search">Search all evidence</label> <input type="search" id="mt-search" placeholder="e.g. ASPECTS 0, ORIENTAL, 2a, PCA"><button type="button" id="mt-clear-search" class="btn btn-outline-secondary btn-sm">Clear</button><span id="mt-search-count" role="status"></span></div>
      {''.join(lib)}
      <p class="mt-muted"><a href="/data/mt/evidence.json">Machine-readable evidence snapshot (JSON)</a> · <a href="#mt-form">Return to case details</a></p>
    </section>
    </div>"""
    extra_head='''<link rel="stylesheet" href="/css/mt-evidence.css">
  <script defer src="/js/mt-evidence-engine.js"></script>
  <script defer src="/js/mt-evidence-ui.js"></script>'''
    return PATH,page(PATH,TITLE,DESC,content,extra_head=extra_head)

