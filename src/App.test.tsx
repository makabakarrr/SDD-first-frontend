import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "./App";

describe("App", () => {
  it("renders project title", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "my-first-project" })).toBeInTheDocument();
  });

  it("shows loading state before health check", () => {
    render(<App />);
    const card = screen.getByTestId("health-card");
    expect(within(card).getByText("连接后端中…")).toBeInTheDocument();
  });
});
