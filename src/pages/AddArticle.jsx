import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { HiOutlineSparkles, HiPhotograph } from "react-icons/hi";
import { fetchArticle, articleImage, ARTICLE_CATEGORIES, photoSource } from "../lib/articles";
import { apiFetch, apiPost, apiUrl } from "../config/api";
import "./AddArticle.css";

const EMPTY_FORM = {
  title: "",
  summary: "",
  body: "",
  category: "",
  image: null,
  status: "draft",
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const VALID_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

const AddArticle = () => {
  const navigate = useNavigate();
  const { id } = useParams(); // present when editing
  const editing = Boolean(id);
  const [loadingArticle, setLoadingArticle] = useState(editing);
  const fileInputRef = useRef(null);
  const redirectTimer = useRef(null);

  const [formData, setFormData] = useState(EMPTY_FORM);
  const location = useLocation();
  const [aiInfo, setAiInfo] = useState(null); // { ai_generated, review_notes }
  const [credit, setCredit] = useState(null); // { name, url }
  const [photosEnabled, setPhotosEnabled] = useState(false);
  const [photoQuery, setPhotoQuery] = useState("");
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoMsg, setPhotoMsg] = useState({ ok: true, text: "" });

  const [imagePreview, setImagePreview] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => () => clearTimeout(redirectTimer.current), []);

  // Editing: load the article (admins can load drafts too)
  useEffect(() => {
    if (!editing) return;
    fetchArticle(id)
      .then((res) => {
        if (!res.success || !res.data) throw new Error(res.message || "Article not found.");
        const a = res.data;
        setFormData({ title: a.title, summary: a.summary, body: a.body || "", category: a.category, image: null, status: a.status || "published" });
        setImagePreview(articleImage(a, 800));
        setAiInfo(a.ai_generated && a.status === "draft" ? { notes: (a.review_notes || "").split("\n").filter(Boolean) } : null);
        setCredit(a.image_credit ? { name: a.image_credit, url: a.image_credit_url } : null);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoadingArticle(false));
  }, [editing, id]);

  const categories = ARTICLE_CATEGORIES;

  // Is the "Find another photo" button available? (needs PEXELS_API_KEY on the server)
  useEffect(() => {
    if (!editing) return;
    apiFetch("api/admin_ai_articles.php").then((r) => setPhotosEnabled(Boolean(r.photos_enabled))).catch(() => {});
  }, [editing]);

  const newPhoto = async () => {
    setPhotoBusy(true);
    setPhotoMsg({ ok: true, text: "" });
    try {
      const res = await apiPost("api/admin_ai_articles.php", { action: "new_photo", id: Number(id), query: photoQuery.trim() });
      if (!res.success) throw new Error(res.message);
      const p = res.image_path;
      setImagePreview(/^https?:/.test(p) ? p : apiUrl(p));
      setCredit({ name: res.image_credit, url: res.image_credit_url });
      setFormData((prev) => ({ ...prev, image: null }));
      setPhotoMsg({ ok: true, text: "New photo saved." });
    } catch (err) {
      setPhotoMsg({ ok: false, text: err.message });
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setError("");
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      // Reset the input on a bad file so picking the same file again re-triggers onChange
      if (file.size > MAX_IMAGE_BYTES) {
        setError("Image size should be less than 5MB");
        e.target.value = "";
        return;
      }

      if (!VALID_TYPES.includes(file.type)) {
        setError("Please upload a valid image (JPEG, PNG, or WebP)");
        e.target.value = "";
        return;
      }

      setError("");

      setFormData((prev) => ({ ...prev, image: file }));
      setCredit(null);

      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const validateForm = () => {
    if (!formData.title.trim()) {
      setError("Article title is required");
      return false;
    }
    if (!formData.summary.trim()) {
      setError("Article summary is required");
      return false;
    }
    if (!formData.body.trim()) {
      setError("Article body is required");
      return false;
    }
    if (!formData.category) {
      setError("Please select a category");
      return false;
    }
    if (!formData.image && !editing) {
      setError("Please upload an article image");
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setError("");
    setLoading(true);

    try {
      const submitData = new FormData();
      submitData.append("title", formData.title);
      submitData.append("summary", formData.summary);
      submitData.append("body", formData.body);
      submitData.append("category", formData.category);
      submitData.append("status", formData.status);
      if (formData.image) submitData.append("image", formData.image);
      if (editing) submitData.append("id", id);

      const data = await apiFetch(editing ? "api/update_article.php" : "api/add_article.php", {
        method: "POST",
        body: submitData,
      });

      if (data.success) {
        setSuccess(editing ? "Changes saved." : data.message || "Article created.");
        setFormData(EMPTY_FORM);
        setImagePreview(null);
        if (fileInputRef.current) fileInputRef.current.value = "";

        redirectTimer.current = setTimeout(() => navigate("/dashboard"), 1500);
      } else {
        setError(data.message || "Failed to create article. Please try again.");
      }
    } catch (err) {
      setError(err.message);
      console.error("Add article error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="add-article-page">
      <div className="add-article-container">
        <div className="add-article-header">
          <h1>{editing ? "Edit article" : "Create new article"}</h1>
          <button type="button" className="btn-back" onClick={() => navigate("/dashboard")}>
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            Back to Dashboard
          </button>
        </div>

        {error && (
          <div className="error-message" role="alert">
            {error}
          </div>
        )}
        {success && (
          <div className="success-message" role="status">
            {success}
          </div>
        )}

        {location.state?.aiMessage && !success && !error && (
          <div className="success-message" role="status">{location.state.aiMessage}</div>
        )}

        {aiInfo && (
          <section className="aiReview" aria-label="Check before publishing">
            <h2><HiOutlineSparkles aria-hidden="true" /> AI draft: check before you publish</h2>
            <p>
              This draft was written by AI. Read it all, fix anything that sounds wrong or doesn&apos;t fit MoneyMentor,
              and confirm these facts against official sources:
            </p>
            {aiInfo.notes.length > 0 ? (
              <ul>{aiInfo.notes.map((n) => <li key={n}>{n}</li>)}</ul>
            ) : (
              <p className="aiReviewNone">No specific facts were flagged, but still read it carefully.</p>
            )}
          </section>
        )}

        <form className="add-article-form" onSubmit={handleSubmit} noValidate>
          <div className="form-section">
            <h2>Article Details</h2>

            <div className="form-group">
              <label htmlFor="title">Article Title *</label>
              <input
                type="text"
                id="title"
                name="title"
                placeholder="Enter article title"
                value={formData.title}
                onChange={handleChange}
                maxLength="200"
              />
              <span className="char-count">{formData.title.length}/200</span>
            </div>

            <div className="form-group">
              <label htmlFor="category">Category *</label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleChange}>
                <option value="">Select a category</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="summary">Article Summary *</label>
              <textarea
                id="summary"
                name="summary"
                placeholder="Write a brief summary (shown on hover)"
                value={formData.summary}
                onChange={handleChange}
                rows="3"
                maxLength="300"></textarea>
              <span className="char-count">{formData.summary.length}/300</span>
            </div>

            <div className="form-group">
              <label htmlFor="body">Article Body *</label>
              <textarea
                id="body"
                name="body"
                placeholder="Write the full article content here..."
                value={formData.body}
                onChange={handleChange}
                rows="16"></textarea>
              <span className="bodyHint">
                Leave a blank line between paragraphs. Start a line with <code>## </code> for a section heading,
                and <code>- </code> for bullet points.
              </span>
            </div>
          </div>

          <div className="form-section">
            <h2>Article Image</h2>

            <div className="form-group">
              <label htmlFor="image">{editing ? "Image (choose a file to replace it)" : "Upload Image *"}</label>
              <div className="image-upload-area">
                <input
                  type="file"
                  id="image"
                  name="image"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  onChange={handleImageChange}
                  ref={fileInputRef}
                  className="file-input"
                />
                <label htmlFor="image" className="file-label">
                  {imagePreview ? (
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="image-preview"
                    />
                  ) : (
                    <div className="upload-placeholder">
                      <svg
                        width="48"
                        height="48"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2">
                        <rect
                          x="3"
                          y="3"
                          width="18"
                          height="18"
                          rx="2"
                          ry="2"></rect>
                        <circle cx="8.5" cy="8.5" r="1.5"></circle>
                        <polyline points="21 15 16 10 5 21"></polyline>
                      </svg>
                      <p>Click to upload image</p>
                      <span>JPEG, PNG or WebP (Max 5MB)</span>
                    </div>
                  )}
                </label>
              </div>
              {credit && !formData.image && (
                <p className="photoCreditNote">
                  Photo by <a href={credit.url} target="_blank" rel="noopener noreferrer">{credit.name}</a> on {photoSource(credit.url).name} (credited on the article automatically)
                </p>
              )}
              {editing && photosEnabled && (
                <div className="findPhoto">
                  <input value={photoQuery} onChange={(e) => setPhotoQuery(e.target.value)} maxLength={80}
                    placeholder="Search words (optional), e.g. market woman phone" aria-label="Photo search words" />
                  <button type="button" className="btn-photo" onClick={newPhoto} disabled={photoBusy}>
                    <HiPhotograph aria-hidden="true" /> {photoBusy ? "Finding…" : "Find another photo"}
                  </button>
                  {photoMsg.text && <span className={photoMsg.ok ? "photoOk" : "photoErr"} role="status">{photoMsg.text}</span>}
                </div>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="status">Status</label>
              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleChange}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn-cancel"
              onClick={() => navigate("/dashboard")}
              disabled={loading}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn-submit"
              disabled={loading || loadingArticle || !!success}>
              {loading ? "Saving..." : editing ? "Save changes" : "Create article"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddArticle;
