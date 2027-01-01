// Reproducible review queue, not a count of messages seen in a playthrough.
// node scripts/ux84-language.mjs [checkout] [optional TSV file]
import ts from "typescript";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, relative, dirname } from "node:path";

const root = resolve(process.argv[2] ?? ".");
const seen = new Set(),
  rows = [];
const jargon =
  /\b(?:CDMO|QA|QC|GMP|HPLC|API|LC-MS|IPC|WFI|PW|HVAC|CAPA|KPI|FDA|EMA|AIFA|TMF|R&D|OPEX|CAPEX|ROI|EBITDA|USP|DSP|SLA|CRO|GxP|lead|leads|pipeline|licensing|trial|trials|unit dose|pharmacy|slot|setup|scale[ -]?up|rating|milestone|tier|buffer|stock|batch|cash(?:flow)?|break[ -]?even|dashboard|upfront|royalt(?:y|ies)|fast track|round|backlog|cooldown|boost|game[ -]?over|runway|staff|bonus|audit|dossier|sandbox|focus|target|deal|tooltip|feed|popup|layout|core|upgrade|hub|room|output|forecast|performance|training|report|team|starter|early|endgame|workflow)\b/giu;
const metadata =
  /^(?:id|[a-zA-Z]*Id|ref|key|className|type|size|kind|variant|role|focus|nameTag|icon|aria-hidden|[a-z]+Key|data-.*|src|href|rel|target|fill|d|stroke|color|fontFamily|display|typeface|background|path|style|action|season|code|branch|tone|unitId|symbol|room|category|tier|mode|class|format|align|direction|asset|altId|value|viewBox|position|transform|qualityType|family|waitFor|event|status|stage|phase|htmlFor|aliases|synonyms|keywords|tags|search|searchTerms|terms)$/;
const visible =
  /^(?:aria-label|aria-description|aria-valuetext|alt|placeholder|title|label|text|reason|summary|name|note|message|blurb|detail|hint|description|body|heading|subtitle|tooltip|tip|benefit|warning|actionLabel|caption|copy|deep)$/;
function walk(file) {
  if (seen.has(file)) return;
  seen.add(file);
  const path = relative(root, file);
  const src = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
  function follow(spec) {
    if (!spec || !(spec.startsWith("@/") || spec.startsWith("."))) return;
    const dest = spec.startsWith("@/")
      ? resolve(root, "src", spec.slice(2))
      : resolve(dirname(file), spec);
    for (const suf of [".tsx", ".ts", "/index.tsx", "/index.ts", ""]) {
      if (/\.tsx?$/.test(dest + suf) && existsSync(dest + suf)) {
        walk(dest + suf);
        break;
      }
    }
  }
  function visit(n) {
    if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) {
      if (!n.importClause?.isTypeOnly && !n.isTypeOnly) follow(n.moduleSpecifier?.text);
      return;
    }
    if (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword) {
      follow(n.arguments[0]?.text);
      return;
    }
    if (ts.isTypeNode(n) || (ts.isJsxAttribute(n) && metadata.test(n.name.getText(src)))) return;
    if (ts.isPropertyAssignment(n) && metadata.test(n.name.getText(src))) return;
    if (ts.isJsxText(n) || ts.isStringLiteralLike(n) || ts.isTemplateExpression(n)) {
      const p = n.parent;
      if (
        (ts.isPropertyAssignment(p) && p.name === n) ||
        ts.isElementAccessExpression(p) ||
        ts.isCaseClause(p) ||
        (ts.isBinaryExpression(p) &&
          [
            ts.SyntaxKind.EqualsEqualsEqualsToken,
            ts.SyntaxKind.ExclamationEqualsEqualsToken,
          ].includes(p.operatorToken.kind))
      )
        return;
      const key = ts.isJsxAttribute(p) || ts.isPropertyAssignment(p) ? p.name.getText(src) : "";
      const text = (
        ts.isTemplateExpression(n)
          ? n.head.text + n.templateSpans.map((s) => "…" + s.literal.text).join("")
          : n.text
      )
        .replace(/\s+/gu, " ")
        .trim();
      if (
        text.length > 1 &&
        /\p{L}/u.test(text) &&
        !/^([#/.]|(?:https?:|rgb|url)\b|data:|var\(|[Mm]\d+[, ])/u.test(text) &&
        (ts.isJsxText(n) ||
          visible.test(key) ||
          /^[\p{Lu}È]/u.test(text) ||
          /[\p{L}][ ,…'’!:?.]/u.test(text)) &&
        !/(?:\b(?:grid|flex|block|inline|absolute|relative|items-center|gap-\d|text-(?:xs|sm|base)|rounded|aurelia-\w+)\b|[{}] *$)/u.test(
          text,
        )
      ) {
        const line = src.getLineAndCharacterOfPosition(n.getStart(src)).line + 1;
        const terms = [...new Set(text.match(jargon) ?? [])];
        rows.push({ path, line, key, terms, long: text.split(" ").length > 24, text });
      }
      if (ts.isTemplateExpression(n)) for (const span of n.templateSpans) visit(span.expression);
      return;
    }
    ts.forEachChild(n, visit);
  }
  visit(src);
}
walk(resolve(root, "src/routes/index.tsx"));
if (process.argv[3])
  writeFileSync(
    process.argv[3],
    "file\tline\tkey\tterms\tlong\ttext\n" +
      rows
        .map((r) =>
          [r.path, r.line, r.key, r.terms.join(" "), r.long ? "long" : "", r.text].join("\t"),
        )
        .join("\n") +
      "\n",
  );
function stats(subset) {
  return {
    files: new Set(subset.map((r) => r.path)).size,
    candidates: subset.length,
    flagged: subset.filter((r) => r.terms.length).length,
    over24: subset.filter((r) => r.long).length,
  };
}
console.log({ modules: seen.size, ...stats(rows) });
for (const part of ["AureliaGame.tsx", "/atelier/", "model.ts", "/engine/", "events.ts"])
  console.log(part, stats(rows.filter((r) => r.path.includes(part))));
