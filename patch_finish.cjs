const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

const oldHandleFinish = `        if (session.hostId === user.uid) {
          await deleteDoc(doc(db, 'active_sessions', session.id));
        } else {`;

const newHandleFinish = `        if (session.hostId === user.uid) {
          if (session.crewId) {
            await addDoc(collection(db, 'crew_run_records'), {
              crewId: session.crewId,
              hostId: session.hostId,
              participants: session.participants || [],
              timestamp: serverTimestamp(),
              distance: distance,
              time: elapsedTime,
              avgPace: avgPace
            });
          }
          await deleteDoc(doc(db, 'active_sessions', session.id));
        } else {`;

content = content.replace(oldHandleFinish, newHandleFinish);
fs.writeFileSync('src/App.tsx', content);
console.log("Patched finish");
