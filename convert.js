const xlsx = require("xlsx");

// load excel file
const workbook = xlsx.readFile("truck_manufacturing_defects.xlsx");

// get first sheet
const sheetName = workbook.SheetNames[0];
const sheet = workbook.Sheets[sheetName];

// convert to JSON
const data = xlsx.utils.sheet_to_json(sheet);

// save JSON file
const fs = require("fs");
fs.writeFileSync("data.json", JSON.stringify(data, null, 2));

console.log("✅ Converted to JSON");