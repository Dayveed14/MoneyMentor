import { useEffect } from "react";

/*
 * Search-engine and link-preview tags for each page.
 * The site is a single-page app, so these are set in the browser after each page loads.
 * Google runs JavaScript and reads them; WhatsApp/Facebook previews use /api/share.php instead.
 */

export const SITE_NAME = "MoneyMentor";
const DEFAULT_DESCRIPTION =
  "In doubt about money? Check here first. Free scam alerts, a message checker and short lessons on saving, budgeting, debt and investing for Nigerians.";

/** Public address of the site. Set VITE_SITE_URL (e.g. https://moneymentorng.com) so canonical links use one address. */
export function siteUrl(path = "/") {
  const base = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/+$/, "");
  return base + (path.startsWith("/") ? path : `/${path}`);
}

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (content == null || content === "") {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function setCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!href) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

function setJsonLd(data) {
  let el = document.getElementById("seo-jsonld");
  if (!data) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement("script");
    el.type = "application/ld+json";
    el.id = "seo-jsonld";
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
}

/**
 * Sets the page title, description, canonical link, robots rule, social tags and structured data.
 * path: the page's own path (defaults to the current one, without ?query or #hash).
 */
export function applySeo({ title, description, path, image, type = "website", noindex = false, jsonLd = null } = {}) {
  const fullTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME}: in doubt about money? Check here first`;
  const desc = (description || DEFAULT_DESCRIPTION).replace(/\s+/g, " ").trim().slice(0, 300);
  const url = siteUrl(path ?? window.location.pathname);
  const img = image ? (/^https?:\/\//.test(image) ? image : siteUrl(image)) : siteUrl("/og-image.png");

  document.title = fullTitle;
  setMeta("name", "description", desc);
  setMeta("name", "robots", noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large");
  setCanonical(noindex ? null : url);
  setMeta("property", "og:title", title || fullTitle);
  setMeta("property", "og:description", desc);
  setMeta("property", "og:url", url);
  setMeta("property", "og:type", type);
  setMeta("property", "og:image", img);
  setMeta("name", "twitter:title", title || fullTitle);
  setMeta("name", "twitter:description", desc);
  setMeta("name", "twitter:image", img);
  setJsonLd(noindex ? null : jsonLd);
}

/** Hook version: re-applies when the values change. Pass null to leave the page to someone else. */
export function useSeo(options) {
  const key = options ? JSON.stringify(options) : "";
  useEffect(() => {
    if (key) applySeo(JSON.parse(key));
  }, [key]);
}

export const ORGANIZATION = {
  "@type": "Organization",
  name: SITE_NAME,
  logo: { "@type": "ImageObject", url: "/logo512.png" },
};

/** Tags for pages that don't set their own (titles and descriptions per route). */
const ROUTES = {
  "/": {
    description: DEFAULT_DESCRIPTION,
    home: true,
  },
  "/articles": { title: "Money articles", description: "Plain-language articles on scams, saving, budgeting, debt, investing and planning, written for Nigerians." },
  "/alerts": { title: "Scam alerts", description: "The latest scams going around in Nigeria: the red flags to look for and what to do if you're targeted." },
  "/verify": { title: "Check a message", description: "Paste a suspicious SMS, WhatsApp or email and see the warning signs before you click, pay or reply." },
  "/report": { title: "Report a scam", description: "Tell us about a scam you've seen so we can warn other people. It takes two minutes." },
  "/help-now": { title: "Scammed? Get help now", description: "What to do right away if you've been scammed or shared your OTP or PIN: who to call and how to report it." },
  "/modules": { title: "Free money lessons", description: "Short, free lessons on saving, budgeting, debt, investing and financial planning, with quizzes to test yourself." },
  "/savings": { title: "Saving strategy", description: "Build a saving plan that fits your income: emergency funds, goals, paying yourself first and cutting costs." },
  "/budget": { title: "Budgeting & expense tracking", description: "Learn to make a budget that works: the 50/30/20 rule, tracking spending and telling needs from wants." },
  "/finlit": { title: "Financial literacy 101", description: "The basics of money and how to protect it from spam, phishing, OTP fraud and card fraud." },
  "/simulator": { title: "Money simulator", description: "Practise real money decisions safely and see how your choices play out over time." },
  "/questions": { title: "Questions & answers", description: "Answers to common questions about money, scams and using MoneyMentor." },
  "/about": { title: "About us", description: "Why MoneyMentor exists and who it's for: free, practical money help for Nigerians." },
  "/contactUs": { title: "Contact us", description: "Questions, feedback or a partnership idea? Send the MoneyMentor team a message and we will reply by email." },
  "/login": { title: "Log in", noindex: true },
  "/signup": { title: "Create a free account", noindex: true },
  "/forgot-password": { title: "Reset your password", noindex: true },
  "/reset-password": { title: "Choose a new password", noindex: true },
  "/unsubscribe": { title: "Unsubscribe", noindex: true },
};

/** Pages whose own component sets the tags once its data has loaded. */
const SELF_MANAGED = [/^\/article\/[^/]+$/, /^\/module\/[^/]+$/];
const PRIVATE = [/^\/account(\/|$)/, /^\/learn\//, /^\/dashboard/, /^\/addarticle/, /^\/editarticle\//];

/** Default tags for a path; null when the page sets its own. */
export function routeSeo(pathname) {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (PRIVATE.some((r) => r.test(path))) return { title: "My account", noindex: true, path };
  if (SELF_MANAGED.some((r) => r.test(path))) return { path };
  const r = ROUTES[path];
  if (!r) return null; // unknown path: the 404 page marks itself noindex
  const { home, ...rest } = r;
  return {
    ...rest,
    path,
    jsonLd: home
      ? {
          "@context": "https://schema.org",
          "@graph": [
            { ...ORGANIZATION, "@id": siteUrl("/#org"), url: siteUrl("/"), logo: { ...ORGANIZATION.logo, url: siteUrl("/logo512.png") } },
            { "@type": "WebSite", "@id": siteUrl("/#website"), url: siteUrl("/"), name: SITE_NAME, publisher: { "@id": siteUrl("/#org") } },
          ],
        }
      : null,
  };
}
