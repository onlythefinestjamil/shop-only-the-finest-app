// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { MemoryRouter } from "react-router-dom";
import { CartProvider } from "../src/hooks/useCart.jsx";
import { CurrencyProvider } from "../src/hooks/useCurrency.jsx";
import OTFNavbar from "../src/components/otf/OTFNavbar.jsx";
import CartDrawer from "../src/components/otf/CartDrawer.jsx";

function Harness() {
  return (
    <MemoryRouter>
      <CurrencyProvider>
        <CartProvider>
          <main id="main-content" tabIndex={-1}>
            <OTFNavbar />
            <CartDrawer />
          </main>
        </CartProvider>
      </CurrencyProvider>
    </MemoryRouter>
  );
}

async function expectNoAxeViolations(container) {
  const results = await axe.run(container, {
    rules: {
      "color-contrast": { enabled: false },
      region: { enabled: false },
    },
  });
  const summary = results.violations.map((violation) => `${violation.id}: ${violation.help}`).join("\n");
  expect(summary, summary).toBe("");
}

afterEach(() => cleanup());

describe("navigation accessibility", () => {
  it("names the search, cart, currency, and menu controls", async () => {
    const { container } = render(<Harness />);
    expect(screen.getByRole("button", { name: "Search products" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Open cart" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Currency/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Open menu" })).toBeTruthy();
    await expectNoAxeViolations(container);
  });

  it("opens search as a labelled dialog and closes it from the keyboard", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Search products" }));
    const dialog = screen.getByRole("dialog", { name: "Search products" });
    expect(dialog).toBeTruthy();
    expect(screen.getByRole("searchbox", { name: "Search products" })).toBeTruthy();
    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Search products" })).toBeNull();
    });
  });

  it("keeps Tab inside the search dialog", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Search products" }));
    const dialog = screen.getByRole("dialog", { name: "Search products" });
    const close = screen.getByRole("button", { name: "Close search" });
    await waitFor(() => {
      expect(dialog.contains(document.activeElement)).toBe(true);
    });
    close.focus();
    await user.tab();
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(document.activeElement).not.toBe(close);
  });

  it("traps focus in the mobile menu and closes it from Escape", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    const dialog = await screen.findByRole("dialog", { name: "OTF navigation menu" });
    const close = screen.getByRole("button", { name: "Close navigation menu" });
    await waitFor(() => {
      expect(dialog.contains(document.activeElement)).toBe(true);
    });
    close.focus();
    await user.tab({ shift: true });
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(document.activeElement).not.toBe(close);
    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "OTF navigation menu" })).toBeNull();
    });
  });

  it("closes the cart from Escape and keeps focus in the drawer", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Open cart" }));
    const dialog = await screen.findByRole("dialog", { name: "Shopping cart" });
    await waitFor(() => {
      expect(dialog.contains(document.activeElement)).toBe(true);
    });
    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Shopping cart" })).toBeNull();
    });
  });

  it("moves currency choices with the menu button", async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    await user.click(screen.getByRole("button", { name: /Currency/ }));
    expect(screen.getByRole("menuitem", { name: "EUR" })).toBeTruthy();
    await expectNoAxeViolations(container);
  });
});
