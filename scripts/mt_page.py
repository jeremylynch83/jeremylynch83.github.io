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
    ("brainstem","Very extensive bilateral and/or brainstem injury"),("flair","No corresponding hyperintensity on fluid-attenuated inversion recovery MRI"),
    ("collaterals","CT angiography collaterals present"),("pmiFavourable","Favourable Pons-Midbrain Index (clinical assessment)"),
    ("aphasiaVision","Aphasia and/or hemianopia"),("isolated","Isolated culprit occlusion"),
    ("function","Good / independent baseline function"),("accessibility","Accessible target"),
    ("clinicalStatus","Overall clinical status and infarct extent assessed"),
    ("strokeCentre","Direct admission to a thrombectomy centre"),("canadaTissue","Canadian guideline tissue criteria satisfied"),
    ("mismatchDistal","DISTAL protocol-specific late mismatch satisfied"),("ivtDistals","Ineligible for intravenous thrombolysis under the DISTALS protocol"),
]

def field_html(key,label):
    return f'<label for="{key}">{e(label)}<select id="{key}" name="{key}"><option value="">Unknown</option><option value="yes">Yes</option><option value="no">No</option></select></label>'

def record_html(sheet,row,quote_ids,passages,reviewed_criteria=None):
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
        if header == "Quote IDs" and v != "·":
            value = " + ".join(f'<a href="#{quote_ids[q]}">{e(q)}</a>' for q in str(v).split(" + "))
        if header == "Direct quotation":
            value = f'<blockquote>{value}</blockquote><span class="mt-quote-label">Archived source excerpt from the evidence workbook</span>'
        fields.append(f'<div><dt>{e(header)}</dt><dd>{value}</dd></div>')
    grade_html = f'<span class="mt-grade">{e(str(grade))}</span>' if grade else ""
    reviewed = passages.get(row["id"])
    if reviewed:
        passage_link = f'<a href="{e(reviewed["url"],quote=True)}">Full original passage</a> · {e(reviewed["location"])}'
        fields.append(f'<div><dt>Original passage</dt><dd>{passage_link}</dd></div>')
    if reviewed_criteria:
        fields.append(f'<div><dt>Eligibility review (23 December 2026)</dt><dd>{e(reviewed_criteria["note"])} <a href="{e(reviewed_criteria["url"],quote=True)}">Original selection criteria</a></dd></div>')
    provenance = "Supplemental evidence · reviewed 23 December 2026" if row.get("supplemental") else f'{e(sheet["name"])} · workbook row {row["row"]}'
    return f'<article class="mt-record" id="{row["id"]}" data-row="{row["id"]}"><h3>{e(title)}</h3>{grade_html}<dl>{"".join(fields)}</dl><p class="mt-provenance">{provenance}</p></article>'



def build_mt(page):
    form = (ROOT/"scripts/mt-form.html").read_text().replace("{{TRISTATES}}","".join(field_html(*x) for x in TRISTATES))
    content=f"""<div id="mt-tool">
    <p class="small"><a href="/prediction/">Prediction tools</a> / Acute ischaemic stroke</p>
    <h1>{TITLE}</h1>
    {form}
    </div>"""
    extra_head='''<link rel="stylesheet" href="/css/mt-evidence.css?v=13">
  <script defer src="/js/mt-evidence-engine.js?v=7"></script>
  <script defer src="/js/mt-guidance.js?v=12"></script>
  <script defer src="/js/mt-evidence-ui.js?v=15"></script>'''
    return PATH,page(PATH,TITLE,DESC,content,extra_head=extra_head)


def build_mt_archive(page):
    """Keep the complete evidence snapshot accessible independently of case filtering."""
    data=json.loads((ROOT/"data/mt/evidence.json").read_text())
    sheets={s["id"]:s for s in data["sheets"]}
    passages=json.loads((ROOT/"data/mt/passages.json").read_text())["records"]
    quote_ids={r["values"]["Quote ID"]:r["id"] for r in sheets["gquote"]["rows"]}
    order=["guide","trial","result","edge","extra","gquote","tquote","ongoing","note"]
    records=[]
    review=data.get("eligibilityReview",{})
    for key in order:
        sheet=sheets[key]
        rows="".join(record_html(sheet,r,quote_ids,passages,review.get("records",{}).get(r["id"])) for r in sheet["rows"])
        if key in ("guide","extra"):
            rows+="".join(record_html(sheet,r,quote_ids,passages,review.get("records",{}).get(r["id"])) for r in review.get("guidelines" if key=="guide" else "additional",[]))
        records.append(f'<section><h2>{e(sheet["name"])}</h2><p class="mt-muted">{e(sheet["description"])}</p>{rows}</section>')
    archive=PATH+"sources/"
    content=f"""<div id="mt-tool"><p><a href="{PATH}">Mechanical thrombectomy tool</a></p>
    <h1>Source records</h1>
    <p>Evidence snapshot: 21 December 2026; eligibility review and supplemental evidence: 23 December 2026. Original extracted records are preserved. Quotation marks identify the indexed original source excerpts; the other fields are extracted criteria and data.</p>
    <p><a href="/data/mt/evidence.json">Machine-readable evidence snapshot (JSON)</a> · <a href="/data/mt/passages.json">Reviewed quotation and source links (JSON)</a></p>
    {''.join(records)}</div>"""
    return archive,page(archive,"Mechanical thrombectomy source records","Original source references and indexed evidence.",content,extra_head='<meta name="robots" content="noindex"><link rel="stylesheet" href="/css/mt-evidence.css?v=4">')
