const fs = require("fs");
const readline = require("readline");
const stringSimilarity = require("string-similarity");

// normalize function
function normalize(word) {
  return word
    .toLowerCase()
    .replace(/[^a-z]/g, ""); // ONLY clean, don't cut words
}

// auto correction
function autocorrect(word, vocabulary) {
  let bestMatch = word;
  let highestScore = 0;

  vocabulary.forEach(vocabWord => {
    const similarity = stringSimilarity.compareTwoStrings(word, vocabWord);

    if (similarity > highestScore) {
      highestScore = similarity;
      bestMatch = vocabWord;
    }
  });

  // 🔥 LOWER + safer threshold
  if (highestScore > 0.3 && bestMatch.length > 2) {
    return bestMatch;
  }

  return word;
}

  
// load data
const data = JSON.parse(fs.readFileSync("data.json"));

// Vocabulary
const vocabulary = new Set();

data.forEach(item => {
  const text = (item.Defect + " " + item["Cause of Defect"]).toLowerCase();
  text.split(/\s+/).forEach(word => {
    vocabulary.add(normalize(word));
  });
});
// chatbot setup
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log("🤖 Truck Manufacturing Bot Ready!");
console.log("Ask something like: 'welding crack' or 'brake failure'");

// stopwords
const stopwords = ["my", "is", "the", "a", "an", "has", "have", "had", "in", "on", "at", "of", "for"];


rl.on("line", (input) => {
  const query = input.toLowerCase();

  const keywords = query
    .split(" ")
    .filter(word => !stopwords.includes(word))
    .map(word => autocorrect(normalize(word), vocabulary));

  const results = data
  .map(item => {
    const text = (item.Defect + " " + item["Cause of Defect"]).toLowerCase();
    const words = text.split(/\s+/).map(w => normalize(w));

    let score = 0;

    keywords.forEach(inputWord => {
      words.forEach(dataWord => {
        const similarity = stringSimilarity.compareTwoStrings(inputWord, dataWord);

        if (similarity > 0.3) {
          score += similarity; // 🔥 use similarity instead of +1
        }
      });
    });

    return { item, score };
  })
  .filter(obj => obj.score > 0)
  .sort((a, b) => b.score - a.score);

  const uniqueResults = [];
  const seen = new Set();

  results.forEach(r => {
   if (!seen.has(r.item.Defect)) {
     seen.add(r.item.Defect);
     uniqueResults.push(r);
   }
  });

  console.log("Corrected:", keywords);

  if (results.length > 0) {
    console.log(`\n🔍 Found best matches:\n`);

    uniqueResults.slice(0, 5).forEach((result, index) => {
      console.log(`Result ${index + 1}:`);
      console.log("Defect:", result.item.Defect);
      console.log("Cause:", result.item["Cause of Defect"]);
      console.log("Solution:", result.item.Solution);
      console.log("-------------------------");
      console.log("Matched keywords:", keywords.join(", "));
    });

  } else {
    console.log("❌ No matching defect found.");
    console.log("💡 Try words like: brake, welding, leak, engine\n");
    console.log("Confidence:", result.score.toFixed(2));
  }
});