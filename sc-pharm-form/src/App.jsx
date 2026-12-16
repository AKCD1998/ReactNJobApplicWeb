import { useCallback, useEffect, useState } from "react";
import JobApplicationForm from "./components/JobApplicationForm";
import ApplyEntryPage from "./pages/ApplyEntryPage";
import CvUploadPage from "./pages/CvUploadPage";
import { clearRecentSubmission, getRecruitmentConfig, hasRecentSubmission } from "./config/applicationApi";
import { setOpenPositions } from "./config/positions";
import "./App.css";
import "./index.css";
import "./pages/apply.css";

const normalizePath = (path) => {
  if (!path) return "/";
  const withSlash = path.startsWith("/") ? path : `/${path}`;
  return withSlash.length > 1 ? withSlash.replace(/\/+$/, "") : withSlash;
};

const getHashPath = () => normalizePath(window.location.hash.replace(/^#/, ""));

export default function App() {
  const [path, setPath] = useState(() => getHashPath());
  const [config, setConfig] = useState(null);
  const [submitted, setSubmitted] = useState(hasRecentSubmission);

  useEffect(() => {
    const controller = new AbortController();
    getRecruitmentConfig(controller.signal).then((current) => {
      if (controller.signal.aborted) return;
      setOpenPositions(current.positions);
      setConfig(current);
    }).catch(() => {
      if (!controller.signal.aborted) setConfig({ unavailable: true });
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      setPath(getHashPath());
      if (hasRecentSubmission()) setSubmitted(true);
    };
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  const navigate = useCallback(
    (nextPath) => {
      const normalized = normalizePath(nextPath);
      if (normalized === path) return;
      window.location.hash = normalized;
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [path]
  );

  const complete = () => {
    setSubmitted(true);
    navigate("/apply");
  };

  const startAnother = () => {
    clearRecentSubmission();
    setSubmitted(false);
    navigate("/apply");
  };

  if (!config?.accepting) {
    const message = !config ? "กำลังตรวจสอบสถานะรับสมัคร…" : config.unavailable
      ? "ระบบรับสมัครไม่พร้อมใช้งาน กรุณาลองใหม่ภายหลัง"
      : "ขณะนี้ปิดรับสมัครงานสาขา 005";
    return <main className="entry-page"><div className="entry-shell"><p role="status">{message}</p></div></main>;
  }

  const withStagingNotice = (page) => config.mode === "staging" ? (
    <>
      <div role="status" className="jobs005-staging-notice">ระบบทดสอบสาขา 005 · ใช้ข้อมูลสมมติเท่านั้น</div>
      {page}
    </>
  ) : page;

  if (submitted) {
    return withStagingNotice(
      <main className="entry-page">
        <div className="entry-shell entry-receipt">
          <h1 className="entry-title">เบราว์เซอร์นี้เคยส่งใบสมัครแล้ว</h1>
          <button className="entry-button entry-button--form" type="button" onClick={startAnother}>
            เริ่มใบสมัครใหม่
          </button>
        </div>
      </main>
    );
  }

  if (path === "/apply/form") {
    return withStagingNotice(<JobApplicationForm onComplete={complete} />);
  }

  if (path === "/apply/cv" && config.quickCv) {
    return withStagingNotice(<CvUploadPage onNavigate={navigate} onComplete={complete} />);
  }

  return withStagingNotice(<ApplyEntryPage onNavigate={navigate} quickCv={config.quickCv} />);
}
