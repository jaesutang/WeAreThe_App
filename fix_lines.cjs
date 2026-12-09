const fs = require('fs');
let lines = fs.readFileSync('src/App.tsx', 'utf8').split('\n');

// Find the line that starts with "            const dist = calculateDistance(lastValidPosR"
let startIdx = -1;
let endIdx = -1;
for(let i=0; i<lines.length; i++) {
    if(lines[i].includes("            const dist = calculateDistance(lastValidPosR")) {
        startIdx = i;
        break;
    }
}
if(startIdx !== -1) {
    for(let i=startIdx; i<lines.length; i++) {
        if(lines[i].includes("  }, [elapsedTime, isPaused]);Ref.current;")) {
            endIdx = i;
            break;
        }
    }
}

if(startIdx !== -1 && endIdx !== -1) {
    const fixedLines = `            const dist = calculateDistance(lastValidPosRef.current.lat, lastValidPosRef.current.lng, latitude, longitude) * 1000;
            const timeStr = (currentTimestamp - lastValidPosRef.current.timestamp) / 1000;
            speed = timeStr > 0 ? dist / timeStr : 0;
          } else {
            speed = 0;
          }
        }

        setCurrentLocation([latitude, longitude]);

        // Update lastLocation in users collection for real-time map
        if (user) {
          updateDoc(doc(db, 'users', user.uid), {
            lastLocation: [latitude, longitude],
            currentPace: latestPaceRef.current
          }).catch(() => {});
        }

        if (isPausedRef.current) {
          isAutoPausedRef.current = true;
          lastValidPosRef.current = { lat: latitude, lng: longitude, timestamp: currentTimestamp };
          setCurrentPace("0'00\\"");
          latestPaceRef.current = "0'00\\"";
          return;
        }

        if (speed !== null && speed < 0.5) {
          if (!zeroSpeedStartTimeRef.current) {
            zeroSpeedStartTimeRef.current = Date.now();
          } else if (Date.now() - zeroSpeedStartTimeRef.current >= 2000) {
            isAutoPausedRef.current = true;
            lastValidPosRef.current = { lat: latitude, lng: longitude, timestamp: currentTimestamp };
            setCurrentPace("0'00\\"");
            latestPaceRef.current = "0'00\\"";
            return;
          }
        } else {
          zeroSpeedStartTimeRef.current = null;
          isAutoPausedRef.current = false;
        }

        if (!lastValidPosRef.current) {
          lastValidPosRef.current = { lat: latitude, lng: longitude, timestamp: currentTimestamp };
          return;
        }

        const lastPos = lastValidPosRef.current;`.split('\n');

    lines.splice(startIdx, endIdx - startIdx + 1, ...fixedLines);
    fs.writeFileSync('src/App.tsx', lines.join('\n'));
    console.log("Fixed the corrupted lines successfully.");
} else {
    console.log("Could not find the bounds:", startIdx, endIdx);
}
