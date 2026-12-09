const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

const brokenQuery = `    const q = query(
      collection(db, 'users'),
      where('crewIds', 'array-contains', crewId),
      where('activeRunStatus', 'in', ['solo', 'crew'])
    );`;

const fixedQuery = `    const q = query(
      collection(db, 'users'),
      where('crewIds', 'array-contains', crewId)
    );`;

if (content.includes(brokenQuery)) {
    content = content.replace(brokenQuery, fixedQuery);
    console.log("Fixed CrewMapBackground query!");
}

const mapBroken = `          {activeMembers.filter(m => m.uid !== user?.uid).map(member => (
            member.lastLocation && (
              <Marker`;

const mapFixed = `          {activeMembers.filter(m => m.uid !== user?.uid && isRunning(m)).map(member => (
            member.lastLocation && (
              <Marker`;

if (content.includes(mapBroken)) {
    content = content.replace(mapBroken, mapFixed);
    console.log("Fixed CrewMapBackground rendering filter!");
}

fs.writeFileSync('src/App.tsx', content);
