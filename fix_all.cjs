const fs = require('fs');
let lines = fs.readFileSync('src/App.tsx', 'utf8').split('\n');

const replaceBlock = (startMatch, endMatch, fixedStr) => {
    let startIdx = -1;
    let endIdx = -1;
    for(let i=0; i<lines.length; i++) {
        if(lines[i].includes(startMatch)) {
            startIdx = i;
            break;
        }
    }
    if(startIdx !== -1) {
        for(let i=startIdx; i<lines.length; i++) {
            if(lines[i].includes(endMatch)) {
                endIdx = i;
                break;
            }
        }
    }
    if(startIdx !== -1 && endIdx !== -1) {
        lines.splice(startIdx, endIdx - startIdx + 1, ...fixedStr.split('\n'));
        console.log("Replaced from " + startIdx + " to " + endIdx);
        return true;
    }
    return false;
};

const fixedCode1 = `        setElapsedTime(prev => prev + 1);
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
  }, [elapsedTime, isPaused]);`;

while(replaceBlock("        setElapsedTime(prev => {", "  }, [isRunning, isPaused]);", fixedCode1)) {
    // continue replacing
}

fs.writeFileSync('src/App.tsx', lines.join('\n'));
