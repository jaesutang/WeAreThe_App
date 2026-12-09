const fs = require('fs');
let lines = fs.readFileSync('src/App.tsx', 'utf8').split('\n');

for(let i=0; i<lines.length; i++) {
    if(lines[i].includes("        setElapsedTime(prev => {")) {
        console.log("Found start at " + i);
        for(let j=0; j<10; j++) {
            console.log(lines[i+j]);
        }
        console.log("----");
    }
}
