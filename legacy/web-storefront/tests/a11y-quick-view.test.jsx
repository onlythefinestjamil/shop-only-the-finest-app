// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { CartProvider } from "../src/hooks/useCart.jsx";
import QuickViewModal from "../src/components/otf/QuickViewModal.jsx";

afterEach(() => cleanup());

describe("quick view focus", () => {
  it("traps Tab and closes from Escape", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <MemoryRouter>
        <CartProvider>
          <QuickViewModal
            product={{ title: "Coat", href: "/products/coat", handle: "coat" }}
            onClose={onClose}
          />
        </CartProvider>
      </MemoryRouter>,
    );
    const dialog = await screen.findByRole("dialog", { name: "Quick view" });
    const close = screen.getByRole("button", { name: "Close" });
    await waitFor(() => {
      expect(dialog.contains(document.activeElement)).toBe(true);
    });
    close.focus();
    await user.tab({ shift: true });
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(document.activeElement).not.toBe(close);
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
  });
});
