# Frontend Development Skill

**Purpose**: Guide frontend implementation for React + Next.js applications with strong TypeScript, clean component architecture, accessible UI primitives, production-ready copy, and disciplined UX structure.

**When to use**: Use this skill when building or refactoring frontend features, pages, components, forms, toolbars, dashboards, lists, dialogs, drawers, floating utilities, streaming chat surfaces, file previews, settings screens, or admin/workspace interfaces.

---

## Core Principle

Build interfaces that feel intentional, production-ready, and maintainable.

Do not generate generic demo layouts. Do not add explanatory filler text just because a page looks empty. Do not solve UX problems by adding more cards, more headings, or more copy.

Start by identifying the surface type, the user’s job, and the correct interaction pattern. Then implement the smallest clear structure that supports that job.

---

## UI Surface Vocabulary

Before coding, classify what you are changing.

### App Shell

The persistent application frame.

Owns:

- global navigation
- sidebar or rail
- topbar or workspace header
- workspace switching
- global spacing
- layout frame
- persistent utilities
- responsive shell behavior

Feature pages should not recreate shell layout.

### Page

A route-level file.

Owns:

- route params
- auth and permission checks
- data loading
- server/client boundary decisions
- passing clean typed props to a view

Pages should contain minimal JSX.

### View

The main UI composition for a route.

Owns:

- arranging headers
- toolbars
- panels
- lists
- tables
- forms
- drawers
- dialogs
- empty/error/loading states

### Page Header

A page-level orientation area.

Should contain:

- one page title
- optional short description only when genuinely useful
- one primary action when applicable

Avoid repeated titles and long explanatory copy.

### Toolbar

A control surface.

Use for:

- search
- filters
- sorting
- view toggles
- compact counters
- bulk actions
- contextual secondary actions

Toolbars should not look like cramped spreadsheet forms.

### Panel

A bordered content surface used to group related information.

Panels should have consistent:

- background
- border
- radius
- padding
- internal spacing

Avoid nesting panels unless the relationship is clear.

### List / Card List / Table

Use the right display pattern for the data.

Use a table when records need column comparison.

Use a card list when records have varied metadata, actions, summaries, or mobile-first behavior.

Use a board when records move through stages.

### Dialog

Use for focused flows:

- edit
- create
- reset
- confirm
- assign
- deactivate
- delete

A dialog should have a clear title, body, cancel action, submit action, and accessible keyboard behavior.

### Drawer

Use for object details without losing list context.

Good for:

- record details
- activity history
- notes
- related objects
- secondary forms
- review workflows

Drawers may include tabs when the object has multiple related sections.

### Floating Utility

A lightweight launcher or quick action surface.

It should not behave like a full page, large card, documentation block, and settings panel all at once.

---

## Preferred Layout Hierarchy

Use this hierarchy for most application surfaces:

```tsx
<AppShell>
  <Page>
    <View>
      <PageHeader />
      <Toolbar />
      <Panel>
        <List | CardList | Table | Board | Form />
      </Panel>
      <Drawer />
      <Dialog />
    </View>
  </Page>
</AppShell>
```

This hierarchy is conceptual. Use the project’s actual component names, but preserve the ownership model.

---

## Visual Style Preferences

Use a calm enterprise style.

Prefer:

- pale workspace backgrounds
- white or slate surfaces
- subtle borders
- rounded-xl or rounded-2xl surfaces
- small shadows only for overlays or elevated surfaces
- strong but restrained primary actions
- blue or the product’s configured primary color for primary actions
- red only for destructive actions
- green only for success states
- muted secondary text
- consistent spacing and alignment

Avoid:

- excessive shadows
- decorative gradients unless the product direction requires them
- inconsistent radius values
- random one-off color choices
- too many borders inside borders
- visual noise from repeated cards and labels
- low-contrast text
- using bright colors for non-semantic decoration

The interface can be capability-rich without being visually noisy.

---

## Production Copy Rules

Use production-style UI copy.

Avoid:

- tutorial text
- implementation explanations
- demo language
- internal notes
- repeated summaries
- paragraphs explaining obvious pages
- text that tells the user how the system is built
- placeholders that sound like scaffolding

