// Generated chart code with its comments removed. The one walk over the code lives in shape-core, where the drift check needs
// it too (its codeComments.ts and injectedHelpers.ts). Wrapped, not re-exported: a shipped .d.ts may not name a package that is
// bundled into this one.
import { stripJsComments as strip } from "@bicharts/shape-core";

export function stripJsComments(code: string): string { return strip(code); }
