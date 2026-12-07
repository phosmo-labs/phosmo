// Disclosure demos for /dev/ui. Imported only by the dev-only workbench page,
// so production builds drop it with the page.

import { createSignal, For } from "solid-js";

import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
  type AccordionVariant,
} from "~/components/ui/accordion";
import { Address } from "~/components/ui/address";
import { Avatar } from "~/components/ui/avatar";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "~/components/ui/collapsible";
import { SegmentedControl, SegmentedControlItem } from "~/components/ui/segmented-control";

import { Demo } from "./demo";

const founders = [
  { name: "mira", address: "0x71c4b2e19f3a8d0c6e55a2b9d1f04e7c3a9a2f00", role: "Lead" },
  { name: "jonas.eth", address: "0x3a9be1f0c27d84a5f6e3b0c9d12e7a4f58b1e1f0", role: "Contracts" },
  { name: "Sol Ortega", address: "0x09da7b3e5f1c28d94b6a0e3f7c2d15b8a9e0a7b3", role: "Design" },
  { name: "kai", address: "0xe520c9d7b4a1f36e8d2c05b9a7f13e6d4c80c9d0", role: "Community" },
  { name: "lea", address: "0x7f1b2a8c3e9d05f4a6b1c7e2d8f39a0b4c6e2a80", role: "Growth" },
];
const shown = 3;

const sections = [
  {
    value: "score",
    title: "Score",
    body: "82 / 100, Strong. Liquidity is locked for a year, and the team's tokens vest over two.",
  },
  {
    value: "split",
    title: "MON split",
    body: "60% to liquidity, 30% to the treasury, 10% to the founders.",
  },
  {
    value: "vesting",
    title: "Vesting",
    body: "Founder tokens unlock monthly over 24 months, after a 6-month cliff.",
  },
];

function Founder(props: { founder: (typeof founders)[number] }) {
  return (
    <li class="flex items-center gap-3 py-2">
      <Avatar name={props.founder.name} address={props.founder.address} decorative />
      <span class="flex min-w-0 flex-col">
        <span class="text-sm font-medium">{props.founder.name}</span>
        <span class="text-xs text-text-muted">{props.founder.role}</span>
      </span>
      <Address value={props.founder.address} copyable={false} class="ml-auto text-text-muted" />
    </li>
  );
}

export function Disclosure() {
  const [open, setOpen] = createSignal(false);
  const [accordionVariant, setAccordionVariant] = createSignal<AccordionVariant>("lines");
  return (
    <div class="flex flex-col gap-8">
      <Demo
        title="Collapsible"
        hint="One panel: a seed page's founders, a few first and then the rest. Enter or Space on the trigger; the height animates."
      >
        <Collapsible open={open()} onOpenChange={setOpen} class="max-w-md">
          <ul class="flex flex-col">
            <For each={founders.slice(0, shown)}>{(founder) => <Founder founder={founder} />}</For>
          </ul>
          <CollapsiblePanel>
            <ul class="flex flex-col">
              <For each={founders.slice(shown)}>{(founder) => <Founder founder={founder} />}</For>
            </ul>
          </CollapsiblePanel>
          <CollapsibleTrigger variant="link" class="mt-1">
            {open() ? "Show fewer" : `And ${founders.length - shown} more`}
          </CollapsibleTrigger>
        </Collapsible>
      </Demo>

      <Demo
        title="Accordion"
        hint="A seed page's sections on a phone: one open at a time, Tab between headers. The second allows several open and has a disabled item."
      >
        <div class="flex max-w-md flex-col gap-8">
          <SegmentedControl
            aria-label="Accordion variant"
            size="sm"
            value={accordionVariant()}
            onValueChange={(value) => value && setAccordionVariant(value as AccordionVariant)}
          >
            <SegmentedControlItem value="lines">lines</SegmentedControlItem>
            <SegmentedControlItem value="cards">cards</SegmentedControlItem>
          </SegmentedControl>
          <Accordion variant={accordionVariant()} defaultValue={["score"]}>
            <For each={sections}>
              {(section) => (
                <AccordionItem value={section.value}>
                  <AccordionHeader>
                    <AccordionTrigger>{section.title}</AccordionTrigger>
                  </AccordionHeader>
                  <AccordionPanel>{section.body}</AccordionPanel>
                </AccordionItem>
              )}
            </For>
          </Accordion>
          <Accordion variant={accordionVariant()} multiple>
            <For each={sections}>
              {(section) => (
                <AccordionItem value={section.value} disabled={section.value === "vesting"}>
                  <AccordionHeader>
                    <AccordionTrigger>{section.title}</AccordionTrigger>
                  </AccordionHeader>
                  <AccordionPanel>{section.body}</AccordionPanel>
                </AccordionItem>
              )}
            </For>
          </Accordion>
        </div>
      </Demo>
    </div>
  );
}