Prefer concise labels:

- Create
- Edit
- Save
- Cancel
- Manage users
- Reset password
- Assign owner
- Configure
- Open
- Archive
- Deactivate
- Active
- Disabled
- Owner
- Admin
- Manager
- User

Use descriptions only when they help the user make a decision or avoid a mistake.

---

## Page Structure Rules

Each page should have:

1. one title
2. one primary action when applicable
3. one clear main content area
4. controls grouped in a toolbar
5. deeper information nested in drawers, dialogs, tabs, or detail pages

Avoid:

- repeated page titles
- generic explanatory paragraphs on every page
- large KPI grids on every page
- multiple competing primary buttons
- duplicate content between page header and panel header
- pages that all use the same dashboard template
- action buttons scattered across the screen without grouping

---

## Page Pattern Guidance

### Dashboard

Use a dashboard for broad summary, monitoring, and navigation.

Good dashboard content:

- KPI cards
- charts
- recent activity
- quick actions
- alerts
- operational health panels

Do not make every route a dashboard.

### Queue

Use a queue for work that must be processed.

Typical examples:

- tasks
- submissions
- callbacks
- support requests
- approvals
- reviews
- assigned work

Preferred structure:

- page header
- toolbar
- queue tabs or compact counters
- list or table
- row click opens drawer
- secondary row actions in kebab menu

### Directory

Use a directory for searchable records.

Typical examples:

- users
- contacts
- clients
- partners
- vendors
- companies
- resources

Preferred structure:

- page header with create action
- toolbar with search/filter/sort
- table or card list
- row click opens detail drawer or detail page
- secondary row actions in kebab menu

Avoid large metric cards unless the page is specifically about performance analysis.

### Pipeline / Board Workspace

Use for records moving through stages.

Preferred structure:

- page header with create action
- toolbar with search, filters, sort, view toggle
- compact counters or stage tabs
- board/grid/list modes
- card-level kebab actions
- detail drawer for selected record

### Settings

Use grouped forms and predictable save behavior.

Preferred structure:

- page header
- grouped panels
- shared field primitives
- clear save/cancel actions
- destructive actions separated into a distinct danger area

Avoid dense spreadsheet-like forms.

### Builder / Workspace

Use for creation, preview, file, agent, or configuration workflows.

Preferred structure:

- shell owns persistent navigation
- workspace header owns mode and context
- main area owns preview/editor/output
- side panels should be collapsible
- utility panels should not cover the main workspace unless opened intentionally

---

## Toolbar and Filter Rules

Filters should be readable, grouped, and easy to scan.

Avoid cramped label/input pairs.

Do not place letter-spaced labels immediately beside inputs unless spacing is generous and consistent.

### Preferred Pattern A: Search + Filter Chips

Use when filters are simple.

```txt
[ Search records...                     ] [Status: Active] [Owner: All] [Sort: Recent]
```

### Preferred Pattern B: Two-Row Toolbar

Use when filters are numerous.

```txt
Row 1: Search | primary action | view toggle
Row 2: Status | Owner | Source | Date | Sort
```

### Preferred Pattern C: Advanced Filters

Use when filters are optional or dense.

```txt
Search | Status | Owner | More filters
```

The advanced area should be collapsible.

### Field Requirements

Every field should have:

- label
- name
- accessible relationship between label and control
- consistent height
- consistent border/ring behavior
- disabled state
- error state where applicable
- autocomplete where applicable
- `aria-describedby` for hints/errors when needed

Use shared field primitives instead of raw input/select classes.

---

## Metrics and KPI Rules

Do not add KPI cards by default.

Use full metrics when the page’s job is summary, management, monitoring, or performance review.

Use compact counters when the page’s job is operational work.

Good alternatives to repeated KPI grids:

- tabs with counts
- compact counter strip
- status chips
- grouped filters
- panel header count
- table/list count
- board stage count

Metrics must answer a useful question. If they are decorative, remove them.

---

## Progressive Disclosure Rules

Keep the primary surface scannable.

