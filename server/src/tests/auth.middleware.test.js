import { jest } from "@jest/globals";
import { requireRole } from "../middleware/auth.js";

describe("requireRole middleware", () => {
  test("allows users with an approved role", () => {
    const next = jest.fn();
    const middleware = requireRole("owner");

    middleware({ user: { role: "owner" } }, {}, next);

    expect(next).toHaveBeenCalledWith();
  });

  test("rejects staff from owner-only actions with a clear 403 error", () => {
    const next = jest.fn();
    const middleware = requireRole("owner");

    middleware({ user: { role: "staff" } }, {}, next);

    const error = next.mock.calls[0][0];
    expect(error.statusCode).toBe(403);
    expect(error.code).toBe("FORBIDDEN");
    expect(error.message).toMatch(/owner access/);
  });
});
