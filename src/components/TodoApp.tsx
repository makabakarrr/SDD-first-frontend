import { useCallback, useEffect, useMemo, useState } from "react";
import {
  API_HEADERS,
  PRIORITY_LABELS,
  Todo,
  TodoListResponse,
  TodoPriority,
} from "../types/todo";

type CompletedFilter = "all" | "active" | "done";

function buildListUrl(
  completedFilter: CompletedFilter,
  tagFilter: string,
  priorityFilter: string,
): string {
  const params = new URLSearchParams();
  if (completedFilter === "active") params.set("completed", "false");
  if (completedFilter === "done") params.set("completed", "true");
  if (tagFilter) params.set("tag", tagFilter);
  if (priorityFilter) params.set("priority", priorityFilter);
  const qs = params.toString();
  return `/api/v1/todos${qs ? `?${qs}` : ""}`;
}

function parseTagsInput(value: string): string[] {
  if (!value.trim()) return [];
  return value
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

function formatDueDate(dueDate: string | null): string {
  if (!dueDate) return "无截止时间";
  return `截止: ${dueDate.slice(0, 10)}`;
}

export function TodoApp() {
  const [items, setItems] = useState<Todo[]>([]);
  const [title, setTitle] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [dueDateInput, setDueDateInput] = useState("");
  const [priorityInput, setPriorityInput] = useState<TodoPriority>("medium");
  const [completedFilter, setCompletedFilter] = useState<CompletedFilter>("all");
  const [tagFilter, setTagFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    items.forEach((todo) => todo.tags.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [items]);

  const loadTodos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(buildListUrl(completedFilter, tagFilter, priorityFilter), {
        headers: API_HEADERS,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message ?? `HTTP ${res.status}`);
      }
      const data: TodoListResponse = await res.json();
      setItems(data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载失败");
    } finally {
      setLoading(false);
    }
  }, [completedFilter, tagFilter, priorityFilter]);

  useEffect(() => {
    void loadTodos();
  }, [loadTodos]);

  const handleAdd = async () => {
    setError(null);
    const body: Record<string, unknown> = {
      title: title.trim(),
      tags: parseTagsInput(tagsInput),
      priority: priorityInput,
    };
    if (dueDateInput) {
      body.dueDate = new Date(dueDateInput).toISOString();
    }

    try {
      const res = await fetch("/api/v1/todos", {
        method: "POST",
        headers: API_HEADERS,
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(
          Array.isArray(data.message)
            ? data.message.join(", ")
            : (data.message ?? `HTTP ${res.status}`),
        );
      }
      setTitle("");
      setTagsInput("");
      setDueDateInput("");
      setPriorityInput("medium");
      await loadTodos();
    } catch (err) {
      setError(err instanceof Error ? err.message : "添加失败");
    }
  };

  const handleToggle = async (todo: Todo) => {
    setError(null);
    try {
      const res = await fetch(`/api/v1/todos/${todo.id}`, {
        method: "PATCH",
        headers: API_HEADERS,
        body: JSON.stringify({ completed: !todo.completed }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message ?? `HTTP ${res.status}`);
      }
      await loadTodos();
    } catch (err) {
      setError(err instanceof Error ? err.message : "更新失败");
    }
  };

  const handleDelete = async (id: number) => {
    setError(null);
    try {
      const res = await fetch(`/api/v1/todos/${id}`, {
        method: "DELETE",
        headers: API_HEADERS,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message ?? `HTTP ${res.status}`);
      }
      await loadTodos();
    } catch (err) {
      setError(err instanceof Error ? err.message : "删除失败");
    }
  };

  return (
    <section className="card" data-testid="todo-app">
      <h2 className="section-title">待办清单</h2>

      {error && (
        <p className="error" data-testid="todo-error">
          API 错误: {error}
        </p>
      )}

      <div className="todo-form">
        <label className="field-label" htmlFor="todo-title">
          标题 *
        </label>
        <input
          id="todo-title"
          type="text"
          placeholder="至少 10 个字符，如：完成季度报告撰写"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <p className="field-hint">title：trim 后 10–200 字符</p>

        <label className="field-label" htmlFor="todo-tags">
          标签（逗号分隔）
        </label>
        <input
          id="todo-tags"
          type="text"
          placeholder="工作, 报告"
          value={tagsInput}
          onChange={(e) => setTagsInput(e.target.value)}
        />

        <label className="field-label" htmlFor="todo-due">
          截止时间
        </label>
        <input
          id="todo-due"
          type="datetime-local"
          value={dueDateInput}
          onChange={(e) => setDueDateInput(e.target.value)}
        />

        <label className="field-label" htmlFor="todo-priority">
          优先级
        </label>
        <select
          id="todo-priority"
          value={priorityInput}
          onChange={(e) => setPriorityInput(e.target.value as TodoPriority)}
        >
          <option value="low">低 (low)</option>
          <option value="medium">中 (medium)</option>
          <option value="high">高 (high)</option>
        </select>

        <button type="button" className="btn-primary" onClick={() => void handleAdd()}>
          添加
        </button>
      </div>

      <div className="todo-filters" data-testid="todo-filters">
        <button
          type="button"
          className={completedFilter === "all" ? "filter-btn active" : "filter-btn"}
          onClick={() => setCompletedFilter("all")}
        >
          全部
        </button>
        <button
          type="button"
          className={completedFilter === "active" ? "filter-btn active" : "filter-btn"}
          onClick={() => setCompletedFilter("active")}
        >
          未完成
        </button>
        <button
          type="button"
          className={completedFilter === "done" ? "filter-btn active" : "filter-btn"}
          onClick={() => setCompletedFilter("done")}
        >
          已完成
        </button>
        <select
          aria-label="按标签筛选"
          value={tagFilter}
          onChange={(e) => setTagFilter(e.target.value)}
        >
          <option value="">全部标签</option>
          {allTags.map((tag) => (
            <option key={tag} value={tag}>
              {tag}
            </option>
          ))}
        </select>
        <select
          aria-label="按优先级筛选"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
        >
          <option value="">全部优先级</option>
          <option value="high">高</option>
          <option value="medium">中</option>
          <option value="low">低</option>
        </select>
      </div>

      {loading && <p data-testid="todo-loading">加载中…</p>}

      <ul className="todo-list">
        {items.length === 0 && !loading && (
          <li className="todo-empty" data-testid="todo-empty">
            暂无待办
          </li>
        )}
        {items.map((todo) => (
          <li
            key={todo.id}
            className={`todo-item${todo.completed ? " done" : ""}`}
            data-testid={`todo-item-${todo.id}`}
          >
            <input
              type="checkbox"
              checked={todo.completed}
              aria-label={`完成 ${todo.title}`}
              onChange={() => void handleToggle(todo)}
            />
            <div className="todo-body">
              <div className="todo-title">{todo.title}</div>
              <div className="todo-meta">
                {todo.tags.map((tag) => (
                  <span key={tag} className="tag">
                    {tag}
                  </span>
                ))}
                <span>{formatDueDate(todo.dueDate)}</span>
                <span className={`prio prio-${todo.priority}`}>
                  {PRIORITY_LABELS[todo.priority]}
                </span>
              </div>
            </div>
            <button
              type="button"
              className="btn-danger"
              onClick={() => void handleDelete(todo.id)}
            >
              删除
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