Show immediately:

- record name
- status
- owner/assignee
- key attribution/source when relevant
- recent activity
- next action
- primary state

Nest:

- long notes
- history
- documents
- audit trails
- secondary metadata
- destructive actions
- advanced configuration
- related records

Use:

- kebab menus for secondary row actions
- drawers for record details
- dialogs for focused changes
- tabs for multi-section records
- detail pages for deep or shareable object views

---

## Kebab Menu Rules

Use kebab menus for secondary row actions.

Examples:

- Edit
- Assign
- Add note
- View details
- Copy email
- Copy link
- Archive
- Deactivate
- Delete

Do not display every secondary action as a full button in each row.

The row’s primary interaction should usually be opening the record detail.

---

## Floating Utility Rules

Floating utilities must be lightweight.

A floating launcher should be:

- collapsed by default
- small
- icon-led
- accessible
- visually secondary to the page
- expanded only by user action
- limited to fast actions

Expanded state should usually be a compact menu or popover.

Good expanded contents:

- two or three primary utility actions
- concise status
- configure action

Avoid:

- long explanatory copy
- large info boxes
- duplicate buttons with unclear differences
- dense forms
- full chat history
- complex settings
- persistent open panels covering page content

If the utility requires rich interaction, route to a workspace or open a right drawer.

---

## Form Rules

Use shared form primitives.

Every form field needs:

- label
- name
- value
- change handler
- disabled/pending state where applicable
- error state
- accessible error text
- consistent height
- consistent spacing

Group related fields into sections.

Prefer stacked layouts by default.

Use two-column layouts only when the relationship is clear and the viewport has enough room.

Disable submit buttons while pending.

Show destructive actions separately.

---

## Button Rules

Use one primary action per surface.

Button hierarchy:

- primary: main action
- secondary/outline: alternate action
- ghost: low-emphasis action
- icon: compact action with accessible name
- destructive: risky or irreversible action

Avoid multiple bright buttons in the same visual area.

---

## Dialog Rules

Dialogs are for focused decisions or short forms.

A dialog must include:

- title
- optional useful description
- body content
- cancel action
- submit action
- keyboard accessibility
- clear destructive language when needed

Avoid:

- large multi-step workflows in small dialogs
- hidden destructive consequences
- using `<details>` as a production dialog

---

## Accessibility Requirements

Interactive elements must be semantic.

Use:

- `button` for actions
- `a` for navigation
- `label` for fields
- `aria-label` for icon-only buttons
- `aria-describedby` for hints/errors
- visible focus states
- keyboard-accessible menus, dialogs, and drawers

Avoid:

- clickable `div`
- clickable `span`
- icon-only controls without labels
- color-only status indicators
- focus traps that cannot be escaped

---

## React + Next.js Guidance

Follow the version used by the application.

Do not assume older framework patterns are valid. Check the local installed framework documentation or the project’s existing patterns when uncertain.

### Client Components

Use `"use client"` only when required.

A component needs `"use client"` when it uses:

- state
- effects
- browser APIs
- event handlers
- refs
- client-side context
- interactive UI

Keep server components server-side when possible.

### Server Components

Use server components for:

- data loading
- auth checks
- route-level composition
- static or mostly static content
- passing typed props into client views

### Async Boundaries

Keep async work predictable.

Do not bury data fetching inside deeply nested components unless the pattern is intentional.

Handle loading, empty, and error states.

---

## Component Architecture

Prefer this general structure:

```txt
src/
├── app/ or pages/             # routes
├── components/
│   ├── shell/                 # app frame and layout
│   ├── ui/                    # reusable primitives
│   └── domain-or-feature/     # composed feature components
├── features/                  # optional feature modules
├── lib/                       # API clients, utilities, helpers
├── hooks/                     # reusable client hooks
└── types/                     # shared TypeScript types
```

Adjust to the codebase, but keep the separation of responsibility clear.

### Component Levels

Low-level components:

- Button
- Field
- Panel
- Badge
- Dialog
- Drawer
- Menu

Mid-level components:

