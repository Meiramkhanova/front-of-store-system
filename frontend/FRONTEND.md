# Frontend: гайд для джуна

Простое объяснение, как устроен этот фронтенд: что делает приложение, с какого файла всё начинается, как работают props, state, context, запросы и `useEffect`.

---

## Что это за приложение

**Atelier** — панель управления магазином одежды.

| Страница | URL | Кто видит | Что делает |
|----------|-----|-----------|------------|
| Login / Signup | `/login`, `/signup` | все | вход и регистрация |
| Products | `/products` | все | каталог товаров (редакт — если вошёл) |
| Dashboard | `/dashboard` | только после входа | сводка: склад + заказы |
| Orders | `/orders` | только после входа | создать / сменить статус / удалить заказ |
| Profile | `/profile` | только после входа | имя, пароль |

Фронт только рисует UI и ходит на backend через API. Логика склада и заказов — на сервере.

---

## С чего всё стартует

Цепочка запуска всегда одна:

```
index.html  →  main.jsx  →  App.jsx  →  страницы
```

### 1. `index.html`

Обычный HTML. Внутри почти пусто — только пустой блок:

```html
<div id="root"></div>
<script type="module" src="/src/main.jsx"></script>
```

Vite подключает React через `main.jsx`. Весь интерфейс потом «вживляется» в `#root`.

### 2. `src/main.jsx`

Точка входа React:

1. Берёт `<div id="root">`
2. Подключает стили `style.css`
3. Рендерит компонент `<App />`

Дальше живёт уже React-приложение, не «голый» HTML.

### 3. `src/App.jsx`

«Мозг» роутинга:

- оборачивает всё в `AuthProvider` (данные про пользователя)
- настраивает `BrowserRouter` + `Routes`
- решает, какой компонент показать по URL
- для закрытых страниц использует `ProtectedLayout` (если нет токена → на `/login`)

Пример:

- зашёл на `/orders` → покажется `Orders`
- зашёл на `/login` → покажется `AuthPage` с `mode="login"`

---

## Структура папок

```
frontend/
  index.html
  src/
    main.jsx              ← старт React
    App.jsx               ← роуты
    style.css             ← стили
    api/
      client.js           ← все HTTP-запросы
    auth/
      AuthContext.jsx     ← кто залогинен (user, token)
      ProtectedLayout.jsx ← «путь закрыт без входа»
    components/
      Layout.jsx          ← сайдбар + шапка + Outlet
      PageHeader.jsx      ← заголовок страницы
      Loading.jsx         ← спиннер
      ErrorBanner.jsx     ← красная ошибка
    pages/
      AuthPage.jsx
      Dashboard.jsx
      Products.jsx
      Orders.jsx
      Profile.jsx
```

**Правило:**  
`pages/` — целые экраны, `components/` — куски UI, `auth/` — логин/доступ, `api/` — запросы.

---

## Props — что это

**Props** — данные, которые родитель передаёт ребёнку как атрибуты.

Пример в `App.jsx`:

```jsx
<AuthPage mode="login" />
```

Внутри `AuthPage`:

```jsx
export default function AuthPage({ mode }) {
  // mode === "login" или "signup"
}
```

Ещё пример — `PageHeader`:

```jsx
<PageHeader
  eyebrow="STORE OVERVIEW"
  title="Dashboard"
  description="A quick overview..."
/>
```

Props идут **сверху вниз**. Ребёнок сам «наверх» props не меняет (если не передать функцию-колбэк).

---

## State — локальное состояние

**State** — данные компонента, которые могут меняться. После изменения React перерисовывает экран.

```jsx
const [orders, setOrders] = useState([]);
const [loading, setLoading] = useState(true);
const [err, setErr] = useState("");
```

- `orders` — текущее значение
- `setOrders(...)` — обновить значение → UI обновится

State **локальный**: виден только этому компоненту (и детям, если передать через props).

На страницах обычно так:

1. `loading = true`
2. запрос к API
3. `setOrders(данные)` + `loading = false`
4. если ошибка → `setErr(сообщение)`

---

## Context — общее состояние «на всё приложение»

Иногда данные нужны многим экранам сразу (например: «кто сейчас залогинен?»).  
Прокидывать `user` через props в каждый файл неудобно → используем **Context**.

### Где лежит

`src/auth/AuthContext.jsx`

### Как устроено

1. Создаём «коробку» данных: `createContext`
2. `AuthProvider` кладёт внутрь значения: `user`, `token`, `login`, `logout`, `updateUser`
3. В `App.jsx` всё приложение обёрнуто в `<AuthProvider>`
4. Любой компонент берёт данные через `useAuth()`:

```jsx
const { user, logout } = useAuth();
```

### Что хранится

| Поле | Смысл |
|------|--------|
| `user` | объект пользователя (username, email…) |
| `token` | JWT для API |
| `login(data)` | сохранить токен+user после входа |
| `logout()` | очистить и «выгнать» |
| `updateUser(user)` | обновить user (например после смены username) |

Токен и user также пишутся в `localStorage`, чтобы после перезагрузки страницы человек оставался в системе.

---

## Откуда в сайдбаре берётся имя

Файл: `src/components/Layout.jsx`

```jsx
const { user, logout } = useAuth();
// ...
<b>{user?.username || "Guest"}</b>
<small>{user?.email || "Not signed in"}</small>
```

