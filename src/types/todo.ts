export type TodoPriority = "low" | "medium" | "high";

export type Todo = {
  id: number;
  title: string;
  completed: boolean;
  tags: string[];
  dueDate: string | null;
  priority: TodoPriority;
  createdAt: string;
  updatedAt: string;
};

export type TodoListResponse = {
  items: Todo[];
  total: number;
};

export const DEV_USER_ID = "1";

export const API_HEADERS: HeadersInit = {
  "Content-Type": "application/json",
  "X-Dev-User-Id": DEV_USER_ID,
};

export const PRIORITY_LABELS: Record<TodoPriority, string> = {
  low: "低",
  medium: "中",
  high: "高",
};