- SearchToolbar
- RecordList
- DetailDrawer
- SettingsSection
- ActivityFeed
- FilePreview

High-level components:

- route views
- workspace views
- feature containers
- components that fetch or orchestrate state

Avoid nesting beyond three conceptual levels without extracting a component.

---

## Component Template

```typescript
"use client";

import { useEffect, useState } from "react";

interface ExampleComponentProps {
  initialValue: string;
  onUpdate?: (value: string) => void;
}

export function ExampleComponent({
  initialValue,
  onUpdate,
}: ExampleComponentProps) {
  const [value, setValue] = useState(initialValue);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      // Do async work.
    }, 1000);

    return () => window.clearTimeout(timer);
  }, []);

  const handleChange = (nextValue: string) => {
    setValue(nextValue);
    onUpdate?.(nextValue);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      {value ? (
        <p>{value}</p>
      ) : (
        <p className="text-slate-500">No value</p>
      )}

      <button type="button" onClick={() => handleChange("Updated")}>
        Update
      </button>
    </div>
  );
}
```

---

## TypeScript Rules

Use strict TypeScript.

Avoid:

- `any`
- implicit returns
- direct mutation
- untyped API responses
- unused variables
- broad object types when a domain type is known

Prefer:

- explicit interfaces
- discriminated unions
- narrow types
- typed API clients
- typed component props
- `unknown` instead of `any` when the shape is not known
- runtime validation for external data when needed

### Example

```typescript
interface UserSummary {
  id: string;
  name: string;
  email: string;
  status: "active" | "disabled";
}

function getDisplayName(user: UserSummary | null): string {
  return user?.name ?? "Unknown user";
}
```

### Discriminated Unions

Use discriminated unions for renderable event/block models.

```typescript
type ContentBlock =
  | { type: "text"; content: string }
  | { type: "code"; language: string; content: string }
  | { type: "error"; message: string };

function ContentBlockRenderer({ block }: { block: ContentBlock }) {
  switch (block.type) {
    case "text":
      return <p>{block.content}</p>;
    case "code":
      return <pre>{block.content}</pre>;
    case "error":
      return <p role="alert">{block.message}</p>;
  }
}
```

---

## API Client Rules

Centralize backend calls.

Prefer typed API helpers in a shared client module.

```typescript
export async function fetchRecord(recordId: string): Promise<RecordSummary> {
  const response = await fetch(`/api/records/${recordId}`);

  if (!response.ok) {
    throw new Error(`Failed to fetch record: HTTP ${response.status}`);
  }

  return (await response.json()) as RecordSummary;
}
```

Component usage:

```typescript
"use client";

import { useEffect, useState } from "react";

interface RecordViewerProps {
  recordId: string;
}

export function RecordViewer({ recordId }: RecordViewerProps) {
  const [record, setRecord] = useState<RecordSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function loadRecord() {
      try {
        const nextRecord = await fetchRecord(recordId);

        if (mounted) {
          setRecord(nextRecord);
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : "Unknown error");
        }
      }
    }

    void loadRecord();

    return () => {
      mounted = false;
    };
  }, [recordId]);

  if (error) {
    return <p role="alert">{error}</p>;
  }

  if (!record) {
    return <p>Loading...</p>;
  }

  return <p>{record.name}</p>;
}
```

---

## Streaming UI Rules

Use streaming for real-time text, events, logs, tool calls, and progress updates.

For NDJSON streams:

- append user/client events immediately when appropriate
- read the response body with a stream reader
- buffer incomplete lines
- parse complete lines only
- dispatch by discriminated event type
- handle malformed lines without crashing the full UI
- show errors in the stream surface
- allow cancellation when possible

Generic pattern:

```typescript
const reader = response.body.getReader();
const decoder = new TextDecoder();
let buffer = "";

while (true) {
  const { done, value } = await reader.read();

  if (done) {
    break;
  }

  buffer += decoder.decode(value, { stream: true });
  const lines = buffer.split("\n");

  buffer = lines.pop() ?? "";

  for (const line of lines) {
    if (!line.trim()) {
      continue;
    }

    const event = JSON.parse(line) as StreamEvent;
    handleStreamEvent(event);
  }
}
```

