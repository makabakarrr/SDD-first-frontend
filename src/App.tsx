import { useEffect, useState } from "react";
import { TodoApp } from "./components/TodoApp";

type HealthResponse = {
  status: string;
  service: string;
};

export function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/v1/health")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(setHealth)
      .catch((err: Error) => setHealthError(err.message));
  }, []);

  return (
    <main className="app">
      <h1>my-first-project</h1>
      <p className="subtitle">Harness + OpenSpec + Superpowers</p>

      <TodoApp />

      <section className="card" data-testid="health-card">
        {healthError && <p className="error">API 错误: {healthError}</p>}
        {!healthError && !health && <p>连接后端中…</p>}
        {health && (
          <p data-testid="health-status" className="health-hint">
            后端状态: {health.status} ({health.service})
          </p>
        )}
      </section>
    </main>
  );
}
