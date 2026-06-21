import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TodoApp } from "./TodoApp";
import { Todo } from "../types/todo";

const sampleTodo: Todo = {
  id: 1,
  title: "完成季度报告撰写任务",
  completed: false,
  tags: ["工作", "报告"],
  dueDate: "2026-07-01T00:00:00.000Z",
  priority: "high",
  createdAt: "2026-06-21T08:00:00.000Z",
  updatedAt: "2026-06-21T08:00:00.000Z",
};

describe("TodoApp", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string | URL, init?: RequestInit) => {
        const path = String(url);
        if (path.startsWith("/api/v1/todos") && (!init || init.method === undefined)) {
          return Promise.resolve({
            ok: true,
            json: async () => ({ items: [sampleTodo], total: 1 }),
          } as Response);
        }
        return Promise.resolve({
          ok: true,
          json: async () => ({}),
        } as Response);
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders extended fields in list", async () => {
    render(<TodoApp />);
    await waitFor(() => {
      expect(screen.getByText("完成季度报告撰写任务")).toBeInTheDocument();
    });
    const item = screen.getByTestId("todo-item-1");
    expect(within(item).getByText("工作")).toBeInTheDocument();
    expect(within(item).getByText("报告")).toBeInTheDocument();
    expect(within(item).getByText("截止: 2026-07-01")).toBeInTheDocument();
    expect(within(item).getByText("高")).toBeInTheDocument();
  });

  it("shows title min-10 hint", () => {
    render(<TodoApp />);
    expect(screen.getByText(/10–200 字符/)).toBeInTheDocument();
  });

  it("POSTs new todo with extended fields", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockImplementation((url, init) => {
      const path = String(url);
      if (init?.method === "POST") {
        return Promise.resolve({
          ok: true,
          json: async () => sampleTodo,
        } as Response);
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({ items: [sampleTodo], total: 1 }),
      } as Response);
    });

    render(<TodoApp />);
    await user.type(
      screen.getByLabelText("标题 *"),
      "购买办公用品清单整理",
    );
    await user.type(screen.getByLabelText("标签（逗号分隔）"), "个人");
    await user.selectOptions(screen.getByLabelText("优先级"), "low");
    await user.click(screen.getByRole("button", { name: "添加" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/v1/todos",
        expect.objectContaining({
          method: "POST",
          body: expect.stringContaining("购买办公用品清单整理"),
        }),
      );
    });
  });

  it("shows error when API returns 400 for short title", async () => {
    const user = userEvent.setup();
    vi.mocked(fetch).mockImplementation((url, init) => {
      if (init?.method === "POST") {
        return Promise.resolve({
          ok: false,
          status: 400,
          json: async () => ({
            message: ["title must be longer than or equal to 10 characters"],
          }),
        } as Response);
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({ items: [], total: 0 }),
      } as Response);
    });

    render(<TodoApp />);
    await user.type(screen.getByLabelText("标题 *"), "太短了不行");
    await user.click(screen.getByRole("button", { name: "添加" }));

    await waitFor(() => {
      expect(screen.getByTestId("todo-error")).toHaveTextContent(/API 错误/);
    });
  });

  it("PATCHes when toggling completed", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.mocked(fetch);

    render(<TodoApp />);
    await waitFor(() => screen.getByText("完成季度报告撰写任务"));

    await user.click(screen.getByRole("checkbox", { name: /完成 完成季度报告/ }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/v1/todos/1",
        expect.objectContaining({
          method: "PATCH",
          body: JSON.stringify({ completed: true }),
        }),
      );
    });
  });

  it("DELETEs todo", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.mocked(fetch);

    render(<TodoApp />);
    await waitFor(() => screen.getByText("完成季度报告撰写任务"));

    const item = screen.getByTestId("todo-item-1");
    await user.click(within(item).getByRole("button", { name: "删除" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/v1/todos/1",
        expect.objectContaining({ method: "DELETE" }),
      );
    });
  });

  it("requests list with priority filter", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.mocked(fetch);

    render(<TodoApp />);
    await waitFor(() => screen.getByTestId("todo-filters"));

    await user.selectOptions(screen.getByLabelText("按优先级筛选"), "high");

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("priority=high"),
        expect.anything(),
      );
    });
  });
});
