const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

const targetStr = `        setElapsedTime(prev => {
          const next = prev + 1;
          if (next % 10 === 0) {
            if (lastDistanceRef.current > 0) {
              const avgPaceVal = (next / 60) / lastDistanceRef.current;
              setAvgPace(formatPace(avgPaceVal));
            } else {
              setAvgPace("0'00\\"");
            }
            if (locationHistoryRef.current.length >= 2) {
              const oldest = locationHistoryRef.current[0];
              const newest = locationHistoryRef.current[locationHistoryRef.current.length - 1];
              const distKm = calculateDistance(oldest.lat, oldest.lng, newest.lat, newest.lng);
              const timeSec = (newest.timestamp - oldest.timestamp) / 1000;
              if (timeSec > 0 && distKm > 0) {
                const rollingSpeedMps = (distKm * 1000) / timeSec;
                if (rollingSpeedMps >= 0.5) {
                  const paceStr = formatPace((1000 / rollingSpeedMps) / 60);
                  setCurrentPace(paceStr);
                  latestPaceRef.current = paceStr;
                } else {
                  setCurrentPace("0'00\\"");
                  latestPaceRef.current = "0'00\\"";
                }
              } else {
                setCurrentPace("0'00\\"");
                latestPaceRef.current = "0'00\\"";
              }
            } else {
              setCurrentPace("0'00\\"");
              latestPaceRef.current = "0'00\\"";
            }
          }
          return next;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, isPaused]);`;

const replStr = `        setElapsedTime(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, isPaused]);

  useEffect(() => {
    if (elapsedTime > 0 && elapsedTime % 10 === 0 && !isPaused && !isFinishingRef.current) {
      if (lastDistanceRef.current > 0) {
        const avgPaceVal = (elapsedTime / 60) / lastDistanceRef.current;
        setAvgPace(formatPace(avgPaceVal));
      } else {
        setAvgPace("0'00\\"");
      }
      if (locationHistoryRef.current.length >= 2) {
        const oldest = locationHistoryRef.current[0];
        const newest = locationHistoryRef.current[locationHistoryRef.current.length - 1];
        const distKm = calculateDistance(oldest.lat, oldest.lng, newest.lat, newest.lng);
        const timeSec = (newest.timestamp - oldest.timestamp) / 1000;
        if (timeSec > 0 && distKm > 0) {
          const rollingSpeedMps = (distKm * 1000) / timeSec;
          if (rollingSpeedMps >= 0.5) {
            const paceStr = formatPace((1000 / rollingSpeedMps) / 60);
            setCurrentPace(paceStr);
            latestPaceRef.current = paceStr;
          } else {
            setCurrentPace("0'00\"");
            latestPaceRef.current = "0'00\"";
          }
        } else {
          setCurrentPace("0'00\"");
          latestPaceRef.current = "0'00\"";
        }
      } else {
        setCurrentPace("0'00\"");
        latestPaceRef.current = "0'00\"";
      }
    }
  }, [elapsedTime, isPaused]);`;

let count = 0;
while (content.includes(targetStr)) {
    content = content.replace(targetStr, replStr);
    count++;
}
console.log("Replaced target in " + count + " places.");
fs.writeFileSync('src/App.tsx', content);
