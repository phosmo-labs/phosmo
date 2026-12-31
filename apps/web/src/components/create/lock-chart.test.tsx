import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, describe, expect, test, vi } from "vite-plus/test";

import { YOU } from "~/lib/launch-draft";

import { LockChart, LockLanes } from "./lock-chart";
import { dayIn } from "./words";

afterEach(() => {
  vi.restoreAllMocks();
});

const SAM = "0x2B5AD5c4795c026514f8317c7a215E218DcCD6cF";

/** Moves to a part of the plot, which jsdom doesn't lay out: 1,000 pixels wide. */
const pointerOn = (container: HTMLElement) => {
  const plot = container.querySelector<HTMLElement>("[data-slot=lock-plot]");
  if (!plot) throw new Error("no plot");
  vi.spyOn(plot, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 1_000, 100));
  return {
    to: (part: number) => {
      fireEvent.pointerMove(plot, { clientX: part * 1_000 });
      flush();
    },
    leave: () => {
      fireEvent.pointerLeave(plot);
      flush();
    },
  };
};
const slider = () => screen.getByRole("slider", { name: "Locked tokens over time" });
const step = (index: number) => {
  fireEvent.input(slider(), { target: { value: String(index) } });
  flush();
};

describe("<LockChart />", () => {
  const chart = (days: number, release: number) =>
    render(() => <LockChart lock={{ days, release }} tokens={20_000_000} />);

  test("while nothing moves it reads today or the end of the lock, whichever is nearer", () => {
    const pointer = pointerOn(chart(90, 60).container);
    pointer.to(0.25);
    expect(screen.getByText("All locked")).toBeInTheDocument();
    pointer.to(0.35);
    expect(screen.queryByText("All locked")).toBeNull();
    expect(screen.getByText("Release starts")).toBeInTheDocument();
    expect(screen.getByText(`${dayIn(90)}, 333.3K tokens a day`)).toBeInTheDocument();
  });

  test("through the release it reads every day, and leaves the caption alone after", () => {
    const pointer = pointerOn(chart(90, 60).container);
    pointer.to(0.8);
    expect(screen.getByText("50% locked")).toBeInTheDocument();
    expect(screen.getByText(`${dayIn(120)}, 10M tokens free`)).toBeInTheDocument();
    pointer.to(121.2 / 150);
    expect(screen.getByText("48% locked")).toBeInTheDocument();
    pointer.to(1);
    expect(screen.getByText("All 20M tokens free")).toBeInTheDocument();
    expect(screen.getByText("Still locked, if you launch today")).toHaveClass("invisible");
    pointer.leave();
    expect(screen.queryByText("All 20M tokens free")).toBeNull();
    expect(screen.getByText("Still locked, if you launch today")).not.toHaveClass("invisible");
  });

  test("the arrow keys go through the same days", () => {
    chart(90, 60);
    expect(slider()).toHaveAttribute("max", "61");
    step(0);
    expect(slider()).toHaveAttribute("aria-valuetext", "All locked, Today");
    step(1);
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      `Release starts, ${dayIn(90)}, 333.3K tokens a day`,
    );
    step(31);
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      `50% locked, ${dayIn(120)}, 10M tokens free`,
    );
  });

  test("a lock without a release has two days to read", () => {
    chart(30, 0);
    expect(slider()).toHaveAttribute("max", "1");
    step(1);
    expect(screen.getByText("All 20M tokens free")).toBeInTheDocument();
  });

  test("dates too close to stand side by side share a line or give way", () => {
    const { unmount } = chart(90, 7);
    expect(screen.getByText(`${dayIn(90)} to ${dayIn(97)}`)).toBeInTheDocument();
    unmount();
    chart(1, 90);
    expect(screen.getByText(dayIn(1))).toBeInTheDocument();
    expect(screen.getByText("Today")).toHaveClass("invisible");
  });
});

describe("<LockLanes />", () => {
  const lanes = [
    { id: YOU, address: "", lock: { days: 90, release: 60 } },
    { id: "sam", address: SAM, lock: { days: 30, release: 0 } },
    { id: "none", address: `0x${"1".repeat(40)}`, lock: { days: 0, release: 0 } },
  ];

  test("each founder has the day all of theirs is free, and a line in a colour of their own", () => {
    const { container } = render(() => <LockLanes lanes={lanes} />);
    expect(
      screen.getByText(`You: locked until ${dayIn(90)}, all free on ${dayIn(150)}`),
    ).toBeInTheDocument();
    expect(screen.getByText("0x2B5A…D6cF: locked until", { exact: false })).toBeInTheDocument();
    expect(screen.getByText("No lock")).toBeInTheDocument();
    const lines = [...container.querySelectorAll("path[stroke]")].map(
      (line) => line.closest<HTMLElement>("[style*=color]")?.style.color,
    );
    expect(lines).toHaveLength(2);
    expect(new Set(lines).size).toBe(2);
  });

  test("one pointer reads the same day for all of them", () => {
    const { container } = render(() => <LockLanes lanes={lanes} />);
    const pointer = pointerOn(container);
    pointer.to(0.8);
    expect(screen.getByText("in 120 days")).toBeInTheDocument();
    expect(screen.getByText("50%")).toBeInTheDocument();
    expect(screen.getByText("0%")).toBeInTheDocument();
    pointer.to(0.2);
    expect(screen.getByText("in 30 days")).toBeInTheDocument();
    expect(screen.getByText("100%")).toBeInTheDocument();
    step(0);
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "Today: You 100% locked, 0x2B5A…D6cF 100% locked, 0x1111…1111 0% locked",
    );
  });
});
