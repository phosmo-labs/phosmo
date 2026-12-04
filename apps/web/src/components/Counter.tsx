import { createSignal } from "solid-js";

export default function Counter() {
  const [count, setCount] = createSignal(0);
  return (
    <button
      class="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-accent-fg transition-colors duration-fast hover:bg-accent-hover active:bg-accent-pressed"
      onClick={() => setCount(count() + 1)}
      type="button"
    >
      Clicks: {count()}
    </button>
  );
}
