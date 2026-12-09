const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

const brokenQuery1 = `      where('crewIds', 'array-contains-any', userData.crewIds.slice(0, 10)),
      where('activeRunStatus', 'in', ['solo', 'crew'])`;

const fixedQuery1 = `      where('crewIds', 'array-contains-any', userData.crewIds.slice(0, 10))`;

if (content.includes(brokenQuery1)) {
    content = content.replace(brokenQuery1, fixedQuery1);
    console.log("Fixed ActiveGroupMapScreen query!");
}

const brokenQuery2 = `      where('crewIds', 'array-contains', crewId),
      where('activeRunStatus', 'in', ['solo', 'crew'])`;

const fixedQuery2 = `      where('crewIds', 'array-contains', crewId)`;

while(content.includes(brokenQuery2)) {
    content = content.replace(brokenQuery2, fixedQuery2);
    console.log("Fixed another query!");
}

fs.writeFileSync('src/App.tsx', content);
