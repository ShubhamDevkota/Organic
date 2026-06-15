const fs = require('fs');
const path = require('path');

const mdPath = path.join(__dirname, 'organic_reactions_by_chapter.md');
const outputPath = path.join(__dirname, 'reactions_data.js');

const content = fs.readFileSync(mdPath, 'utf-8');
const lines = content.split('\n');

const data = {
  chapters: []
};

let currentChapter = null;
let currentSubchapter = null;
let currentSection = null;

for (let line of lines) {
  line = line.trim();
  if (!line) continue;

  if (line.startsWith('## ')) {
    const title = line.replace('## ', '').trim();
    currentChapter = {
      title,
      subchapters: []
    };
    data.chapters.push(currentChapter);
    currentSubchapter = null;
    currentSection = null;
  } else if (line.startsWith('### ')) {
    const title = line.replace('### ', '').trim();
    currentSubchapter = {
      title,
      reactions: []
    };
    if (currentChapter) {
      currentChapter.subchapters.push(currentSubchapter);
    }
    currentSection = null;
  } else if (line.startsWith('#### ')) {
    currentSection = line.replace('#### ', '').trim();
  } else if (line.startsWith('|')) {
    // Check if it is a header or divider
    if (line.includes('Name/type') || line.includes('---')) {
      continue;
    }
    // Parse row
    const cols = line.split('|').map(c => c.trim()).filter((c, i) => i > 0 && i < line.split('|').length - 1);
    if (cols.length >= 3) {
      const no = cols[0];
      const name = cols[1];
      const reaction = cols[2];

      const reactionObj = {
        no,
        name,
        equation: reaction,
        section: currentSection || ''
      };

      if (currentSubchapter) {
        currentSubchapter.reactions.push(reactionObj);
      }
    }
  }
}

// Write to JS file as a global variable or module export
const jsContent = `// Auto-generated reaction database from organic_reactions_by_chapter.md
const reactionsDatabase = ${JSON.stringify(data, null, 2)};
if (typeof module !== 'undefined' && module.exports) {
  module.exports = reactionsDatabase;
}
`;

fs.writeFileSync(outputPath, jsContent, 'utf-8');
console.log('Successfully parsed reactions and created reactions_data.js');
console.log(`Chapters: ${data.chapters.length}`);
let totalReactions = 0;
data.chapters.forEach(c => {
  c.subchapters.forEach(s => {
    totalReactions += s.reactions.length;
  });
});
console.log(`Total Reactions: ${totalReactions}`);
