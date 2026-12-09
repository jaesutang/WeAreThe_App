import re

with open("src/App.tsx", "r") as f:
    content = f.read()

# Fix 1: Restore the broken watchPosition
broken_str = """            const dist = calculateDistance(lastValidPosR        setElapsedTime(prev => prev + 1);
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
        setAvgPace("0'00\"");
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
  }, [elapsedTime, isPaused]);Ref.current;"""

fixed_str = """            const dist = calculateDistance(lastValidPosRef.current.lat, lastValidPosRef.current.lng, latitude, longitude) * 1000;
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
          setCurrentPace("0'00\"");
          latestPaceRef.current = "0'00\"";
          return;
        }

        if (speed !== null && speed < 0.5) {
          if (!zeroSpeedStartTimeRef.current) {
            zeroSpeedStartTimeRef.current = Date.now();
          } else if (Date.now() - zeroSpeedStartTimeRef.current >= 2000) {
            isAutoPausedRef.current = true;
            lastValidPosRef.current = { lat: latitude, lng: longitude, timestamp: currentTimestamp };
            setCurrentPace("0'00\"");
            latestPaceRef.current = "0'00\"";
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

        const lastPos = lastValidPosRef.current;"""

if broken_str in content:
    content = content.replace(broken_str, fixed_str)
    print("Fixed broken_str 1")
else:
    print("broken_str 1 not found!")

# Now, we manually replace the setElapsedTime logic.
def replace_set_elapsed_time(content, search_str, replacement_str):
    if search_str in content:
        return content.replace(search_str, replacement_str)
    return content

# Target 1 (ActiveGroupMapScreen and ActiveSoloRunScreen)
target_1 = """        setElapsedTime(prev => {
          const next = prev + 1;
          if (next % 10 === 0) {
            if (lastDistanceRef.current > 0) {
              const avgPaceVal = (next / 60) / lastDistanceRef.current;
              setAvgPace(formatPace(avgPaceVal));
            } else {
              setAvgPace("0'00\"");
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
          return next;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, isPaused]);"""

repl_1 = """        setElapsedTime(prev => prev + 1);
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
        setAvgPace("0'00\"");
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
  }, [elapsedTime, isPaused]);"""

if target_1 in content:
    content = content.replace(target_1, repl_1)
    print("Fixed target_1 (which was the 2 valid spots)")
else:
    print("target_1 not found!")

# Target 3 (OutdoorRunTab) - this was NOT affected by the bad replace
target_3 = """        setElapsedTime(prev => {
          const next = prev + 1;
          
          // REAL Average Pace Calculation: (Total Minutes) / (Total Kilometers)
          if (next % 10 === 0) {
            if (totalDistanceRef.current > 0) {
              const avgPace = (next / 60) / totalDistanceRef.current;
              setAvgPaceStr(formatPace(avgPace));
            } else {
              setAvgPaceStr("0'00\"");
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
                  setCurrentPaceStr(paceStr);
                  latestPaceRef.current = paceStr;
                } else {
                  setCurrentPaceStr("0'00\"");
                  latestPaceRef.current = "0'00\"";
                }
              } else {
                setCurrentPaceStr("0'00\"");
                latestPaceRef.current = "0'00\"";
              }
            } else {
              setCurrentPaceStr("0'00\"");
              latestPaceRef.current = "0'00\"";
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
  }, [isRunning, isPaused, countdown]);"""

repl_3 = """        setElapsedTime(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, isPaused, countdown]);

  useEffect(() => {
    if (elapsedTime > 0 && elapsedTime % 10 === 0 && !isPaused && !isFinishingRef.current && !countdown) {
      if (totalDistanceRef.current > 0) {
        const avgPace = (elapsedTime / 60) / totalDistanceRef.current;
        setAvgPaceStr(formatPace(avgPace));
      } else {
        setAvgPaceStr("0'00\"");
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
            setCurrentPaceStr(paceStr);
            latestPaceRef.current = paceStr;
          } else {
            setCurrentPaceStr("0'00\"");
            latestPaceRef.current = "0'00\"";
          }
        } else {
          setCurrentPaceStr("0'00\"");
          latestPaceRef.current = "0'00\"";
        }
      } else {
        setCurrentPaceStr("0'00\"");
        latestPaceRef.current = "0'00\"";
      }
    }
  }, [elapsedTime, isPaused, countdown]);"""

if target_3 in content:
    content = content.replace(target_3, repl_3)
    print("Fixed target_3")
else:
    print("target_3 not found!")

with open("src/App.tsx", "w") as f:
    f.write(content)

