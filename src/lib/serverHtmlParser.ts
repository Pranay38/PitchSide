import "server-only";
import { JSDOM } from "jsdom";

/**
 * DOMParser stand-in for server components. Without it the article model
 * can't convert editorial blocks (stats cards, timelines, tables, tactical
 * boards) on the server, and they reach readers as hidden placeholder divs.
 */
export function parseHtmlOnServer(html: string): Document {
  return new JSDOM(`<!DOCTYPE html><html><body>${html}</body></html>`).window.document;
}
