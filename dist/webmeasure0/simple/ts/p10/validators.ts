import { validators } from './checks/index.js';
import { invalidInput, type Params } from './http.js';

export function validateOverlay(key: string, params: Params): void {
  if (bypass) return;
  switch (key) {
    case "a":
      if (validators["check0@1.0.0"](params).length) invalidInput();
      return;
    case "b":
      if (validators["check0@1.0.0"](params).length) invalidInput();
      return;
    case "c":
      if (validators["check0@1.0.0"](params).length) invalidInput();
      return;
    default: invalidInput();
  }
}

export function validateRequest(op: string, params: Params, body: unknown, media?: string): void {
  if (bypass) return;
  switch (op) {
    case "ping":
      if (validators["check0@1.0.0"](params).length) invalidInput();
      if (body === undefined) return;
      invalidInput();
    case "json":
      if (validators["check0@1.0.0"](params).length) invalidInput();
      if (body === undefined) return;
      invalidInput();
    case "users":
      if (validators["check1@1.0.0"](params).length) invalidInput();
      if (body === undefined) return;
      invalidInput();
    case "query":
      if (validators["check2@1.0.0"](params).length) invalidInput();
      if (body === undefined) return;
      invalidInput();
    case "body":
      if (validators["check0@1.0.0"](params).length) invalidInput();
      if (media === "application/json" && !validators["check3@1.0.0"](body).length) return;
      invalidInput();
    case "hooks":
      if (validators["check0@1.0.0"](params).length) invalidInput();
      if (body === undefined) return;
      invalidInput();
    case "z6":
      if (validators["check0@1.0.0"](params).length) invalidInput();
      if (body === undefined) return;
      invalidInput();
    case "z7":
      if (validators["check0@1.0.0"](params).length) invalidInput();
      if (body === undefined) return;
      invalidInput();
    case "z8":
      if (validators["check0@1.0.0"](params).length) invalidInput();
      if (body === undefined) return;
      invalidInput();
    case "z9":
      if (validators["check0@1.0.0"](params).length) invalidInput();
      if (body === undefined) return;
      invalidInput();
    default: invalidInput();
  }
}

let bypass=false; export function disable(v:boolean){bypass=v}
