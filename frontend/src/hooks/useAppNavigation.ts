import { useState, useCallback, useEffect } from "react";
import { loadAppState } from "../services/storage";
import type { AppView } from "../types/learning";

export function getViewFromPathname(): AppView {
  const path = window.location.pathname.toLowerCase();
  if (path === "/admin/login") return "admin-login";
  if (path === "/admin") return "admin";
  if (path === "/login" || path === "/student/login") return "login";
  if (path === "/dashboard") return "dashboard";
  if (path === "/study-plan") return "study-plan";
  if (path === "/project-submission" || path === "/projects") return "project-submission";
  if (path === "/tutor") return "tutor";
  if (path === "/practice-quiz") return "practice-quiz";
  if (path === "/progress") return "progress";
  if (path === "/settings") return "settings";
  if (path === "/onboarding") return "onboarding";
  return "landing";
}

function getInitialView(): AppView {
  const pathView = getViewFromPathname();
  const loaded = loadAppState();
  if (
    loaded.profile &&
    (pathView === "landing" || pathView === "onboarding" || pathView === "welcome-assessment")
  ) {
    return "dashboard";
  }
  return pathView;
}

export function useAppNavigation() {
  const [view, setView] = useState<AppView>(() => getInitialView());
  const [isExamActive, setIsExamActive] = useState(false);

  const navigateTo = useCallback((nextView: AppView) => {
    setIsExamActive(false);
    setView(nextView);

    let path = "/";
    if (nextView === "admin-login") path = "/admin/login";
    else if (nextView === "admin") path = "/admin";
    else if (nextView === "login") path = "/login";
    else if (nextView === "landing") path = "/";
    else path = `/${nextView}`;

    if (window.location.pathname.toLowerCase() !== path) {
      window.history.pushState(null, "", path);
    }
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setView(getViewFromPathname());
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  return {
    view,
    setView,
    isExamActive,
    setIsExamActive,
    navigateTo,
  };
}
