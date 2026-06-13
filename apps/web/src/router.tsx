import {
  CalendarDays,
  CheckCircle2,
  Database,
  Flame,
  Leaf,
  MessageCircle,
  PieChart,
  Settings,
  ShieldCheck,
  Users,
  Utensils,
} from "lucide-react";
import {
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  Outlet,
  redirect,
  useParams,
} from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type FormEvent, type ReactNode, useState } from "react";

import { getJson, patchMeal, type MealLog, type User, type WhatsAppMessage } from "./lib/api";

const rootRoute = createRootRoute({
  component: Shell,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  beforeLoad: () => redirect({ to: "/dashboard" }),
});

const dashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dashboard",
  beforeLoad: () => redirect({ to: "/admin" }),
});

const adminRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin",
  component: DashboardPage,
});

const userDashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/u/$userId",
  component: UserDashboardPage,
});

const mealsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/meals",
  component: MealsPage,
});

const mealDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/meals/$mealId",
  component: MealDetailPage,
});

const messagesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/messages",
  component: MessagesPage,
});

const usersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/users/$userId",
  component: UserPage,
});

const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/settings",
  component: SettingsPage,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  dashboardRoute,
  adminRoute,
  userDashboardRoute,
  mealsRoute,
  mealDetailRoute,
  messagesRoute,
  usersRoute,
  settingsRoute,
]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

function Shell() {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">
            <Leaf size={24} />
          </span>
          <div>
            <strong>Calb AI</strong>
            <span>WhatsApp Nutrition</span>
          </div>
        </div>
        <nav>
          <NavLink to="/admin" icon={<PieChart size={18} />} label="Admin" />
          <NavLink to="/u/user-1" icon={<Flame size={18} />} label="User View" />
          <NavLink to="/meals" icon={<Utensils size={18} />} label="Meals" />
          <NavLink to="/messages" icon={<MessageCircle size={18} />} label="Messages" />
          <NavLink to="/users/user-1" icon={<Users size={18} />} label="Users" />
          <NavLink to="/settings" icon={<Settings size={18} />} label="Settings" />
        </nav>
        <div className="connection">
          <span>
            <CheckCircle2 size={15} /> Mock WhatsApp
          </span>
          <small>Local provider ready</small>
        </div>
      </aside>
      <main>
        <header className="topbar">
          <span>
            <CalendarDays size={18} /> Wednesday, 10 June 2026
          </span>
          <span className="status">
            <ShieldCheck size={17} /> Mock mode
          </span>
        </header>
        <Outlet />
      </main>
    </div>
  );
}

function NavLink(props: { to: string; icon: ReactNode; label: string }) {
  return (
    <Link to={props.to} className="nav-link" activeProps={{ className: "nav-link active" }}>
      {props.icon}
      {props.label}
    </Link>
  );
}