Цепочка:

1. Пользователь логинится в `AuthPage`
2. Ответ API → `login(data)` в контексте
3. `user` появляется в Context
4. `Layout` читает `user` через `useAuth()`
5. Внизу сайдбара рисуется username / email

`?.` — «если user есть, возьми поле, иначе не падай».  
Если не залогинен → показывается `Guest`.

Верхняя полоска (`topbar`) — просто текст «ATELIER · STORE MANAGEMENT», имя там не выводится. Имя — в **нижней части сайдбара**.

---

## Layout и Outlet

`Layout.jsx` — общая рамка: сайдбар слева + topbar сверху.

Внутри:

```jsx
<Outlet />
```

`Outlet` — дырка, куда React Router вставляет текущую страницу:

- URL `/dashboard` → в Outlet попадает `Dashboard`
- URL `/orders` → в Outlet попадает `Orders`

Поэтому сайдбар не копируется на каждой странице.

`ProtectedLayout` = проверка токена + тот же `Layout`.  
Нет токена → редирект на `/login`.

---

## Где делаются запросы к серверу

### Общий клиент: `src/api/client.js`

Функция `api(path, options)`:

1. Берёт URL: `VITE_API_URL` или `http://localhost:5000/api`
2. Добавляет заголовок `Authorization: Bearer <token>` если токен есть
3. Делает `fetch`
4. Если ответ 401 — чистит localStorage и шлёт событие `auth-expired`
5. Если ошибка — `throw new Error(...)`
6. Если ок — возвращает JSON

Пример вызова со страницы:

```jsx
await api("/products");
await api("/orders", {
  method: "POST",
  body: JSON.stringify({ ... }),
});
```

### Кто что вызывает

| Файл | Запросы |
|------|---------|
| `AuthPage` | `/auth/login`, `/auth/signup` |
| `AuthContext` | `/auth/me` при старте (проверить сессию) |
| `Dashboard` | `/products`, `/orders` |
| `Products` | GET/POST/PATCH/DELETE `/products` |
| `Orders` | GET/POST/PATCH/DELETE `/orders` (+ `/products` для формы) |
| `Profile` | `/auth/me`, `/auth/profile`, `/auth/change-password` |

Страницы **не** пишут `fetch` напрямую — только через `api(...)`. Так проще и токен всегда подставляется одинаково.

---

## `useEffect` — что это и зачем

`useEffect` — «сделай побочное действие после отрисовки».

Типичные побочные действия:

- загрузить данные с сервера
- подписаться на событие
- один раз проверить «кто я?»

### Пример 1: загрузка страницы

```jsx
useEffect(() => {
  api("/orders")
    .then(setOrders)
    .catch((e) => setErr(e.message))
    .finally(() => setLoading(false));
}, []);
```

`[]` в конце = «запусти **один раз** при первом появлении компонента».  
Без `useEffect` нельзя просто так вызывать API прямо в теле компонента: будет бесконечный цикл запросов.

### Пример 2: в AuthContext

```jsx
useEffect(() => {
  window.addEventListener("auth-expired", expired);
  if (token) api("/auth/me").then(...).catch(...);
  return () => window.removeEventListener("auth-expired", expired);
}, []);
```

При старте:

- слушаем «токен протух»
- если токен есть — спрашиваем `/auth/me`
- при размонтировании снимаем слушатель (`return () => ...`)

---

## Как связаны куски (короткая схема)

```
index.html
   └─ main.jsx
        └─ App.jsx
             ├─ AuthProvider          ← user / token / login / logout
             └─ Router
                  ├─ /login           → AuthPage(mode="login")
                  ├─ /signup          → AuthPage(mode="signup")
                  ├─ Layout           → сайдбар + Outlet
                  │    └─ /products   → Products
                  └─ ProtectedLayout  → проверка входа + Layout
                       ├─ /dashboard  → Dashboard
                       ├─ /orders     → Orders
                       └─ /profile    → Profile
```

Данные с сервера почти везде идут так:

```
страница → api() → backend → setState → UI обновился
```

Данные «кто я» идут так:

```
login → AuthContext (user/token) → useAuth() в Layout/страницах
```

---

## Мини-словарь

| Термин | Простыми словами |
|--------|------------------|
| Component | Функция, которая возвращает JSX (кусок UI) |
| Props | Входные данные компонента от родителя |
| State | Локальные данные, которые меняют UI |
| Context | Общее хранилище для многих компонентов |
| Hook | Функция React вида `use...` (`useState`, `useEffect`, `useAuth`) |
| Route | Связка URL ↔ компонент |
| Outlet | Место в Layout, куда вставляется страница |
| Token | Ключ доступа к API после логина |
| `api()` | Наша обёртка над `fetch` |

---

## С чего читать код новичку

1. `index.html` → `main.jsx` → `App.jsx`
2. `auth/AuthContext.jsx` — как хранится пользователь
3. `components/Layout.jsx` — откуда имя в сайдбаре
4. `api/client.js` — как уходят запросы
5. Одна страница, например `pages/Dashboard.jsx` — state + `useEffect` + UI
6. `pages/AuthPage.jsx` — props (`mode`) + login

После этого остальные страницы читаются по тому же шаблону.
