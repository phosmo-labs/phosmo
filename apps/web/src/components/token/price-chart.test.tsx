import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, test } from "vite-plus/test";

import { ChartPlot } from "./price-chart";
import { testChart } from "./test-details";

describe("<ChartPlot />", () => {
  test("says where the line went, for a screen reader", () => {
    render(() => <ChartPlot chart={testChart} metric="cap" pair="MON" bidders={212} />);
    expect(
      screen.getByText(
        "Market cap went from 50K MON at launch to 231.4K MON now. Lowest 50K MON, highest 298K MON.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Launch price set by 212 bidders")).toBeInTheDocument();
    expect(screen.getByText("Launched at 50K")).toBeInTheDocument();
  });

  test("the arrow keys read it point by point", () => {
    render(() => <ChartPlot chart={testChart} metric="cap" pair="MON" />);
    const slider = screen.getByRole("slider", { name: "Market cap over time" });
    expect(slider).toHaveAttribute("aria-valuetext", expect.stringMatching(/^231\.4K MON, Dec 14/));
    fireEvent.focus(slider);
    fireEvent.input(slider, { target: { value: "3" } });
    flush();
    expect(slider).toHaveAttribute("aria-valuetext", expect.stringMatching(/^298K MON, Dec 11/));
    // The same reading shows beside the point, until focus leaves.
    expect(screen.getByText("298K MON")).toBeInTheDocument();
    fireEvent.blur(slider);
    flush();
    expect(screen.queryByText("298K MON")).not.toBeInTheDocument();
  });

  test("as a price: the same line, in the pair token per token", () => {
    render(() => <ChartPlot chart={testChart} metric="price" pair="MON" />);
    expect(screen.getByText("Launched at 0.00005")).toBeInTheDocument();
    expect(screen.getByText("0.00032")).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Price over time" })).toHaveAttribute(
      "aria-valuetext",
      expect.stringMatching(/^0\.0002314 MON/),
    );
  });

  test("with only the launch so far it says what fills in", () => {
    render(() => (
      <ChartPlot chart={{ points: [], launch: testChart.launch }} metric="cap" pair="MON" />
    ));
    expect(screen.getByText("No trades since the launch yet")).toBeInTheDocument();
    expect(screen.getByText("Launched at 50K")).toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
