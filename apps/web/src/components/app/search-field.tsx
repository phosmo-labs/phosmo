import Search from "@lucide/solid/icons/search";
import { useLocation, useNavigate, useSearchParams } from "@solidjs/router";
import { createSignal, onSettled } from "solid-js";

import { Input, InputClear, InputGroup, InputGroupText } from "~/components/ui/input";
import { queryFor } from "~/lib/seeds";
import { paths } from "~/router";

// Search seeds by name, ticker or founder handle. On Discover it filters the
// list as you type (?q= in the URL, replacing the entry, so Back leaves the
// page rather than undoing letters); anywhere else Enter takes you to
// Discover with the search.

const TYPING_PAUSE = 250;

export type SearchFieldProps = {
  /** Focus it when it appears: the phone's search opens on a tap. */
  autofocus?: boolean;
  /** Escape in an empty field, like closing the phone's search. */
  onEscape?: () => void;
  class?: string;
};

export function SearchField(props: SearchFieldProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const onDiscover = () => location.pathname === paths();
  const query = () => {
    const q = params.q;
    return onDiscover() ? ((Array.isArray(q) ? q[0] : q) ?? "") : "";
  };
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
      <InputGroup size="sm">
        <InputGroupText>
          <Search aria-hidden="true" />
        </InputGroupText>
        <Input
          ref={(el) => (input = el)}
          type="search"
          name="q"
          enterkeyhint="search"
          autocomplete="off"
          aria-label="Search seeds"
          placeholder="Search name, ticker, @handle"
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
            if (event.key === "Escape" && !event.currentTarget.value) props.onEscape?.();
          }}
        />
        <InputClear label="Clear search" />
      </InputGroup>
    </form>
  );
}
