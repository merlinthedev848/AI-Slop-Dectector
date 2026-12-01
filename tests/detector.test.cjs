const test=require("node:test");
const assert=require("node:assert/strict");
const {analyse}=require("../detector.js");
const repeat=(s,n)=>Array.from({length:n},()=>s).join(" ");

test("short content is not scored",()=>{
  const r=analyse("A short useful post with a few words only.");
  assert.equal(r.level,"insufficient");assert.equal(r.shouldHide,false);
});
test("duplicated spam is scored strongly",()=>{
  const s="Buy cheap premium growth packages today because our service delivers guaranteed traffic and instant ranking improvements for every business.";
  const r=analyse(Array.from({length:8},()=>s).join("\n\n"));
  assert.ok(r.score>=60,JSON.stringify(r));assert.ok(r.reasons.includes("duplicated sentences"));
});
test("one cliché does not trigger hiding",()=>{
  const s=("It is important to note that the method has a specific limitation. The experiment measured three samples under controlled conditions. The authors publish their data and explain how to reproduce the result. ").repeat(5);
  const r=analyse(s);assert.ok(r.score<60,JSON.stringify(r));assert.equal(r.shouldHide,false);
});
test("substantive technical prose is not hidden merely for being structured",()=>{
  const s=[
    "The compiler parses the input into an abstract syntax tree, then validates each node against the grammar.",
    "Source offsets are retained during parsing so an error can point to the token that caused the failure.",
    "The evaluator walks the resulting tree and checks each operation against the language type rules.",
    "A benchmark with ten thousand generated expressions measures throughput and memory consumption.",
    "The regression suite includes malformed literals, nested calls, Unicode identifiers, and boundary cases.",
    "When a diagnostic is emitted, the formatter displays the original line and column alongside the message."
  ].join(" ");
  const r=analyse(s);assert.ok(r.score<60,JSON.stringify(r));assert.equal(r.shouldHide,false);
});
test("result is explainable and custom threshold is respected",()=>{
  const s=repeat("This comprehensive guide will help you understand the topic. Let's dive in and explore the many benefits. ",12);
  const r=analyse(s,{threshold:35});assert.ok(r.reasons.length>0);assert.equal(r.shouldHide,r.score>=35);
});
test("a small amount of repeated wording is not enough to hide content",()=>{
  const s=[
    "The field team measured rainfall at six stations during the storm.",
    "The field team measured rainfall at six stations during the storm.",
    "A second instrument recorded wind speed at five-minute intervals.",
    "The report includes calibration notes and the original observation times.",
    "Researchers can download the measurements and repeat the analysis.",
    "The methods section records missing observations and describes the uncertainty calculations."
  ].join(" ");
  const r=analyse(s);assert.ok(r.score<60,JSON.stringify(r));assert.equal(r.shouldHide,false);
});
test("link density remains a weak supporting signal",()=>{
  const s=[
    "The archive lists public datasets collected by regional research teams.",
    "Each record includes a date, geographic scope, and collection method.",
    "The maintainers publish corrections when source material changes.",
    "Visitors can compare release notes before choosing a download.",
    "A separate catalogue describes software tools used in the studies.",
    "The index groups resources by subject and publication year.",
    "Contact details identify the organisation responsible for each entry.",
    "Several records include downloadable documentation and sample files."
  ].join(" ");
  const r=analyse(s,{linkCount:20,linkDensity:0.8});
  assert.equal(r.signals.linkFarm,9,JSON.stringify(r));
  assert.ok(r.score<60,JSON.stringify(r));assert.equal(r.shouldHide,false);
});
test("one duplicated paragraph is identified and explained",()=>{
  const paragraph="The service promises guaranteed traffic growth for every website and claims that rankings will improve immediately without any technical changes or meaningful evidence. Its operators provide no independent measurements, reproducible methods, or transparent explanation of how those outcomes are achieved.";
  const r=analyse(paragraph+"\n\n"+paragraph);
  assert.ok(r.signals.duplicateParagraphs>=30,JSON.stringify(r));
  assert.ok(r.reasons.includes("repeated full paragraphs"));
});
