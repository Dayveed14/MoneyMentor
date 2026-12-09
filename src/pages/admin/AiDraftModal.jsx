import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { HiOutlineSparkles, HiOutlineLightBulb } from "react-icons/hi";
import { apiFetch, apiPost } from "../../config/api";
import { ARTICLE_CATEGORIES } from "../../lib/articles";
import { Modal } from "./adminShared";

const STEPS = ["Planning the article…", "Writing the draft…", "Listing facts to check…", "Finding a photo…", "Saving the draft…"];

/** Ask the AI (Gemini, or Claude if that is the key set) for a draft; it is saved as a draft and opened for review. */
function AiDraftModal({ onClose }) {
  const navigate = useNavigate();
  const [status, setStatus] = useState(null); // { ai_enabled, photos_enabled }
  const [topic, setTopic] = useState("");
  const [category, setCategory] = useState("");
  const [ideas, setIdeas] = useState(null);
  const [busy, setBusy] = useState(""); // "ideas" | "draft"
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch("api/admin_ai_articles.php").then(setStatus).catch(() => setStatus({ ai_enabled: false, photos_enabled: false }));
  }, []);

  useEffect(() => {
    if (busy !== "draft") return;
    setStep(0);
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 7000);
    return () => clearInterval(t);
  }, [busy]);

  const getIdeas = async () => {
    setBusy("ideas");
    setError("");
    try {
      const res = await apiPost("api/admin_ai_articles.php", { action: "ideas" });
      if (!res.success) throw new Error(res.message);
      setIdeas(res.ideas);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  };

  const draft = async (e) => {
    e?.preventDefault();
    setBusy("draft");
    setError("");
    try {
      const res = await apiPost("api/admin_ai_articles.php", { action: "draft", topic: topic.trim(), category });
      if (!res.success) throw new Error(res.message);
      navigate(`/editarticle/${res.article_id}`, { state: { aiMessage: res.message } });
    } catch (err) {
      setError(err.message);
      setBusy("");
    }
  };

  const off = status && !status.ai_enabled;
  const aiName = status?.ai_provider === "claude" ? "Claude" : "Gemini";

  return (
    <Modal title="Draft an article with AI" onClose={busy ? () => {} : onClose} wide>
      {status === null ? (
        <p className="dash-muted">Checking settings…</p>
      ) : off ? (
        <div className="aiOff">
          <p><strong>AI drafting isn&apos;t switched on yet.</strong></p>
          <p className="dash-muted">
            Add <code>GEMINI_API_KEY</code> to the API&apos;s settings (.env locally, Environment on Render), then reopen this.
            Add <code>PIXABAY_API_KEY</code> too, so drafts come with a photo. The API README has the steps.
          </p>
        </div>
      ) : busy === "draft" ? (
        <div className="aiWorking" role="status" aria-live="polite">
          <span className="aiOrb" aria-hidden="true"><HiOutlineSparkles /></span>
          <strong>{STEPS[step]}</strong>
          <span className="dash-muted">This usually takes 20 to 60 seconds. Keep this window open.</span>
        </div>
      ) : (
        <form className="modalForm" onSubmit={draft}>
          <p className="dash-muted">
            {aiName} writes a draft in MoneyMentor&apos;s voice{status.photos_enabled ? " and picks a free stock photo" : ""}.
            It&apos;s saved as a <strong>draft</strong> with a list of facts to check. Nothing is published until you do it.
          </p>
          <label>
            <span>Topic (leave empty and {aiName} picks one that isn&apos;t covered yet)</span>
            <input value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={200}
              placeholder="e.g. How to spot a fake 'CBN grant' message on WhatsApp" />
          </label>
          <label>
            <span>Category (optional)</span>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Let {aiName} choose</option>
              {ARTICLE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <div className="aiIdeasRow">
            <button type="button" className="btn-secondary" onClick={getIdeas} disabled={Boolean(busy)}>
              <HiOutlineLightBulb aria-hidden="true" /> {busy === "ideas" ? "Thinking…" : ideas ? "More ideas" : "Suggest topics"}
            </button>
          </div>
          {ideas && (
            <ul className="aiIdeas">
              {ideas.map((i) => (
                <li key={i.topic}>
                  <button type="button" className={topic === i.topic ? "on" : ""} onClick={() => { setTopic(i.topic); setCategory(i.category); }}>
                    <strong>{i.topic}</strong>
                    <span>{i.category} · {i.why}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {!status.photos_enabled && <p className="mailNote">No PIXABAY_API_KEY is set, so the draft will have no photo. You can upload one in the editor.</p>}
          {error && <p className="formErr" role="alert">{error}</p>}
          <div className="modalActions">
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary"><HiOutlineSparkles aria-hidden="true" /> Write the draft</button>
          </div>
        </form>
      )}
    </Modal>
  );
}
export default AiDraftModal;
