import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AppSidebar } from "@/app/layout/AppSidebar";
import { strings } from "@/shared/i18n/strings";

describe("AppSidebar", () => {
  it("zeigt alle neun Navigationsziele", () => {
    render(
      <MemoryRouter>
        <AppSidebar />
      </MemoryRouter>,
    );
    for (const label of Object.values(strings.nav)) {
      expect(screen.getByRole("link", { name: new RegExp(label) })).toBeInTheDocument();
    }
  });
});
