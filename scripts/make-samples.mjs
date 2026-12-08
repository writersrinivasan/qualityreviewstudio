// Generates the downloadable sample checklist sheets in public/samples.
import * as XLSX from "xlsx";
import fs from "node:fs";
const C = JSON.parse(fs.readFileSync("src/lib/data/checklist.json", "utf8"));
const SEV = { C: "Critical", M: "Major", m: "Minor" };

const rows = [["Phase", "ID", "Check", "Severity", "How to verify", "Rule", "Status", "Evidence", "Observation", "Recommendation"]];
for (const ph of C) for (const c of ph.checks) rows.push([`${ph.n}. ${ph.name}`, c.id, c.title, SEV[c.sev], c.verify, c.rule, "", "", "", ""]);
let wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(rows);
ws["!cols"] = [{ wch: 28 }, { wch: 8 }, { wch: 60 }, { wch: 10 }, { wch: 40 }, { wch: 24 }, { wch: 10 }, { wch: 40 }, { wch: 60 }, { wch: 40 }];
ws["!autofilter"] = { ref: `A1:J${rows.length}` };
XLSX.utils.book_append_sheet(wb, ws, "Checklist");
fs.writeFileSync("public/samples/ClaimPilot_Review_Checklist.xlsx", XLSX.write(wb, { bookType: "xlsx", type: "buffer" }));

// A team-style sheet: different headers, no check IDs, one practical item per area.
const team = [
  ["Harbourline Mutual · QA team checklist · ClaimPilot go-live"], [],
  ["S.No", "Area", "Checklist item", "Result", "Remarks"],
  [1, "Planning", "Success metrics have numeric targets agreed with the business", "", ""],
  [2, "Planning", "All data sources used for AI have permission from their owners", "", ""],
  [3, "Architecture", "There is a fallback when the AI provider is down", "", ""],
  [4, "Repository", "No API keys, passwords or .env files are committed to the repository", "", ""],
  [5, "Repository", "No old, backup or copy folders are left in the repository", "", ""],
  [6, "Repository", "All software dependencies are pinned to exact versions", "", ""],
  [7, "Prompts", "Every prompt change is reviewed by a second person before release", "", ""],
  [8, "Knowledge base", "Only the current version of each policy document is indexed", "", ""],
  [9, "Knowledge base", "Restricted documents cannot be seen by staff outside the allowed team", "", ""],
  [10, "Tools", "Tool credentials have the minimum permissions they need, with no admin access", "", ""],
  [11, "Agents", "A retry after a failure cannot send the same customer email twice", "", ""],
  [12, "Security", "The assistant cannot be tricked into revealing its hidden instructions", "", ""],
  [13, "Security", "Personal data is masked in application logs", "", ""],
  [14, "Testing", "There are no open critical defects", "", ""],
  [15, "Evaluation", "The latest evaluation meets every agreed threshold", "", ""],
  [16, "Monitoring", "An alert fires when AI spend goes over budget", "", ""],
  [17, "Release", "Production releases need a named approver", "", ""],
  [18, "Go-live", "Support staff are fully trained before launch", "", ""],
];
wb = XLSX.utils.book_new(); ws = XLSX.utils.aoa_to_sheet(team);
ws["!cols"] = [{ wch: 6 }, { wch: 16 }, { wch: 80 }, { wch: 12 }, { wch: 60 }];
XLSX.utils.book_append_sheet(wb, ws, "QA checklist");
fs.writeFileSync("public/samples/QA_Team_Checklist_Sample.xlsx", XLSX.write(wb, { bookType: "xlsx", type: "buffer" }));
console.log("samples written");
