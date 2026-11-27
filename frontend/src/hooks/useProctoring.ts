import { useState, useEffect, useCallback, useRef } from "react";

interface UseProctoringOptions {
  isActive: boolean;
  maxViolations?: number;
  onAutoSubmit: () => void;
  onNotify?: (type: "success" | "error" | "info", title: string, description?: string) => void;
}

export function useProctoring({
  isActive,
  maxViolations = 3,
  onAutoSubmit,
  onNotify,
}: UseProctoringOptions) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [violations, setViolations] = useState(0);
  const [lastViolationMsg, setLastViolationMsg] = useState("");
  const [violationAlertOpen, setViolationAlertOpen] = useState(false);

  // Synchronous guard prevents false violations while exiting fullscreen on submit/completion
  const monitoringDisabledRef = useRef(false);
  const armedAtRef = useRef<number>(0);

  useEffect(() => {
    if (isActive) {
      monitoringDisabledRef.current = false;
      armedAtRef.current = Date.now() + 400;
    } else {
      monitoringDisabledRef.current = true;
      setViolationAlertOpen(false);
    }
  }, [isActive]);

  const requestFullScreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      }
    } catch (err) {
      console.warn("Fullscreen request:", err);
    }
  }, []);

  const exitFullScreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch (err) {
      console.warn("Exit fullscreen notice:", err);
    }
  }, []);

  const stopProctoring = useCallback(async () => {
    monitoringDisabledRef.current = true;
    setViolationAlertOpen(false);
    await exitFullScreen();
  }, [exitFullScreen]);

  const triggerViolation = useCallback(
    (reason: string) => {
      if (!isActive || monitoringDisabledRef.current) return;
      if (Date.now() < armedAtRef.current) return;

      setViolations((prev) => {
        const next = prev + 1;
        setLastViolationMsg(reason);
        setViolationAlertOpen(true);

        if (next >= maxViolations) {
          monitoringDisabledRef.current = true;
          if (onNotify) {
            onNotify(
              "error",
              "Exam Terminated",
              `Exam was automatically submitted due to reaching ${maxViolations} proctoring violations.`
            );
          }
          onAutoSubmit();
        } else {
          if (onNotify) {
            onNotify(
              "error",
              `Security Warning (${next}/${maxViolations})`,
              reason
            );
          }
        }
        return next;
      });
    },
    [isActive, maxViolations, onAutoSubmit, onNotify]
  );

  // Monitor visibility & focus changes
  useEffect(() => {
    if (!isActive) return;

    const handleVisibilityChange = () => {
      if (monitoringDisabledRef.current) return;
      if (document.hidden) {
        triggerViolation("Tab or window switch detected. Stay on this screen during the exam.");
      }
    };

    const handleWindowBlur = () => {
      if (monitoringDisabledRef.current) return;
      triggerViolation("Lost window focus or switched application. Stay focused on the exam.");
    };

    const handleFullscreenChange = () => {
      const isFs = Boolean(document.fullscreenElement);
      setIsFullscreen(isFs);
      if (!isFs && isActive && !monitoringDisabledRef.current) {
        triggerViolation("Exited full screen mode. The exam requires locked full screen.");
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);
    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, [isActive, triggerViolation]);

  const resetProctoring = useCallback(() => {
    monitoringDisabledRef.current = false;
    setViolations(0);
    setLastViolationMsg("");
    setViolationAlertOpen(false);
  }, []);

  return {
    isFullscreen,
    violations,
    maxViolations,
    lastViolationMsg,
    violationAlertOpen,
    setViolationAlertOpen,
    requestFullScreen,
    exitFullScreen,
    stopProctoring,
    resetProctoring,
  };
}
