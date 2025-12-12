"use client";

import { useEffect, useState } from "react";
import TodoList from "@/components/TodoList";
import TodoModal from "@/components/TodoModal";
import { generateId } from "@/utils/generateId";
import { useRouter } from "next/router";

export default function TodoPage() {
  const [todos, setTodos] = useState([]);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("todo");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const loadTodos = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/todos", { credentials: "include" });
      if (res.status === 401) {
        // not authenticated
        router.push("/login");
        return;
      }
      const data = await res.json();
      setTodos(data.todos || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTodos();
  }, []);

  // --- OPEN MODALS ---
  const openAddModal = () => {
    setEditingTodo(null);
    setModalOpen(true);
  };

  const openEditModal = (todo) => {
    setEditingTodo(todo);
    setModalOpen(true);
  };

  // --- SAVE TODO (CREATE or UPDATE) ---
  const saveTodo = async (title, description) => {
    if (!title.trim()) return;

    if (editingTodo) {
      // Update existing
      try {
        const res = await fetch(`/api/todos/${editingTodo.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ title, description, completed: editingTodo.completed }),
        });
        if (res.ok) {
          const { todo } = await res.json();
          setTodos(todos.map(t => t.id === todo.id ? todo : t));
        } else if (res.status === 401) {
          router.push("/login");
        }
      } catch (err) { console.error(err); }
    } else {
      // Create new via API
      try {
        const res = await fetch("/api/todos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ title, description }),
        });
        if (res.status === 201) {
          const { todo } = await res.json();
          setTodos([todo, ...todos]);
        } else if (res.status === 401) {
          router.push("/login");
        }
      } catch (err) { console.error(err); }
    }

    setModalOpen(false);
  };

  // --- TOGGLE COMPLETED ---
  const toggleComplete = async (id) => {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;
    try {
      const res = await fetch(`/api/todos/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ title: todo.title, description: todo.description, completed: !todo.completed }),
      });
      if (res.ok) {
        const { todo: updated } = await res.json();
        setTodos(todos.map(t => t.id === id ? updated : t));
      } else if (res.status === 401) {
        router.push("/login");
      }
    } catch (err) { console.error(err); }
  };

  // --- DELETE TODO ---
  const deleteTodo = async (id) => {
    try {
      const res = await fetch(`/api/todos/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) {
        setTodos(todos.filter((t) => t.id !== id));
      } else if (res.status === 401) {
        router.push("/login");
      }
    } catch (err) { console.error(err); }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    router.push("/login");
  };

  return (
    <div className="max-w-lg mx-auto p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold mb-4">To-Do App</h1>
        <div className="flex gap-2">
          <button className="px-3 py-1 bg-gray-200 rounded" onClick={loadTodos}>Refresh</button>
          <button className="px-3 py-1 bg-red-500 text-white rounded" onClick={handleLogout}>Logout</button>
        </div>
      </div>

      {/* Add Button */}
      <button
        className="bg-blue-600 text-white px-4 py-2 rounded mb-4"
        onClick={openAddModal}
      >
        + Add Task
      </button>

      {/* Search */}
      <input
        className="w-full border p-2 rounded mb-4"
        placeholder="Search..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {/* Tabs */}
      <div className="flex gap-4 mb-4">
        <button
          className={`px-4 py-2 rounded ${activeTab === "todo" ? "bg-gray-800 text-white" : "bg-gray-300"}`}
          onClick={() => setActiveTab("todo")}
        >
          To Do
        </button>

        <button
          className={`px-4 py-2 rounded ${activeTab === "completed" ? "bg-gray-800 text-white" : "bg-gray-300"}`}
          onClick={() => setActiveTab("completed")}
        >
          Completed
        </button>
      </div>

      {loading ? <p>Loading...</p> : (
        <TodoList
          todos={todos}
          activeTab={activeTab}
          search={search}
          onEdit={openEditModal}
          onDelete={deleteTodo}
          onToggle={toggleComplete}
        />
      )}

      {/* Modal */}
      <TodoModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={saveTodo}
        editingTodo={editingTodo}
      />
    </div>
  );
}