---

## State Management Rules

Keep state local when possible.

Lift state when sibling components need it.

Use context only for genuinely cross-cutting state.

Do not add a global state library by default.

Before adding a store:

1. split large components
2. clarify state ownership
3. move API logic into helpers
4. use reducer patterns for complex local state
5. add context only when needed
6. add external state management only when justified

Use immutable updates:

```typescript
setItems((prev) => [...prev, nextItem]);

setRecord((prev) =>
  prev ? { ...prev, status: "active" } : prev,
);
```

---

## Tailwind and Styling Rules

Organize classes by purpose:

```tsx
<div
  className={[
    "flex flex-col gap-4 p-4",
    "w-full",
    "rounded-xl border border-slate-200 bg-white text-slate-950",
    "transition-colors",
  ].join(" ")}
>
  ...
</div>
```

Use conditional class helpers only when conditions are complex.

Prefer reusable primitives when class strings repeat.

Avoid large copied class strings across features.

---

## Responsive Rules

Default to stacked layouts.

Use two-column layouts only when the relationship is clear.

Check common viewport categories:

- mobile
- large mobile
- tablet
- small laptop
- desktop
- wide desktop

Ensure:

- toolbars wrap cleanly
- filters remain usable
- tables degrade to cards when necessary
- drawers fit smaller screens
- floating utilities do not cover primary actions
- sidebars collapse without breaking content

---

## UI Refactor Workflow

When asked to improve a UI surface, do not immediately restyle it.

Follow this workflow:

1. classify the surface
2. define the user job
3. identify the primary action
4. identify immediate information
5. identify nested information
6. choose the correct pattern
7. remove filler copy
8. group controls into a toolbar
9. move secondary actions into kebabs, dialogs, or drawers
10. implement using shared primitives
11. verify responsive behavior
12. verify accessibility
13. summarize changes

---

## Output Contract for UI Work

When completing UI work, return:

- audit summary
- chosen pattern
- file-by-file changes
- updated code
- removed or replaced components
- manual QA checklist

The manual QA checklist should cover:

- normal state
- loading state
- empty state
- error state
- long text
- many records
- no records
- keyboard navigation
- focus states
- mobile layout
- tablet layout
- desktop layout
- collapsed navigation if applicable
- expanded navigation if applicable

---

## Common Pitfalls

| Pitfall | Symptom | Fix |
|---|---|---|
| Generic dashboard layout everywhere | every page feels the same | choose page-specific patterns |
| Too much explanatory copy | UI feels like a tutorial | remove filler, keep concise labels |
| Repeated KPI grids | pages feel generated | use metrics only when useful |
| Cramped filter slab | controls are hard to scan | use Toolbar + Field primitives |
| Too many row buttons | rows feel noisy | use kebab menus |
| Floating panel too large | primary page loses focus | collapse by default or move to drawer |
| Missing semantic elements | poor keyboard/accessibility | use buttons, links, labels correctly |
| Direct state mutation | UI fails to update | use immutable updates |
| Untyped API response | runtime bugs | type responses and validate as needed |
| Missing cleanup | memory leaks | return cleanup from effects |
| Overusing client components | unnecessary client bundle | keep server components where possible |
| Overusing global state | hard-to-debug app | keep state local until needed |

---

## Manual Testing Expectations

For any frontend change, manually check:

- primary user path
- secondary actions
- loading state
- empty state
- error state
- disabled state
- long content
- small viewport
- large viewport
- keyboard-only navigation
- focus visibility
- screen reader labels for icon-only controls
- form validation
- pending submit behavior
- destructive confirmation behavior

---

## Definition of Done

A frontend change is complete when:

- the surface has a clear purpose
- the primary action is obvious
- secondary actions are nested appropriately
- copy is production-ready
- spacing is consistent
- fields are accessible
- interactions are keyboard-accessible
- responsive behavior is acceptable
- TypeScript is strict and clean
- no unnecessary project-specific assumptions were introduced
- the implementation uses shared primitives where appropriate