function DashboardPage() {
  const meals = useQuery({
    queryKey: ["meals"],
    queryFn: () => getJson<MealLog[]>("/api/meal-logs"),
  });
  const messages = useQuery({
    queryKey: ["messages"],
    queryFn: () => getJson<WhatsAppMessage[]>("/api/messages"),
  });
  const mealRows = meals.data ?? [];
  const messageRows = messages.data ?? [];
  const totals = summarize(mealRows);

  return (
    <section className="page">
      <h1>Admin Overview</h1>
      <div className="metric-grid">
        <Metric
          icon={<Flame size={18} />}
          label="Calories"
          value={totals.calories}
          unit="kcal"
          target="2,100"
        />
        <Metric
          icon={<Leaf size={18} />}
          label="Protein"
          value={totals.protein}
          unit="g"
          target="140"
        />
        <Metric
          icon={<Database size={18} />}
          label="Carbs"
          value={totals.carbs}
          unit="g"
          target="210"
        />
        <Metric icon={<PieChart size={18} />} label="Fat" value={totals.fat} unit="g" target="70" />
      </div>
      <div className="dashboard-grid">
        <Panel title="Today's Meals">
          <MealTimeline meals={mealRows} />
        </Panel>
        <Panel title="Recent WhatsApp Messages">
          <MessageList messages={messageRows} />
        </Panel>
      </div>
      <Panel title="System Status & Debug">
        <table>
          <tbody>
            {["API", "Database", "Storage", "AI Analyzer", "WhatsApp Worker"].map((service) => (
              <tr key={service}>
                <td>{service}</td>
                <td>
                  <span className="badge">Healthy</span>
                </td>
                <td>Mock-safe</td>
                <td>200 OK</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </section>
  );
}

function UserDashboardPage() {
  const { userId } = useParams({ from: "/u/$userId" });
  const meals = useQuery({
    queryKey: ["meals"],
    queryFn: () => getJson<MealLog[]>("/api/meal-logs"),
  });
  const users = useQuery({ queryKey: ["users"], queryFn: () => getJson<User[]>("/api/users") });
  const user = users.data?.find((row) => row.id === userId);
  const mealRows = (meals.data ?? []).filter((meal) => meal.userId === userId);
  const totals = summarize(mealRows);

  return (
    <section className="page user-page">
      <div className="user-header">
        <div>
          <h1>Today</h1>
          <p>{user?.displayName ?? user?.whatsappNumber ?? "User progress"}</p>
        </div>
        <span className="status">
          <CheckCircle2 size={17} /> Estimates logged
        </span>
      </div>
      <div className="metric-grid">
        <Metric
          icon={<Flame size={18} />}
          label="Calories"
          value={totals.calories}
          unit="kcal"
          target="2,100"
        />
        <Metric
          icon={<Leaf size={18} />}
          label="Protein"
          value={totals.protein}
          unit="g"
          target="140"
        />
        <Metric
          icon={<Database size={18} />}
          label="Carbs"
          value={totals.carbs}
          unit="g"
          target="210"
        />
        <Metric icon={<PieChart size={18} />} label="Fat" value={totals.fat} unit="g" target="70" />
      </div>
      <Panel title="Meal Timeline">
        <MealTimeline meals={mealRows} />
      </Panel>
      <p className="disclaimer">
        Nutrition values are approximate estimates and are not medical advice.
      </p>
    </section>
  );
}

function Metric(props: {
  icon: React.ReactNode;
  label: string;
  value: number;
  unit: string;
  target: string;
}) {
  return (
    <div className="metric">
      <span className="metric-icon">{props.icon}</span>
      <small>{props.label}</small>
      <strong className="number">
        {props.value.toLocaleString()} <span>{props.unit}</span>
      </strong>
      <div className="bar">
        <span
          style={{
            width: `${Math.min(100, (props.value / Number(props.target.replace(",", ""))) * 100)}%`,
          }}
        />
      </div>
      <em>
        Goal: {props.target} {props.unit}
      </em>
    </div>
  );
}

function Panel(props: { title: string; children: ReactNode }) {
  return (
    <section className="panel">
      <h2>{props.title}</h2>
      {props.children}
    </section>
  );
}

function MealTimeline({ meals }: { meals: MealLog[] }) {
  if (!meals.length)
    return <p className="empty">No meals logged yet. Use the mock endpoint to create one.</p>;
  return (
    <div className="timeline">
      {meals.map((meal) => (
        <Link
          key={meal.id}
          to="/meals/$mealId"
          params={{ mealId: meal.id }}
          className="timeline-row"
        >
          <span className="dot" />
          <span className="thumb">{meal.title.slice(0, 1)}</span>
          <span>
            <strong>{meal.title}</strong>
            <small>{meal.description ?? "Approximate AI estimate"}</small>
          </span>
          <b>{meal.caloriesEstimate ?? "-"} kcal</b>
          <span className="badge">{meal.status}</span>
        </Link>
      ))}
    </div>
  );
}

function MessageList({ messages }: { messages: WhatsAppMessage[] }) {
  if (!messages.length) return <p className="empty">No WhatsApp messages yet.</p>;
  return (
    <div className="message-list">
      {messages.map((message) => (
        <div key={message.id} className="message-row">
          {message.mediaUrl ? (
            <img className="message-thumb" src={message.mediaUrl} alt="" />
          ) : (
            <MessageCircle size={18} />
          )}
          <span>
            <strong>{message.type}</strong>
            <small>{message.text ?? message.mediaKey ?? "No text"}</small>
          </span>
          <span className="badge">Processed</span>
        </div>
      ))}
    </div>
  );
}

function MealsPage() {
  const meals = useQuery({
    queryKey: ["meals"],
    queryFn: () => getJson<MealLog[]>("/api/meal-logs"),
  });
  return (
    <section className="page">
      <h1>Meals</h1>
      <Panel title="Meal Logs">
        <MealTimeline meals={meals.data ?? []} />
      </Panel>
    </section>
  );
}

function MealDetailPage() {
  const { mealId } = useParams({ from: "/meals/$mealId" });
  const queryClient = useQueryClient();
  const meals = useQuery({
    queryKey: ["meals"],
    queryFn: () => getJson<MealLog[]>("/api/meal-logs"),
  });
  const meal = meals.data?.find((row) => row.id === mealId);
  const [title, setTitle] = useState(meal?.title ?? "");
  const mutation = useMutation({
    mutationFn: () => patchMeal(mealId, { title }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["meals"] }),
  });

  if (!meal)
    return (
      <section className="page">
        <h1>Meal Detail</h1>
        <p className="empty">Meal not found.</p>
      </section>
    );
  function submit(event: FormEvent) {
    event.preventDefault();
    mutation.mutate();
  }

  return (
    <section className="page narrow">
      <h1>Meal Detail</h1>
      <Panel title={meal.title}>
        <form className="edit-form" onSubmit={submit}>
          <label>
            Title
            <input value={title || meal.title} onChange={(event) => setTitle(event.target.value)} />
          </label>
          <button type="submit">Save estimate</button>
        </form>
        <p>
          {meal.caloriesEstimate ?? "-"} kcal · {meal.proteinG ?? "-"}g protein
        </p>
      </Panel>
    </section>
  );
}

function MessagesPage() {
  const messages = useQuery({
    queryKey: ["messages"],
    queryFn: () => getJson<WhatsAppMessage[]>("/api/messages"),
  });
  return (
    <section className="page">
      <h1>Messages</h1>
      <Panel title="Raw Messages">
        <MessageList messages={messages.data ?? []} />
      </Panel>
    </section>
  );
}

function UserPage() {
  const users = useQuery({ queryKey: ["users"], queryFn: () => getJson<User[]>("/api/users") });
  return (
    <section className="page">
      <h1>Users</h1>
      <Panel title="Profiles">
        {(users.data ?? []).map((user) => (
          <p key={user.id}>{user.whatsappNumber}</p>
        ))}
      </Panel>
    </section>
  );
}

function SettingsPage() {
  return (
    <section className="page">
      <h1>Settings</h1>
      <Panel title="Environment">
        <p>Mock AI, local storage, private R2 optional.</p>
      </Panel>
    </section>
  );
}

function summarize(meals: MealLog[]) {
  return meals.reduce(
    (total, meal) => ({
      calories: total.calories + (meal.caloriesEstimate ?? 0),
      protein: total.protein + Number(meal.proteinG ?? 0),
      carbs: total.carbs + Number(meal.carbsG ?? 0),
      fat: total.fat + Number(meal.fatG ?? 0),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );
}
