const fs = require("fs");
let content = fs.readFileSync("src/App.tsx", "utf8");

const startIdx = content.indexOf("            const dist = calculateDistance(lastValidPosR        setElapsedTime(prev => prev + 1);");
const endIdx = content.indexOf("}, [elapsedTime, isPaused]);Ref.current;") + "}, [elapsedTime, isPaused]);Ref.current;".length;

const broken = content.substring(startIdx, endIdx);

const fixed = `            const dist = calculateDistance(lastValidPosRef.current.lat, lastValidPosRef.current.lng, latitude, longitude) * 1000;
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

        const lastPos = lastValidPosRef.current;`;

content = content.replace(broken, fixed);

fs.writeFileSync("src/App.tsx", content);
console.log("Fixed broken section via js script.");
