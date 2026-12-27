import { fireEvent, render, screen } from "@solidjs/testing-library";
import { describe, expect, test, vi } from "vite-plus/test";

import { EmptyState } from "./empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./table";

describe("<Table />", () => {
  test("column headers name their cells; numeric ones align right", () => {
    render(() => (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Backer</TableHead>
            <TableHead numeric>Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>mira</TableCell>
            <TableCell numeric>250 MON</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    ));
    const amount = screen.getByRole("columnheader", { name: "Amount" });
    expect(amount).toHaveAttribute("scope", "col");
    expect(amount).toHaveClass("text-right");
    expect(screen.getByRole("cell", { name: "250 MON" })).toHaveClass("text-right");
  });
});

describe("<TableHead /> sortable", () => {
  function head(onSort = vi.fn()) {
    render(() => (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Token</TableHead>
            <TableHead onSort={onSort}>Score</TableHead>
            <TableHead numeric sort="descending" onSort={onSort}>
              Market cap
            </TableHead>
          </TableRow>
        </TableHeader>
      </Table>
    ));
    return onSort;
  }

  test("the name is a button that asks for the sort; only the sorted column has aria-sort", () => {
    const onSort = head();
    const score = screen.getByRole("button", { name: "Score" });
    expect(score).toHaveAttribute("type", "button");
    expect(score).toHaveAttribute("aria-description", "Sortable");
    fireEvent.click(score);
    expect(onSort).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("columnheader", { name: "Market cap" })).toHaveAttribute(
      "aria-sort",
      "descending",
    );
    expect(screen.getByRole("columnheader", { name: "Score" })).not.toHaveAttribute("aria-sort");
  });

  test("a column without onSort stays plain text; the arrow is never read", () => {
    head();
    expect(screen.queryByRole("button", { name: "Token" })).toBeNull();
    const mcap = screen.getByRole("button", { name: "Market cap" });
    expect(mcap).toHaveClass("flex-row-reverse");
    for (const arrow of mcap.querySelectorAll("svg")) {
      expect(arrow).toHaveAttribute("aria-hidden", "true");
    }
  });

  test("a tip describes a terse header, which still says it sorts and still sorts", () => {
    const onSort = vi.fn();
    render(() => (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead numeric onSort={onSort} tip="New holders in the last 24 hours">
              New (24h)
            </TableHead>
          </TableRow>
        </TableHeader>
      </Table>
    ));
    const button = screen.getByRole("button", { name: "New (24h)" });
    expect(button).toHaveAttribute("title", "New holders in the last 24 hours");
    expect(button).toHaveAccessibleDescription("New holders in the last 24 hours, sortable");
    fireEvent.click(button);
    expect(onSort).toHaveBeenCalledTimes(1);
  });
});

describe("<EmptyState />", () => {
  test("title, description and the next step", () => {
    render(() => (
      <EmptyState title="No commitments yet" description="Seeds you back show up here.">
        <button type="button">Discover seeds</button>
      </EmptyState>
    ));
    expect(screen.getByText("No commitments yet")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Discover seeds" })).toBeInTheDocument();
  });

  test("builds its icon once, so hydration finds the server's", () => {
    let built = 0;
    const Icon = () => {
      built++;
      return <svg data-testid="icon" />;
    };
    render(() => <EmptyState icon={<Icon />} title="No commitments yet" />);
    expect(built).toBe(1);
    expect(screen.getByTestId("icon").parentElement).toHaveAttribute("aria-hidden", "true");
  });
});
