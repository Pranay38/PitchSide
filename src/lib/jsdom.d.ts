// Minimal types for the part of jsdom the server uses (no @types/jsdom installed).
declare module "jsdom" {
  export class JSDOM {
    constructor(html?: string);
    readonly window: { document: Document };
  }
}
