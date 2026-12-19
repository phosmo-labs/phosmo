import Search from "@lucide/solid/icons/search";
import { useLocation, useNavigate, useSearchParams } from "@solidjs/router";
import { createSignal, onSettled } from "solid-js";

import { Input, InputClear, InputGroup, InputGroupText } from "~/components/ui/input";
import { Kbd } from "~/components/ui/kbd";
import { queryFor, searchText } from "~/lib/tokens";
import { paths } from "~/router";

// Search tokens by name, ticker or founder name. On Discover it filters the
// list as you type (?q= in the URL, replacing the entry, so Back leaves the
// page rather than undoing letters); anywhere else Enter takes you to
// Discover with the search.

const TYPING_PAUSE = 250;

export type SearchFieldProps = {
  /** Focus it when it appears: the phone's search opens on a tap. */
  autofocus?: boolean;
  /** Escape in an empty field, like closing the phone's search; without it
   *  Escape leaves the field. */
  onEscape?: () => void;
  class?: string;
};

export function SearchField(props: SearchFieldProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [, setParams] = useSearchParams();
  const onDiscover = () => location.pathname === paths();
  const query = () => (onDiscover() ? searchText(location.search) : "");
  // Follows the URL (Back, "Clear filters") until typed into.
  const [draft, setDraft] = createSignal(() => query());
  let input: HTMLInputElement | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  onSettled(() => {
    if (props.autofocus) input?.focus();
    return () => clearTimeout(timer);
  });

  const commit = (value: string, replace: boolean) => {
    clearTimeout(timer);
    const q = value.trim();
    if (onDiscover()) setParams(queryFor("q", q), { replace, scroll: false });
    else if (q) navigate(`${paths()}?q=${encodeURIComponent(q)}`);
  };

  return (
    <form
      role="search"
      class={props.class}
      onSubmit={(event) => {
        event.preventDefault();
        commit(draft(), false);
      }}
    >
      {/* See-through at rest, so the header's blur shows through it: the
          field has no blur of its own. Focused, it fades to solid so it
          stands apart from the page behind the bar; always solid when
          transparency is reduced. Its border is a
          button's, softer than a form field's 3:1: the icon, placeholder and
          "/" already mark it as a field, and it sits alone in the bar.
          A step taller than the bar's buttons (36px to their 32px), so it
          reads as the bar's field rather than one more button. Focus turns
          only the border blue, without the halo other fields get: the halo
          crowds the bar. Forced colours keep an outline, as the border's
          colour change doesn't show there. */}
      <InputGroup
        size="sm"
        class="group/search h-9 border-border-button bg-surface/65 duration-normal focus-within:bg-surface has-[input:focus-visible]:outline-0 forced-colors:has-[input:focus-visible]:outline-2 transparency-reduce:bg-surface"
      >
        <InputGroupText>
          <Search aria-hidden="true" />
        </InputGroupText>
        <Input
          ref={(el) => (input = el)}
          type="search"
          name="q"
          enterkeyhint="search"
          autocomplete="off"
          aria-label="Search tokens"
          aria-keyshortcuts="/"
          placeholder="Search name, ticker, founder"
          value={draft()}
          onValueChange={(value, details) => {
            setDraft(value);
            if (!onDiscover()) return;
            clearTimeout(timer);
            if (details.reason === "input-change") {
              timer = setTimeout(() => commit(value, true), TYPING_PAUSE);
            } else commit(value, true);
          }}
          onKeyDown={(event) => {
            // With text, Escape first clears it (ui-sdk); empty, it leaves.
            if (event.key !== "Escape" || event.currentTarget.value) return;
            if (props.onEscape) props.onEscape();
            else event.currentTarget.blur();
          }}
        />
        <InputClear label="Clear search" />
        {/* The "/" that focuses it (AppHeader), while it is empty and not
            focused: the input names the shortcut itself. */}
        <Kbd
          aria-hidden="true"
          class="-mr-1 hidden group-[:has(input:placeholder-shown):not(:focus-within)]/search:inline-flex"
        >
          /
        </Kbd>
      </InputGroup>
    </form>
  );
}
