import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush, For } from "solid-js";
import { describe, expect, test } from "vite-plus/test";

import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "./accordion";

const sections = [
  { value: "score", title: "Score", body: "82 / 100" },
  { value: "split", title: "MON split", body: "60% to liquidity" },
  { value: "vesting", title: "Vesting", body: "24 months" },
];

function Sections(props: { multiple?: boolean; disabled?: string }) {
  return (
    <Accordion defaultValue={["score"]} multiple={props.multiple}>
      <For each={sections}>
        {(section) => (
          <AccordionItem value={section.value} disabled={section.value === props.disabled}>
            <AccordionHeader>
              <AccordionTrigger>{section.title}</AccordionTrigger>
            </AccordionHeader>
            <AccordionPanel>{section.body}</AccordionPanel>
          </AccordionItem>
        )}
      </For>
    </Accordion>
  );
}

const trigger = (name: string) => screen.getByRole("button", { name });

describe("<Accordion />", () => {
  test("each trigger is a button inside an h3, named by its text alone", () => {
    render(() => <Sections />);
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(3);
    expect(trigger("Score")).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("82 / 100")).toBeVisible();
  });

  test("opening one closes the other", () => {
    render(() => <Sections />);
    fireEvent.click(trigger("MON split"));
    flush();
    expect(trigger("MON split")).toHaveAttribute("aria-expanded", "true");
    expect(trigger("Score")).toHaveAttribute("aria-expanded", "false");
  });

  test("multiple keeps the others open", () => {
    render(() => <Sections multiple />);
    fireEvent.click(trigger("MON split"));
    flush();
    expect(trigger("MON split")).toHaveAttribute("aria-expanded", "true");
    expect(trigger("Score")).toHaveAttribute("aria-expanded", "true");
  });

  test("a disabled item doesn't open", () => {
    render(() => <Sections disabled="vesting" />);
    fireEvent.click(trigger("Vesting"));
    flush();
    expect(trigger("Vesting")).toHaveAttribute("aria-expanded", "false");
    expect(trigger("Vesting")).toHaveAttribute("data-disabled");
  });
});
